package expo.modules.roundxupdates

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.LocaleList
import android.os.SystemClock
import android.provider.Settings
import org.json.JSONObject
import java.util.UUID

internal class FightSession(val json: JSONObject) {
  val id = json.getString("id")
  val event = json.getString("event")
  val demo = json.getBoolean("demo")
  val nonce = json.getString("nonce")
  val expires = json.getLong("expires")
  val ended = json.optBoolean("ended")
  val revision = json.optLong("revision", -1L)
  val remote = revision >= 0
  val state = FightState(json.getJSONObject("state"))

  fun withState(state: FightState): FightSession =
    FightSession(JSONObject(json.toString()).put("state", state.json))
}

internal class LiveUpdates private constructor(private val context: Context) {
  private val manager = context.getSystemService(NotificationManager::class.java)
  private val alarm = context.getSystemService(AlarmManager::class.java)
  private val prefs = context.getSharedPreferences("roundx_live_updates", Context.MODE_PRIVATE)
  private val appearance = context.getSharedPreferences("roundx_live_update_appearance", Context.MODE_PRIVATE)
  private val handler = Handler(Looper.getMainLooper())
  private val callbacks = mutableMapOf<String, Runnable>()
  private val pendingRenders = mutableMapOf<String, Runnable>()
  private val postedAt = mutableMapOf<String, Long>()

  fun enabled() = Build.VERSION.SDK_INT >= 33 && manager.areNotificationsEnabled() &&
    manager.getNotificationChannel(UPDATE_CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE

  fun canPromote() = Build.VERSION.SDK_INT >= 36 && manager.canPostPromotedNotifications()

  fun style() = appearance.getString("style", null) ?: "detailed"

  fun setStyle(style: String) {
    require(style == "detailed" || (style == "system" && canPromote()))
    if (style == style()) return
    check(appearance.edit().putString("style", style).commit())
    refreshAll()
  }

  fun setLocale(tag: String) {
    if (appearance.getString("locale", null) == tag) return
    check(appearance.edit().putString("locale", tag).commit())
    if (manager.getNotificationChannel(UPDATE_CHANNEL) != null) createChannel()
    refreshAll()
  }

  private fun localizedContext(): Context {
    val tag = appearance.getString("locale", null) ?: return context
    val configuration = Configuration(context.resources.configuration)
    configuration.setLocales(LocaleList.forLanguageTags(tag))
    return context.createConfigurationContext(configuration)
  }

  fun start(attributes: JSONObject, state: FightState) = start(attributes, state, null, 0)

  fun startRemote(attributes: JSONObject, state: FightState, endpoint: String, revision: Long) {
    require(revision in 0..(System.currentTimeMillis() / 1000 + 60))
    val id = requireNotNull(attributes.text("eventId"))
    val remote = RemoteLiveUpdates.get(context)
    require(remote.available() && remote.validEndpoint(id, endpoint))
    require(attributes.optBoolean("isDemo") == (id == ANDROID_DEMO_EVENT))
    start(attributes, state, endpoint, revision)
  }

  private fun start(attributes: JSONObject, state: FightState, endpoint: String?, revision: Long) {
    require(enabled()) { "Activa las notificaciones de RoundX en los ajustes de Android." }
    val id = requireNotNull(attributes.text("eventId")) { "Falta el identificador del evento." }
    require(id.length <= 120 && (endpoint != null || state.phase != "finished") &&
      state.sampledAt <= System.currentTimeMillis() + 60_000)
    val isDemo = attributes.optBoolean("isDemo")
    val existing = load(id)
    require(existing == null || existing.ended || !visible(existing)) { "Ya estás siguiendo este evento." }
    if (existing != null) clear(existing)
    createChannel()
    val session = FightSession(JSONObject()
      .put("id", id)
      .put("event", requireNotNull(attributes.text("event")))
      .put("demo", isDemo)
      .put("nonce", UUID.randomUUID().toString())
      .put("expires", System.currentTimeMillis() + SESSION_DURATION)
      .put("state", state.json))
    if (endpoint == null) {
      publish(session)
    } else {
      session.json.put("revision", revision)
      val remoteSession = FightSession(session.json)
      try {
        publish(remoteSession)
        RemoteLiveUpdates.get(context).start(id, endpoint, remoteSession.expires)
      } catch (error: Exception) {
        clear(remoteSession)
        throw error
      }
    }
  }

  fun applyRemote(id: String, payload: JSONObject) {
    val session = active(id)?.takeIf { it.remote } ?: return
    val now = System.currentTimeMillis()
    val version = payload.optLong("revision", -1L)
    if (version <= session.revision || version > now / 1000 + 60) return
    val state = runCatching { FightState(payload.getJSONObject("snapshot")) }.getOrNull() ?: return
    val end = payload.optBoolean("end")
    val previous = session.state
    if (state.sampledAt > now + 60_000) return
    // A later publication can skip intermediate pushes. Its complete snapshot supersedes
    // local history, subject to the same bout and round ordering.
    if (!end && (state.order < previous.order || (state.order == previous.order &&
        (state.id != previous.id || (previous.phase == "finished" && state.phase != "finished") ||
          (state.phase != "finished" && (state.round ?: 0) < (previous.round ?: 0)))))) return
    val finalExpiry = version * 1000 + RESULT_DURATION
    if (end && (state.phase != "finished" || finalExpiry <= now)) {
      clear(session)
      return
    }
    val json = JSONObject(session.json.toString()).put("revision", version).put("state", state.json)
    if (end) json.put("ended", true).put("expires", finalExpiry)
    publish(FightSession(json))
    if (end) RemoteLiveUpdates.get(context).stop(id)
  }

  fun update(id: String, snapshot: FightState) {
    val session = requireNotNull(active(id)) { "Esta actividad ya no está activa." }
    require(!session.remote) { "Esta actividad se actualiza de forma remota." }
    require(snapshot.sampledAt <= System.currentTimeMillis() + 60_000) { "La muestra tiene una fecha futura." }
    publish(session.withState(snapshot.after(session.state)))
  }

  fun snapshot(id: String) = active(id)?.state?.json?.toString()

  fun presentation(id: String): String? {
    val session = load(id) ?: return null
    val n = manager.activeNotifications.firstOrNull { it.tag == session.tag() && it.id == UPDATE_ID }?.notification ?: return null
    return if (Build.VERSION.SDK_INT >= 36 && (n.flags and Notification.FLAG_PROMOTED_ONGOING) != 0) "promoted" else "standard"
  }

  fun finish(id: String, confirmedAt: Long) {
    val session = requireNotNull(active(id)) { "Esta actividad ya no está activa." }
    require(!session.remote) { "Esta actividad se actualiza de forma remota." }
    require(session.state.phase == "finished" && confirmedAt >= session.state.sampledAt) { "Confirma el resultado antes de finalizar." }
    val finalState = JSONObject(session.state.json.toString()).apply { remove("nextBout") }
    publish(FightSession(JSONObject(session.json.toString())
      .put("ended", true).put("expires", System.currentTimeMillis() + RESULT_DURATION).put("state", finalState)))
  }

  fun dismiss(id: String) {
    load(id)?.let(::clear)
  }

  fun refreshAll() {
    for (id in prefs.all.keys) load(id)?.let { refresh(it.id, it.nonce) }
  }

  fun refresh(id: String, nonce: String) {
    val session = load(id)?.takeIf { it.nonce == nonce } ?: return
    if (session.expires <= System.currentTimeMillis() || !visible(session) || !enabled()) {
      clear(session)
    } else {
      publish(session)
    }
  }

  fun onDismissed(id: String, nonce: String) {
    load(id)?.takeIf { it.nonce == nonce }?.let(::clear)
  }

  @android.annotation.TargetApi(36)
  fun openPromotionSettings(activity: android.app.Activity) {
    if (Build.VERSION.SDK_INT >= 36) {
      try {
        activity.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_PROMOTION_SETTINGS)
          .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName))
      } catch (_: ActivityNotFoundException) {
        activity.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
          .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName))
      }
    }
  }

  private fun createChannel() {
    manager.createNotificationChannel(
      NotificationChannel(UPDATE_CHANNEL, localizedContext().getString(R.string.roundx_update_channel), NotificationManager.IMPORTANCE_LOW)
        .apply { setShowBadge(false) },
    )
  }

  private fun publish(session: FightSession) {
    check(prefs.edit().putString(session.id, session.json.toString()).commit())
    pendingRenders.remove(session.id)?.let(handler::removeCallbacks)
    val sinceLast = SystemClock.elapsedRealtime() - (postedAt[session.id] ?: -1000)
    if (sinceLast >= 300) {
      render(session)
    } else {
      // Coalesce rapid lab actions before asking the system to refresh the same card.
      val runnable = Runnable {
        pendingRenders.remove(session.id)
        load(session.id)?.takeIf { it.nonce == session.nonce }?.let(::render)
      }
      pendingRenders[session.id] = runnable
      handler.postDelayed(runnable, 300 - sinceLast)
    }
  }

  private fun render(session: FightSession) {
    val now = System.currentTimeMillis()
    val canPromote = style() == "system" && canPromote()
    val path = if (session.demo) "/android-live-update-lab" else "/event/${Uri.encode(session.id)}"
    val launch = requireNotNull(context.packageManager.getLaunchIntentForPackage(context.packageName))
      .setAction(Intent.ACTION_VIEW).setData(Uri.parse("mmalive://$path"))
      .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    val open = PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val notification = FightNotification(localizedContext(), session, now).build(open, callback(session, DISMISSED), canPromote)
    manager.notify(session.tag(), UPDATE_ID, notification)
    postedAt[session.id] = SystemClock.elapsedRealtime()
    schedule(session, now)
  }

  private fun schedule(session: FightSession, now: Long) {
    callbacks.remove(session.id)?.let(handler::removeCallbacks)
    val pending = callback(session, REFRESH)
    alarm.cancel(pending)
    if (session.ended) return // The platform handles removal of the final result.
    val deadline = listOfNotNull(session.state.deadline, session.state.staleAt, session.expires.takeIf { session.remote })
      .filter { it > now }.minOrNull() ?: return
    val delay = deadline - now
    val runnable = Runnable {
      callbacks.remove(session.id)
      refresh(session.id, session.nonce)
    }
    callbacks[session.id] = runnable
    handler.postDelayed(runnable, delay)
    // One best-effort boundary while idle. The system view ticks without per-second app work.
    alarm.set(AlarmManager.ELAPSED_REALTIME, SystemClock.elapsedRealtime() + delay, pending)
  }

  private fun callback(session: FightSession, action: String): PendingIntent {
    val data = Uri.Builder().scheme("roundx-update").authority(session.nonce).appendPath(session.id).build()
    val intent = Intent(context, UpdateReceiver::class.java).setAction(action).setData(data)
    return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE)
  }

  private fun active(id: String): FightSession? {
    val session = load(id) ?: return null
    if (session.ended) return null
    if (session.expires <= System.currentTimeMillis() || !visible(session) || !enabled()) {
      clear(session)
      return null
    }
    return session
  }

  private fun load(id: String): FightSession? = prefs.getString(id, null)?.let { raw ->
    runCatching { FightSession(JSONObject(raw)) }.getOrElse {
      prefs.edit().remove(id).apply()
      null
    }
  }

  private fun visible(session: FightSession) =
    manager.activeNotifications.any { it.tag == session.tag() && it.id == UPDATE_ID } ||
      postedAt[session.id]?.let { SystemClock.elapsedRealtime() - it < 2_000 } == true

  private fun clear(session: FightSession) {
    postedAt.remove(session.id)
    pendingRenders.remove(session.id)?.let(handler::removeCallbacks)
    callbacks.remove(session.id)?.let(handler::removeCallbacks)
    alarm.cancel(callback(session, REFRESH))
    prefs.edit().remove(session.id).apply()
    manager.cancel(session.tag(), UPDATE_ID)
    if (session.remote) RemoteLiveUpdates.get(context).stop(session.id)
  }

  private fun FightSession.tag() = "roundx-event:$id"

  companion object {
    private const val SESSION_DURATION = 8 * 60 * 60_000L
    private const val RESULT_DURATION = 15 * 60_000L
    internal const val REFRESH = "expo.modules.roundxupdates.REFRESH"
    internal const val DISMISSED = "expo.modules.roundxupdates.DISMISSED"

    // Broadcast callbacks and native methods are serialized on Android's main looper.
    private var instance: LiveUpdates? = null
    fun get(context: Context): LiveUpdates =
      instance ?: LiveUpdates(context.applicationContext).also { instance = it }
  }
}

class UpdateReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val id = intent.data?.lastPathSegment ?: return
    val nonce = intent.data?.authority ?: return
    val updates = LiveUpdates.get(context)
    when (intent.action) {
      LiveUpdates.REFRESH -> updates.refresh(id, nonce)
      LiveUpdates.DISMISSED -> updates.onDismissed(id, nonce)
    }
  }
}
