package com.yksoon.resetday.widget

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * 자정 직후 위젯 갱신 (D-Day 하루 감소·스트릭 이어 세기). 정확한 알람 권한 없이 WorkManager로 예약하므로
 * 몇 분 늦을 수 있다 → ↻ 버튼과 앱 push가 보완한다. 카운트다운 숫자는 Chronometer가 스스로 갱신한다.
 */
class MidnightWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
  override suspend fun doWork(): Result {
    if (!hasAnyWidget(applicationContext)) return Result.success() // 위젯을 모두 지웠으면 더 예약하지 않는다
    updateAllWidgets(applicationContext)
    schedule(applicationContext)
    return Result.success()
  }

  companion object {
    private const val WORK_NAME = "rd-widget-midnight"

    fun schedule(context: Context) {
      val delay = LocalDay.millisToNextMidnight() + TimeUnit.MINUTES.toMillis(1)
      WorkManager.getInstance(context).enqueueUniqueWork(
        WORK_NAME,
        ExistingWorkPolicy.REPLACE,
        OneTimeWorkRequestBuilder<MidnightWorker>().setInitialDelay(delay, TimeUnit.MILLISECONDS).build(),
      )
    }

    fun cancel(context: Context) {
      WorkManager.getInstance(context).cancelUniqueWork(WORK_NAME)
    }
  }
}
