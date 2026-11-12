package com.yksoon.resetday.widget

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.glance.GlanceId
import androidx.glance.action.Action
import androidx.glance.action.ActionParameters
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.appwidget.updateAll

/** ✓ 대상 품목 ID (비어 있으면 가장 임박한 품목) */
val ItemIdKey = ActionParameters.Key<String>("itemId")

/** 위젯 인스턴스(glanceId)별 상태: 마지막으로 완료한 품목 피드백 */
internal val LastDoneNameKey = stringPreferencesKey("lastDoneName")
internal val LastDoneDayKey = longPreferencesKey("lastDoneDay")

/** 모든 리셋데이 위젯 다시 그리기 */
suspend fun updateAllWidgets(context: Context) {
  ControlWidget().updateAll(context)
  AchievementWidget().updateAll(context)
}

/** 홈 화면에 리셋데이 위젯이 하나라도 있는가 (없으면 자정 Worker를 돌리지 않는다) */
suspend fun hasAnyWidget(context: Context): Boolean {
  val manager = GlanceAppWidgetManager(context)
  return manager.getGlanceIds(ControlWidget::class.java).isNotEmpty() ||
    manager.getGlanceIds(AchievementWidget::class.java).isNotEmpty()
}

/**
 * ✓ 교체 완료 — 앱을 열지 않고 백그라운드에서 처리한다.
 * 공유 스냅샷 갱신 + 앱 큐 적재(원자적) → 누른 위젯 인스턴스에만 완료 피드백 → 모든 위젯 갱신.
 * 앱은 다음 실행·복귀 때 큐를 비우며 store에 반영하고 알림을 전체 재예약한다.
 */
class CompleteItemAction : ActionCallback {
  override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
    val today = LocalDay.today()
    val itemId = parameters[ItemIdKey]?.takeIf { it.isNotEmpty() }
      ?: WidgetRepository.snapshot(context)?.items
        ?.filter { it.dDay(today) <= 0 && LocalDay.parse(it.lastReplacedDate) < today }
        ?.minByOrNull { it.dDay(today) }?.id
      ?: return
    val doneName = WidgetRepository.markReplaced(context, itemId, today) ?: return

    updateAppWidgetState(context, glanceId) { prefs ->
      prefs[LastDoneNameKey] = doneName
      prefs[LastDoneDayKey] = today
    }
    updateAllWidgets(context)
  }
}

/** ↻ 새로고침 — 자정이 지났는데 Worker가 늦었을 때 등, 렌더 기준일을 다시 계산한다 */
class RefreshAction : ActionCallback {
  override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
    updateAllWidgets(context)
    MidnightWorker.schedule(context)
  }
}

/** + 는 폼 입력이 필요해 앱의 추가 모달을 연다 (Expo Router: resetdayapp://?action=add) */
fun openAppAction(context: Context, query: String = ""): Action =
  actionStartActivity(
    Intent(Intent.ACTION_VIEW, Uri.parse("resetdayapp://$query"))
      .setPackage(context.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
  )
