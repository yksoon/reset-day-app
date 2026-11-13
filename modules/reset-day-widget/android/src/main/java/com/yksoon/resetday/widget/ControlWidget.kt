package com.yksoon.resetday.widget

import android.content.Context
import android.os.SystemClock
import android.widget.RemoteViews
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.datastore.preferences.core.Preferences
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.action.Action
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.AndroidRemoteViews
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.currentState
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.state.PreferencesGlanceStateDefinition
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import kotlin.math.roundToInt

/** 4x2 '하루를 리셋하다' — 관리 양호율 게이지 + 오늘 교체 요약 + [+ / ✓ / ↻] */
class ControlWidget : GlanceAppWidget() {
  override val stateDefinition = PreferencesGlanceStateDefinition
  override val sizeMode = SizeMode.Responsive(setOf(DpSize(250.dp, 110.dp), DpSize(320.dp, 150.dp)))

  override suspend fun provideGlance(context: Context, id: GlanceId) {
    // 데이터는 컴포지션 밖(코루틴)에서 읽는다 — 컴포지션 안에서는 suspend 호출 불가
    val snapshot = WidgetRepository.snapshot(context)
    val today = LocalDay.today()
    val stats = snapshot?.let { WidgetStats(it, today) }
    val ring = RingBitmap.render(stats?.healthyRatio ?: 0.0, sizePx = 180)
    val strings = WidgetStrings.of(snapshot?.language)
    provideContent { ControlContent(snapshot, stats, today, ring, strings) }
  }
}

class ControlWidgetReceiver : GlanceAppWidgetReceiver() {
  override val glanceAppWidget: GlanceAppWidget = ControlWidget()

  override fun onEnabled(context: Context) {
    super.onEnabled(context)
    MidnightWorker.schedule(context)
  }
}

@Composable
private fun ControlContent(
  snapshot: WidgetSnapshot?,
  stats: WidgetStats?,
  today: Long,
  ring: android.graphics.Bitmap,
  strings: WidgetStrings,
) {
  val context = LocalContext.current
  val prefs = currentState<Preferences>()
  val lastDone = prefs[LastDoneNameKey]?.takeIf { prefs[LastDoneDayKey] == today }

  val items = snapshot?.items.orEmpty()
  val due = items.filter { it.dDay(today) <= 0 && LocalDay.parse(it.lastReplacedDate) < today }
    .sortedBy { it.dDay(today) }
  val next = items.filter { it.dDay(today) > 0 }.minByOrNull { it.dDay(today) }
  val ratio = stats?.healthyRatio ?: 0.0

  Column(
    modifier = GlanceModifier.fillMaxSize().cornerRadius(24.dp)
      .background(ImageProvider(R.drawable.rd_widget_bg))
      .padding(horizontal = 16.dp, vertical = 12.dp)
      .clickable(openAppAction(context)),
  ) {
    Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
      Text(strings.controlTitle, style = WidgetStyle.text(16, FontWeight.Bold))
      Spacer(GlanceModifier.defaultWeight())
      Box(
        modifier = GlanceModifier.cornerRadius(12.dp).background(WidgetStyle.glass)
          .padding(horizontal = 10.dp, vertical = 3.dp),
      ) { AndroidRemoteViews(countdownViews(context)) }
    }
    Spacer(GlanceModifier.height(8.dp))

    if (snapshot == null) {
      Box(GlanceModifier.fillMaxWidth().defaultWeight(), contentAlignment = Alignment.Center) {
        Text(strings.openAppOnce, style = WidgetStyle.text(13, color = WidgetStyle.muted))
      }
    } else {
      Row(modifier = GlanceModifier.fillMaxWidth().defaultWeight(), verticalAlignment = Alignment.CenterVertically) {
        Box(GlanceModifier.size(72.dp), contentAlignment = Alignment.Center) {
          Image(ImageProvider(ring), contentDescription = strings.healthyRatio, modifier = GlanceModifier.fillMaxSize())
          Text("${(ratio * 100).roundToInt()}%", style = WidgetStyle.text(17, FontWeight.Bold))
        }
        Spacer(GlanceModifier.width(12.dp))
        Column(GlanceModifier.defaultWeight()) {
          Text(
            when {
              lastDone != null && due.isEmpty() -> strings.lastDone(lastDone)
              due.isEmpty() -> strings.noneToday
              else -> strings.dueSummary(due.size, due.first().name)
            },
            style = WidgetStyle.text(14, FontWeight.Bold),
            maxLines = 1,
          )
          Spacer(GlanceModifier.height(6.dp))
          LinearProgressIndicator(
            progress = ratio.toFloat(),
            modifier = GlanceModifier.fillMaxWidth().height(6.dp),
            color = WidgetStyle.mint,
            backgroundColor = WidgetStyle.track,
          )
          Spacer(GlanceModifier.height(6.dp))
          Row(verticalAlignment = Alignment.CenterVertically) {
            Image(ImageProvider(R.drawable.rd_ic_flame), contentDescription = null, modifier = GlanceModifier.size(14.dp))
            Spacer(GlanceModifier.width(3.dp))
            Text(strings.streak(stats?.streakDays ?: 0), style = WidgetStyle.text(12, FontWeight.Bold, WidgetStyle.orange))
            if (next != null) {
              Text(
                strings.next(next.name, WidgetStyle.ddayLabel(next.dDay(today))),
                style = WidgetStyle.text(12, color = WidgetStyle.muted),
                maxLines = 1,
              )
            }
          }
        }
      }
    }

    Spacer(GlanceModifier.height(8.dp))
    Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
      ControlButton(R.drawable.rd_ic_plus, strings.addItem, openAppAction(context, "?action=add"), GlanceModifier.defaultWeight())
      Spacer(GlanceModifier.width(8.dp))
      ControlButton(
        R.drawable.rd_ic_check, strings.markReplaced,
        actionRunCallback<CompleteItemAction>(actionParametersOf(ItemIdKey to (due.firstOrNull()?.id ?: ""))),
        GlanceModifier.defaultWeight(),
        highlighted = due.isNotEmpty(),
      )
      Spacer(GlanceModifier.width(8.dp))
      ControlButton(R.drawable.rd_ic_refresh, strings.refresh, actionRunCallback<RefreshAction>(), GlanceModifier.defaultWeight())
    }
  }
}

@Composable
private fun ControlButton(icon: Int, label: String, action: Action, modifier: GlanceModifier, highlighted: Boolean = false) {
  Box(
    modifier = modifier.height(38.dp).cornerRadius(19.dp)
      .background(if (highlighted) WidgetStyle.buttonPrimary else WidgetStyle.glass)
      .clickable(action),
    contentAlignment = Alignment.Center,
  ) {
    Image(ImageProvider(icon), contentDescription = label, modifier = GlanceModifier.size(20.dp))
  }
}

/** 자정까지 카운트다운 (Glance에 타이머 텍스트가 없어 RemoteViews Chronometer 사용) */
private fun countdownViews(context: Context) =
  RemoteViews(context.packageName, R.layout.rd_widget_countdown).apply {
    setChronometer(R.id.rd_countdown, SystemClock.elapsedRealtime() + LocalDay.millisToNextMidnight(), null, true)
    setChronometerCountDown(R.id.rd_countdown, true)
  }
