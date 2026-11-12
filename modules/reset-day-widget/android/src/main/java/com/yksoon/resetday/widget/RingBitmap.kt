package com.yksoon.resetday.widget

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.SweepGradient

/**
 * 결정형 원형 게이지. Glance(RemoteViews)에는 Canvas가 없고 CircularProgressIndicator는 무한 회전만 지원하므로
 * 비트맵으로 그려 ImageProvider로 넘긴다.
 */
object RingBitmap {
  fun render(progress: Double, sizePx: Int): Bitmap {
    val bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val stroke = sizePx * 0.12f
    val rect = RectF(stroke / 2, stroke / 2, sizePx - stroke / 2, sizePx - stroke / 2)
    val track = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = stroke
      color = 0x24FFFFFF
    }
    val arc = Paint(track).apply {
      strokeCap = Paint.Cap.ROUND
      shader = SweepGradient(
        sizePx / 2f, sizePx / 2f,
        intArrayOf(0xFF6EE7B7.toInt(), 0xFF22C55E.toInt(), 0xFF6EE7B7.toInt()), null,
      )
    }
    canvas.drawArc(rect, 0f, 360f, false, track)
    canvas.save()
    canvas.rotate(-90f, sizePx / 2f, sizePx / 2f)
    canvas.drawArc(rect, 0f, (360 * progress.coerceIn(0.02, 1.0)).toFloat(), false, arc)
    canvas.restore()
    return bitmap
  }
}
