package expo.modules.roundxupdates

import android.annotation.TargetApi
import android.app.Notification
import android.app.PendingIntent
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.util.Locale

internal const val UPDATE_CHANNEL = "roundx_fight_updates"
internal const val UPDATE_ID = 33

internal class FightNotification(
  private val context: Context,
  private val session: FightSession,
  private val now: Long,
) {
  private val state = session.state
  private val clock = state.remainingAt(now)
  private val stale = state.stale(now)
  private val ticking = state.running && !stale && clock != null && clock > 0
  private val clockColor = when {
    stale -> R.color.roundx_update_secondary
    state.phase == "paused" && !state.json.optBoolean("awaitingDecision") -> R.color.roundx_update_pause
    state.phase == "live" -> R.color.roundx_update_active
    else -> R.color.roundx_update_primary
  }
  private val status = context.getString(when {
    stale -> R.string.roundx_update_stale
    state.json.optBoolean("awaitingDecision") -> R.string.roundx_update_decision
    state.phase == "live" -> R.string.roundx_update_live
    state.phase == "paused" -> R.string.roundx_update_paused
    state.phase == "intermission" -> R.string.roundx_update_intermission
    state.phase == "finished" -> R.string.roundx_update_finished
    else -> R.string.roundx_update_upcoming
  })
  private val matchup = "${displayName(state.left)} · ${displayName(state.right)}"
  private val round = state.round?.let { context.getString(R.string.roundx_update_round, it, state.rounds) }
  private val shortRound = state.round?.let { context.getString(R.string.roundx_update_round_short, it, state.rounds) }
  private val clockText = clock?.let { String.format(Locale.ROOT, "%d:%02d", it / 60, it % 60) }
  private val result = state.result?.let { resultLine(it, state.left.getString("name"), state.right.getString("name")) }
  private val head = listOfNotNull(round, status, clockText?.takeUnless { ticking }).joinToString(" · ")
  private val lastBout = state.json.objectOrNull("lastBout")
  private val next = state.json.objectOrNull("nextBout")?.let {
    context.getString(R.string.roundx_update_next, "${it.getString("leftName")} × ${it.getString("rightName")}")
  }
  private val stats = listOf(
    Stat("significant", R.string.roundx_update_significant, R.string.roundx_update_sig_short,
      R.id.roundx_red_sig, R.id.roundx_label_sig, R.id.roundx_blue_sig, R.id.roundx_bar_sig),
    Stat("takedowns", R.string.roundx_update_takedowns, R.string.roundx_update_td_short,
      R.id.roundx_red_td, R.id.roundx_label_td, R.id.roundx_blue_td, R.id.roundx_bar_td),
    Stat("knockdowns", R.string.roundx_update_knockdowns, R.string.roundx_update_kd_short,
      R.id.roundx_red_kd, R.id.roundx_label_kd, R.id.roundx_blue_kd, R.id.roundx_bar_kd),
  )

  fun build(open: PendingIntent, delete: PendingIntent, promote: Boolean): Notification {
    fun base() = Notification.Builder(context, UPDATE_CHANNEL)
      .setSmallIcon(R.drawable.roundx_live_update)
      .setContentTitle(matchup)
      .setContentText(result ?: head)
      .setSubText(if (session.demo) "${session.event} · ${context.getString(R.string.roundx_update_demo)}" else session.event)
      .setOnlyAlertOnce(true)
      .setOngoing(!session.ended)
      .setContentIntent(open)
      .setDeleteIntent(delete)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setColor(context.getColor(clockColor))
      .setShowWhen(false)
      .setTimeoutAfter((session.expires - now).coerceAtLeast(1))
      .apply {
        if (!session.ended) addAction(Notification.Action.Builder(null,
          context.getString(R.string.roundx_update_stop), delete).build())
      }

    if (Build.VERSION.SDK_INT >= 36 && promote && !session.ended && !stale && state.phase != "upcoming") {
      val notification = promoted(base())
      if (notification.hasPromotableCharacteristics()) return notification
    }
    return base()
      .setStyle(Notification.DecoratedCustomViewStyle())
      .setCustomContentView(views(R.layout.roundx_update_header, expanded = false))
      .setCustomBigContentView(views(R.layout.roundx_update_expanded, expanded = true))
      .build()
  }

  @TargetApi(36)
  private fun promoted(builder: Notification.Builder): Notification {
    val progress = Notification.ProgressStyle()
      .setStyledByProgress(false)
      .setProgressSegments((1..state.rounds).map {
        Notification.ProgressStyle.Segment(100).setColor(context.getColor(when {
          it == state.round -> clockColor
          it < (state.round ?: 0) -> R.color.roundx_update_round_done
          else -> R.color.roundx_update_rule
        }))
      })
      .setProgress(((state.round ?: 1) - 1) * 100 + 50)
    builder.addExtras(Bundle().apply { putBoolean(Notification.EXTRA_REQUEST_PROMOTED_ONGOING, true) })
      .setStyle(progress).setContentText(expandedText())
    portraitPair()?.let(builder::setLargeIcon)
    if (ticking) {
      builder.setWhen(requireNotNull(state.deadline))
        .setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true)
    } else {
      builder.setShortCriticalText(clockText ?: state.round?.let { "R$it" } ?: "")
    }
    return builder.build()
  }

  private fun expandedText() = SpannableStringBuilder().apply {
    paintLine(result ?: listOfNotNull(shortRound, status, clockText?.takeUnless { ticking }).joinToString(" · "),
      if (result != null) resultColor else clockColor)
    for ((index, row) in stats.withIndex()) {
      val (red, blue) = values(row)
      append(if (index == 0) "\n" else "  ")
      paintLine(red, R.color.roundx_update_red)
      append("–")
      paintLine(blue, R.color.roundx_update_blue)
      append(" ${context.getString(row.shortLabel)}")
    }
  }

  private val winner = state.winner(state.result, state.left.getString("name"), state.right.getString("name"))
  private val resultColor get() = if (winner == null) R.color.roundx_update_primary else R.color.roundx_update_active

  private fun SpannableStringBuilder.paintLine(text: String, color: Int) {
    val start = length
    append(text)
    if (isNotEmpty() && length > start) {
      setSpan(ForegroundColorSpan(context.getColor(color)), start, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    }
  }

  private fun views(layout: Int, expanded: Boolean) = RemoteViews(context.packageName, layout).apply {
    val left = state.left
    val right = state.right
    label(R.id.roundx_left_title, displayName(left),
      if (winner == "left") R.color.roundx_update_active else R.color.roundx_update_primary)
    label(R.id.roundx_right_title, displayName(right),
      if (winner == "right") R.color.roundx_update_active else R.color.roundx_update_primary)
    setContentDescription(R.id.roundx_left_title, left.getString("name"))
    setContentDescription(R.id.roundx_right_title, right.getString("name"))
    setViewVisibility(R.id.roundx_chronometer, if (ticking) View.VISIBLE else View.GONE)
    val timerColor = if (state.phase == "live" && !stale) R.color.roundx_update_primary else clockColor
    setColor(R.id.roundx_chronometer, "setTextColor", timerColor)
    setChronometerCountDown(R.id.roundx_chronometer, true)
    val remainingMs = (state.deadline ?: now) - now
    setChronometer(R.id.roundx_chronometer, SystemClock.elapsedRealtime() + remainingMs.coerceAtLeast(0), null, ticking)
    val resultMark = state.result?.let {
      val method = listOfNotNull(it.text("method"), it.number("round")?.let { round -> "R$round" }).joinToString(" · ")
      when (winner) {
        "left" -> listOf("←", method).filter(String::isNotBlank).joinToString(" ")
        "right" -> listOf(method, "→").filter(String::isNotBlank).joinToString(" ")
        else -> result
      }
    }
    label(R.id.roundx_result_caption, resultMark, resultColor)
    label(R.id.roundx_static_clock, if (ticking) null else if (result != null)
      context.getString(R.string.roundx_update_final) else clockText ?: shortRound ?: "—", timerColor)
    setImageViewBitmap(R.id.roundx_rounds, roundBars())
    setContentDescription(R.id.roundx_rounds, round ?: status)
    for ((view, fighter) in listOf(R.id.roundx_left_portrait to left, R.id.roundx_right_portrait to right)) {
      val image = portrait(fighter)
      if (image != 0) setImageViewResource(view, image) else setViewVisibility(view, View.INVISIBLE)
    }
    if (expanded) {
      val detail = status.takeUnless { result != null || (state.phase == "paused" &&
        !stale && !state.json.optBoolean("awaitingDecision")) }
      label(R.id.roundx_detail, detail, R.color.roundx_update_secondary)
      for (row in stats) {
        val (red, blue) = values(row)
        label(row.red, red, R.color.roundx_update_red)
        label(row.name, context.getString(row.label), R.color.roundx_update_secondary)
        label(row.blue, blue, R.color.roundx_update_blue)
        val graphic = comparison(red.toIntOrNull(), blue.toIntOrNull())
        setViewVisibility(row.bar, if (graphic == null) View.INVISIBLE else View.VISIBLE)
        if (graphic != null) setImageViewBitmap(row.bar, graphic)
      }
      label(R.id.roundx_last, previousMatchup(), R.color.roundx_update_secondary)
      label(R.id.roundx_next, next?.let {
        val heading = context.getString(R.string.roundx_update_next_heading)
        SpannableStringBuilder().apply {
          paintLine(heading, R.color.roundx_update_active)
          append(it.removePrefix(heading))
        }
      }, R.color.roundx_update_secondary)
    }
  }

  private fun previousMatchup() = lastBout?.let { bout ->
    val left = bout.getString("leftName")
    val right = bout.getString("rightName")
    val won = state.winner(bout, left, right)
    val outcome = when (bout.text("outcome")) {
      "draw", "noContest" -> resultLine(bout, left, right)
      else -> listOfNotNull(bout.text("method"), bout.number("round")?.let { "R$it" })
        .joinToString(" · ").takeIf(String::isNotBlank)
    }
    SpannableStringBuilder().apply {
      paintLine(context.getString(R.string.roundx_update_prev, ""), R.color.roundx_update_secondary)
      paintLine(left, if (won == "left") R.color.roundx_update_active else R.color.roundx_update_primary)
      append(" × ")
      paintLine(right, if (won == "right") R.color.roundx_update_active else R.color.roundx_update_primary)
      if (outcome != null) append(" · $outcome")
    }
  }

  private fun roundBars(): Bitmap {
    val bitmap = Bitmap.createBitmap(108, 10, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    val current = state.round ?: 0
    val width = (108f - (state.rounds - 1) * 6) / state.rounds
    for (round in 1..state.rounds) {
      val start = (round - 1) * (width + 6)
      paint.color = context.getColor(when {
        round > current -> R.color.roundx_update_rule
        round == current -> clockColor
        else -> R.color.roundx_update_round_done
      })
      canvas.drawRoundRect(start, 1f, start + width, 9f, 4f, 4f, paint)
    }
    return bitmap
  }

  private fun comparison(red: Int?, blue: Int?): Bitmap? {
    if (red == null || blue == null || red < 0 || blue < 0) return null
    val bitmap = Bitmap.createBitmap(300, 8, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    val max = maxOf(red, blue, 1).toFloat()
    fun bar(start: Float, end: Float, color: Int) {
      paint.color = context.getColor(color)
      canvas.drawRoundRect(start, 0f, end, 8f, 4f, 4f, paint)
    }
    bar(0f, 147f, R.color.roundx_update_rule)
    bar(153f, 300f, R.color.roundx_update_rule)
    if (red > 0) bar(147f * (1f - red / max), 147f, R.color.roundx_update_red)
    if (blue > 0) bar(153f, 153f + 147f * (blue / max), R.color.roundx_update_blue)
    return bitmap
  }

  private fun RemoteViews.label(id: Int, value: CharSequence?, color: Int) {
    setViewVisibility(id, if (value == null) View.GONE else View.VISIBLE)
    setTextViewText(id, value)
    setColor(id, "setTextColor", color)
  }

  private fun resultLine(result: JSONObject, left: String, right: String): String? {
    val winner = when (result.text("outcome")) {
      "draw" -> context.getString(R.string.roundx_update_draw)
      "noContest" -> context.getString(R.string.roundx_update_no_contest)
      else -> when (state.winner(result, left, right)) { "left" -> left; "right" -> right; else -> result.text("name") }
    }
    return listOfNotNull(winner, result.text("method"), result.number("round")?.let { "R$it" })
      .distinct().takeIf { it.isNotEmpty() }?.joinToString(" · ")
  }

  private fun displayName(fighter: JSONObject) = fighter.text("shortName") ?: fighter.getString("name")

  private fun portrait(fighter: JSONObject) = when (fighter.text("portrait")) {
    "moreno" -> R.drawable.roundx_moreno
    "johnson" -> R.drawable.roundx_johnson
    "topuria" -> R.drawable.roundx_topuria
    "makhachev" -> R.drawable.roundx_makhachev
    else -> 0
  }

  private fun portraitPair(): Bitmap? {
    val resources = listOf(portrait(state.left), portrait(state.right))
    if (resources.all { it == 0 }) return null
    val bitmap = Bitmap.createBitmap(128, 128, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    for ((index, id) in resources.withIndex()) {
      if (id == 0) continue
      val art = context.getDrawable(id)?.mutate() ?: continue
      val left = index * 64
      val width = (128f * art.intrinsicWidth / art.intrinsicHeight).toInt().coerceAtLeast(64)
      canvas.save()
      canvas.clipRect(left, 0, left + 64, 128)
      val offset = (width - 64) / 2
      art.bounds = Rect(left - offset, 0, left - offset + width, 128)
      art.draw(canvas)
      canvas.restore()
    }
    return bitmap
  }

  private fun values(row: Stat): Pair<String, String> {
    val a = state.json.objectOrNull("left")?.number(row.key)
    val b = state.json.objectOrNull("right")?.number(row.key)
    return (a?.toString() ?: "—") to (b?.toString() ?: "—")
  }

  private data class Stat(
    val key: String, val label: Int, val shortLabel: Int,
    val red: Int, val name: Int, val blue: Int, val bar: Int,
  )
}
