package com.yksoon.resetday.widget

import android.content.Context
import android.graphics.Bitmap
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import kotlin.math.roundToInt

/** 2x2 '오늘의 달성' — 원형 게이지 + 불꽃 연속 일수 */
class AchievementWidget : GlanceAppWidget() {
  override val sizeMode = SizeMode.Single

  override suspend fun provideGlance(context: Context, id: GlanceId) {
    val snapshot = WidgetRepository.snapshot(context)
    val stats = snapshot?.let { WidgetStats(it, LocalDay.today()) }
    val ring = RingBitmap.render(stats?.healthyRatio ?: 0.0, sizePx = 240)
    val strings = WidgetStrings.of(snapshot?.language)
    provideContent { AchievementContent(stats, ring, strings) }
  }
}

class AchievementWidgetReceiver : GlanceAppWidgetReceiver() {
  override val glanceAppWidget: GlanceAppWidget = AchievementWidget()

  override fun onEnabled(context: Context) {
    super.onEnabled(context)
    MidnightWorker.schedule(context)
  }
}

@Composable
private fun AchievementContent(stats: WidgetStats?, ring: Bitmap, strings: WidgetStrings) {
  val context = LocalContext.current
  Column(
    modifier = GlanceModifier.fillMaxSize().cornerRadius(24.dp)
      .background(ImageProvider(R.drawable.rd_widget_bg))
      .padding(12.dp)
      .clickable(openAppAction(context)),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Text(strings.achievementTitle, style = WidgetStyle.text(12, FontWeight.Medium, WidgetStyle.muted))
    Spacer(GlanceModifier.height(6.dp))
    if (stats == null) {
      Text(strings.openApp, style = WidgetStyle.text(12, color = WidgetStyle.muted))
    } else {
      Box(GlanceModifier.size(84.dp), contentAlignment = Alignment.Center) {
        Image(ImageProvider(ring), contentDescription = strings.healthyRatio, modifier = GlanceModifier.fillMaxSize())
        Text("${(stats.healthyRatio * 100).roundToInt()}%", style = WidgetStyle.text(20, FontWeight.Bold))
      }
      Spacer(GlanceModifier.height(8.dp))
      Row(verticalAlignment = Alignment.CenterVertically) {
        Image(ImageProvider(R.drawable.rd_ic_flame), contentDescription = null, modifier = GlanceModifier.size(16.dp))
        Spacer(GlanceModifier.width(4.dp))
        Text(strings.streak(stats.streakDays), style = WidgetStyle.text(13, FontWeight.Bold, WidgetStyle.orange))
      }
    }
  }
}
