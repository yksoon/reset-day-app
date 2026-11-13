package com.yksoon.resetday.widget

import org.json.JSONArray
import org.json.JSONObject

/** 앱의 src/types/widget.ts 계약과 같은 구조 (kotlinx.serialization 없이 org.json으로 파싱) */
data class WidgetItem(
  val id: String,
  val name: String,
  val iconName: String,
  val category: String,
  val cycleDays: Int,
  val lastReplacedDate: String,
  val nextReplaceDate: String,
) {
  private val lastDay by lazy { LocalDay.parse(lastReplacedDate) }
  private val nextDay by lazy { LocalDay.parse(nextReplaceDate) }

  /** 앱(date-fns differenceInCalendarDays)과 같은 의미: 로컬 달력 날짜 차이 (today = epoch day) */
  fun dDay(today: Long): Int = (nextDay - today).toInt()

  /** day에 교체일이 지나 있었는가 (앱 isCleanOn과 같은 규칙) */
  fun isOverdueOn(day: Long): Boolean = day >= lastDay && nextDay < day

  fun toJson(): JSONObject = JSONObject()
    .put("id", id).put("name", name).put("iconName", iconName).put("category", category)
    .put("cycleDays", cycleDays).put("lastReplacedDate", lastReplacedDate).put("nextReplaceDate", nextReplaceDate)

  companion object {
    fun fromJson(json: JSONObject) = WidgetItem(
      id = json.getString("id"),
      name = json.getString("name"),
      iconName = json.optString("iconName"),
      category = json.optString("category"),
      cycleDays = json.getInt("cycleDays"),
      lastReplacedDate = json.getString("lastReplacedDate"),
      nextReplaceDate = json.getString("nextReplaceDate"),
    )
  }
}

data class WidgetSnapshot(
  val baseDate: String,
  val generatedAt: String,
  val items: List<WidgetItem>,
  val history: Map<String, Boolean>,
  val streakBefore: Int,
  /** 앱이 해석한 표시 언어 ('ko'·'en'·'ja'·'zh'). 예전 스냅샷에는 없을 수 있다 → WidgetStrings가 기기 언어로 대체 */
  val language: String? = null,
) {
  fun toJson(): String = JSONObject()
    .put("version", SUPPORTED_VERSION)
    .put("baseDate", baseDate)
    .put("generatedAt", generatedAt)
    .put("items", JSONArray(items.map { it.toJson() }))
    .put("history", JSONObject(history))
    .put("streakBefore", streakBefore)
    .apply { if (language != null) put("language", language) }
    .toString()

  companion object {
    const val SUPPORTED_VERSION = 1

    /** 모르는 버전·손상된 JSON이면 null → 위젯은 "앱을 열어 주세요" 상태 */
    fun parse(raw: String?): WidgetSnapshot? = runCatching {
      val json = JSONObject(raw ?: return null)
      if (json.optInt("version") != SUPPORTED_VERSION) return null
      val items = json.getJSONArray("items").let { array -> (0 until array.length()).map { WidgetItem.fromJson(array.getJSONObject(it)) } }
      val historyJson = json.optJSONObject("history") ?: JSONObject()
      val history = historyJson.keys().asSequence().associateWith { historyJson.getBoolean(it) }
      WidgetSnapshot(
        json.getString("baseDate"),
        json.optString("generatedAt"),
        items,
        history,
        json.optInt("streakBefore"),
        json.optString("language").takeIf { it.isNotEmpty() },
      )
    }.getOrNull()
  }
}

/** 위젯이 렌더 시점 기준으로 다시 계산하는 통계 (iOS WidgetStats와 같은 규칙) */
class WidgetStats(snapshot: WidgetSnapshot, today: Long) {
  val total = snapshot.items.size
  val overdue = snapshot.items.count { it.dDay(today) < 0 }
  val healthyRatio = if (total == 0) 1.0 else (total - overdue).toDouble() / total
  val streakDays: Int
  /** 최근 7일 (epoch day, 지연 0 여부) — 마지막이 오늘 */
  val last7: List<Pair<Long, Boolean>>

  init {
    val baseDate = LocalDay.parse(snapshot.baseDate)
    fun isClean(day: Long): Boolean {
      // 스냅샷 기준일 이전은 앱이 계산한 기록, 이후는 품목 데이터로 직접 계산
      if (day < baseDate) snapshot.history[LocalDay.format(day)]?.let { return it }
      return snapshot.items.none { it.isOverdueOn(day) }
    }
    var streak = snapshot.streakBefore
    var day = baseDate
    while (day <= today) {
      streak = if (isClean(day)) streak + 1 else 0
      day++
    }
    streakDays = streak
    last7 = (6 downTo 0).map { offset -> (today - offset).let { it to isClean(it) } }
  }
}
