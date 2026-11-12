package com.yksoon.resetday.widget

import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone

/**
 * 'yyyy-MM-dd' 로컬 달력 날짜 ↔ epoch day.
 * minSdk 24라 java.time(API 26+)을 쓰지 않는다. 날짜만 다루므로 UTC 기준 epoch day 차이 = 달력 날짜 차이
 * (앱의 date-fns differenceInCalendarDays와 같은 의미).
 */
object LocalDay {
  private const val DAY_MS = 86_400_000L
  private val utc = TimeZone.getTimeZone("UTC")

  fun parse(value: String): Long {
    val (year, month, day) = value.split("-").map { it.toInt() }
    val calendar = Calendar.getInstance(utc).apply {
      clear()
      set(year, month - 1, day)
    }
    return Math.floorDiv(calendar.timeInMillis, DAY_MS)
  }

  fun format(epochDay: Long): String =
    SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { timeZone = utc }.format(epochDay * DAY_MS)

  /** 기기 시간대의 오늘 */
  fun today(): Long {
    val now = Calendar.getInstance()
    return parse(
      String.format(Locale.US, "%04d-%02d-%02d", now.get(Calendar.YEAR), now.get(Calendar.MONTH) + 1, now.get(Calendar.DAY_OF_MONTH)),
    )
  }

  /** 다음 로컬 자정까지 남은 밀리초 */
  fun millisToNextMidnight(): Long {
    val now = Calendar.getInstance()
    val midnight = (now.clone() as Calendar).apply {
      add(Calendar.DAY_OF_MONTH, 1)
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }
    return midnight.timeInMillis - now.timeInMillis
  }

  /** 요일 한 글자 (월~일) */
  fun weekdayLabel(epochDay: Long): String {
    // 1970-01-01은 목요일
    val index = Math.floorMod(epochDay + 3, 7L).toInt() // 0 = 월요일
    return listOf("월", "화", "수", "목", "금", "토", "일")[index]
  }

  fun isoNow(): String =
    SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply { timeZone = utc }.format(System.currentTimeMillis())
}
