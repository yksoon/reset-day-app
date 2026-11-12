package com.yksoon.resetday.widget

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.first
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

private val Context.widgetStore by preferencesDataStore(name = "reset_day_widget")

/**
 * 앱 ↔ 위젯 공유 저장소 (앱 프로세스 공용 DataStore).
 * 위젯 receiver는 앱과 같은 프로세스라 ContentProvider 없이 이 싱글톤을 함께 쓴다.
 * DataStore edit은 원자적이므로 큐 추가/비우기가 경합에 안전하다.
 */
object WidgetRepository {
  private val SNAPSHOT = stringPreferencesKey("rd.widget.snapshot.v1")
  private val QUEUE = stringPreferencesKey("rd.widget.pendingActions.v1")

  suspend fun snapshot(context: Context): WidgetSnapshot? =
    WidgetSnapshot.parse(context.widgetStore.data.first()[SNAPSHOT])

  suspend fun saveSnapshot(context: Context, raw: String) {
    context.widgetStore.edit { it[SNAPSHOT] = raw }
  }

  /** 위젯 ✓: 스냅샷을 낙관적으로 갱신하고 앱에 넘길 액션을 큐에 쌓는다. 처리한 품목 이름을 돌려준다 */
  suspend fun markReplaced(context: Context, itemId: String, today: Long = LocalDay.today()): String? {
    var doneName: String? = null
    context.widgetStore.edit { prefs ->
      val snapshot = WidgetSnapshot.parse(prefs[SNAPSHOT]) ?: return@edit
      val item = snapshot.items.firstOrNull { it.id == itemId } ?: return@edit
      // 이미 오늘 교체한 품목이면 다시 처리하지 않는다 (연타·중복 탭)
      if (LocalDay.parse(item.lastReplacedDate) >= today) return@edit

      val todayString = LocalDay.format(today)
      val updated = item.copy(
        lastReplacedDate = todayString,
        nextReplaceDate = LocalDay.format(today + item.cycleDays),
      )
      prefs[SNAPSHOT] = snapshot.copy(items = snapshot.items.map { if (it.id == itemId) updated else it }).toJson()

      val queue = runCatching { JSONArray(prefs[QUEUE] ?: "[]") }.getOrDefault(JSONArray())
      val duplicate = (0 until queue.length()).any {
        val action = queue.getJSONObject(it)
        action.optString("itemId") == itemId && action.optString("date") == todayString
      }
      if (!duplicate) {
        queue.put(
          JSONObject()
            .put("actionId", UUID.randomUUID().toString())
            .put("type", "markReplaced")
            .put("itemId", itemId)
            .put("date", todayString)
            .put("createdAt", LocalDay.isoNow()),
        )
        prefs[QUEUE] = queue.toString()
      }
      doneName = item.name
    }
    return doneName
  }

  /** 앱이 큐를 읽고 비운다 (원자적) */
  suspend fun takePendingActions(context: Context): String {
    var raw = "[]"
    context.widgetStore.edit {
      raw = it[QUEUE] ?: "[]"
      it[QUEUE] = "[]"
    }
    return raw
  }
}
