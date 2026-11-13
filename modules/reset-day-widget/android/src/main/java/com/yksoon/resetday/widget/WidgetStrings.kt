package com.yksoon.resetday.widget

import java.util.Locale

/**
 * 위젯 고정 문구 (앱 src/i18n과 같은 4개 언어). 언어는 스냅샷의 `language`(앱이 해석한 현재 언어)를 따르고,
 * 스냅샷이 아직 없으면 기기 언어(ko·en·ja·zh 외에는 en)를 쓴다 — 앱의 resolveLanguage와 같은 규칙.
 * 위젯 선택 화면의 이름·설명은 OS 리소스(res/values-*)가 기기 언어로 고른다.
 */
class WidgetStrings private constructor(
  val controlTitle: String,
  val achievementTitle: String,
  val openAppOnce: String,
  val openApp: String,
  val healthyRatio: String,
  val noneToday: String,
  val lastDone: (name: String) -> String,
  val dueSummary: (count: Int, name: String) -> String,
  val streak: (days: Int) -> String,
  val next: (name: String, dday: String) -> String,
  val addItem: String,
  val markReplaced: String,
  val refresh: String,
) {
  companion object {
    private val ko = WidgetStrings(
      controlTitle = "하루를 리셋하다",
      achievementTitle = "오늘의 달성",
      openAppOnce = "앱을 한 번 열면 교체할 품목이 보여요",
      openApp = "앱을 열어 주세요",
      healthyRatio = "관리 양호율",
      noneToday = "오늘 교체할 품목이 없어요",
      lastDone = { name -> "✓ $name 교체 완료" },
      dueSummary = { count, name -> "오늘 교체 ${count}개 · $name" },
      streak = { days -> "${days}일 연속" },
      next = { name, dday -> "  ·  다음 $name $dday" },
      addItem = "품목 추가",
      markReplaced = "교체 완료",
      refresh = "새로고침",
    )
    private val en = WidgetStrings(
      controlTitle = "Reset Your Day",
      achievementTitle = "Today’s Progress",
      openAppOnce = "Open the app once to see what’s due",
      openApp = "Open the app",
      healthyRatio = "On-track rate",
      noneToday = "Nothing to replace today",
      lastDone = { name -> "✓ Replaced $name" },
      dueSummary = { count, name -> "$count due today · $name" },
      streak = { days -> "$days-day streak" },
      next = { name, dday -> "  ·  Next $name $dday" },
      addItem = "Add item",
      markReplaced = "Mark replaced",
      refresh = "Refresh",
    )
    private val ja = WidgetStrings(
      controlTitle = "一日をリセット",
      achievementTitle = "今日の達成",
      openAppOnce = "アプリを一度開くと交換するアイテムが表示されます",
      openApp = "アプリを開いてください",
      healthyRatio = "管理良好率",
      noneToday = "今日交換するものはありません",
      lastDone = { name -> "✓ ${name}を交換しました" },
      dueSummary = { count, name -> "今日の交換 ${count}件 · $name" },
      streak = { days -> "${days}日連続" },
      next = { name, dday -> "  ·  次 $name $dday" },
      addItem = "アイテムを追加",
      markReplaced = "交換完了",
      refresh = "更新",
    )
    private val zh = WidgetStrings(
      controlTitle = "重置一天",
      achievementTitle = "今日达成",
      openAppOnce = "打开一次应用即可查看需更换的物品",
      openApp = "请打开应用",
      healthyRatio = "管理良好率",
      noneToday = "今天没有需要更换的物品",
      lastDone = { name -> "✓ 已更换$name" },
      dueSummary = { count, name -> "今天需更换${count}件 · $name" },
      streak = { days -> "连续${days}天" },
      next = { name, dday -> "  ·  下一个 $name $dday" },
      addItem = "添加物品",
      markReplaced = "标记已更换",
      refresh = "刷新",
    )

    private val byLanguage = mapOf("ko" to ko, "en" to en, "ja" to ja, "zh" to zh)

    /** 스냅샷 언어 → 문구. 없거나 모르는 값이면 기기 언어, 그것도 지원하지 않으면 영어 */
    fun of(language: String?): WidgetStrings =
      byLanguage[language] ?: byLanguage[Locale.getDefault().language.lowercase()] ?: en
  }
}
