package com.yksoon.resetday.widget

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** 앱 → 위젯 브리지 (Android). 공유 DataStore에 스냅샷을 쓰고 Glance 위젯을 갱신한다. */
class ResetDayWidgetModule : Module() {
  private val context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("ResetDayWidget")

    AsyncFunction("setSnapshot") Coroutine { json: String ->
      WidgetRepository.saveSnapshot(context, json)
    }

    AsyncFunction("reloadAll") Coroutine { ->
      if (hasAnyWidget(context)) {
        updateAllWidgets(context)
        MidnightWorker.schedule(context)
      } else {
        MidnightWorker.cancel(context)
      }
    }

    AsyncFunction("takePendingActions") Coroutine { ->
      WidgetRepository.takePendingActions(context)
    }
  }
}
