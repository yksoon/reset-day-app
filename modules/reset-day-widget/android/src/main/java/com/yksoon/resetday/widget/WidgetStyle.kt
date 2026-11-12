package com.yksoon.resetday.widget

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.sp
import androidx.glance.text.FontWeight
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider

/** 위젯 색·글자 (다크 그린 유리 톤 — iOS WidgetTheme과 맞춤) */
internal object WidgetStyle {
  val white = ColorProvider(Color.White)
  val muted = ColorProvider(Color(0xA6FFFFFF))
  val mint = ColorProvider(Color(0xFF34D399))
  val orange = ColorProvider(Color(0xFFFDBA74))
  val red = ColorProvider(Color(0xFFFCA5A5))
  val glass = ColorProvider(Color(0x1FFFFFFF))
  val buttonPrimary = ColorProvider(Color(0xFF22C55E))
  val track = ColorProvider(Color(0x29FFFFFF))

  fun text(size: Int, weight: FontWeight = FontWeight.Medium, color: ColorProvider = white) =
    TextStyle(color = color, fontSize = size.sp, fontWeight = weight)

  fun ddayLabel(dday: Int) = when {
    dday == 0 -> "D-Day"
    dday > 0 -> "D-$dday"
    else -> "D+${-dday}"
  }

  fun ddayColor(dday: Int) = when {
    dday < 0 -> red
    dday <= 3 -> orange
    else -> muted
  }
}
