package expo.modules.roundxupdates

import org.json.JSONObject

internal fun JSONObject.objectOrNull(key: String) = optJSONObject(key)

internal fun JSONObject.text(key: String): String? = (opt(key) as? String)?.takeIf(String::isNotBlank)

internal fun JSONObject.number(key: String): Int? =
  (opt(key) as? Number)?.let { value -> value.toInt().takeIf { value.toDouble() == it.toDouble() } }

internal class FightState(val json: JSONObject) {
  val bout = json.getJSONObject("bout")
  val id = bout.getString("id")
  val order = bout.getInt("order")
  val rounds = bout.getInt("totalRounds")
  val duration = bout.getInt("roundDurationSeconds")
  val left = bout.getJSONObject("left")
  val right = bout.getJSONObject("right")
  val phase = json.getString("phase")
  val round = json.number("round")
  val clock = json.objectOrNull("clock")
  val sampledAt = json.getLong("sampledAtMs")
  val staleAt = json.optLong("staleAtMs").takeIf { it > 0 }
  val result = json.objectOrNull("result")
  val remaining = clock?.number("remainingSeconds")
  val running = phase == "live" && clock?.optBoolean("running") == true
  val clockSampledAt = clock?.optLong("sampledAtMs", sampledAt) ?: sampledAt
  val deadline = remaining?.takeIf { running }?.let { clockSampledAt + it * 1000L }

  init {
    require(id.isNotBlank() && order > 0 && rounds in 1..5 && duration in 1..600 && sampledAt > 0)
    require(left.text("name") != null && right.text("name") != null)
    require(phase in setOf("upcoming", "live", "paused", "intermission", "finished"))
    require(round == null || round in 1..rounds)
    require(phase != "upcoming" || round == null)
    require((phase == "finished") == (result != null))
    require(staleAt == null || staleAt > clockSampledAt)
    require(clockSampledAt in 1..sampledAt)
    if (clock != null) {
      require(remaining != null && remaining in 0..duration && clock.opt("running") is Boolean)
      require(phase == "live" || phase == "intermission" || phase == "paused")
      require(clock.getBoolean("running") == (phase == "live"))
    }
    require(phase != "intermission" || (round != null && round > 1))
  }

  fun stale(now: Long) = staleAt?.let { it <= now } ?: false

  fun remainingAt(now: Long): Int? = deadline?.let { ((it - now).coerceAtLeast(0) + 999) / 1000 }
    ?.toInt()?.coerceAtMost(remaining ?: duration) ?: remaining

  fun winner(result: JSONObject?, left: String, right: String): String? {
    if (result == null || result.text("outcome") != null) return null
    return result.text("winner") ?: when (result.text("name")) {
      left -> "left"
      right -> "right"
      else -> null
    }
  }

  /** Same continuity rules as the per-event ActivityKit flow. */
  fun after(previous: FightState): FightState {
    require(sampledAt > previous.sampledAt) { "La muestra ya no está vigente." }
    val next = JSONObject(json.toString())
    if (id != previous.id) {
      require(order > previous.order && previous.phase == "finished" && phase == "live") {
        "Confirma el resultado antes de pasar al siguiente combate."
      }
      val leftName = previous.left.getString("name")
      val rightName = previous.right.getString("name")
      val result = previous.result
      next.put("lastBout", JSONObject().put("leftName", leftName).put("rightName", rightName)
        .put("winner", winner(result, leftName, rightName)).put("method", result?.text("method"))
        .put("outcome", result?.text("outcome")).put("round", result?.number("round")))
    } else {
      require(order == previous.order && (phase != "upcoming" || previous.phase == "upcoming") &&
        (previous.phase != "finished" || phase == "finished") &&
        (phase == "finished" || (round ?: 0) >= (previous.round ?: 0)) &&
        (phase != "intermission" || previous.phase == "intermission" || (round ?: 0) > (previous.round ?: 0))) {
        "El estado contradice el combate o el round confirmado."
      }
      if (previous.phase == "finished") next.put("bout", previous.bout)
      for (corner in listOf("left", "right")) {
        val saved = previous.json.objectOrNull(corner) ?: continue
        val incoming = next.objectOrNull(corner) ?: JSONObject()
        for (key in listOf("significant", "total", "takedowns", "knockdowns")) {
          if (incoming.isNull(key) && !saved.isNull(key)) incoming.put(key, saved.get(key))
        }
        next.put(corner, incoming)
      }
      if (next.isNull("lastBout")) next.put("lastBout", previous.json.objectOrNull("lastBout"))
    }
    return FightState(next)
  }
}
