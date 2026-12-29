package expo.modules.roundxupdates

import android.os.Build
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

class RoundXLiveUpdatesModule : Module() {
  private val updates get() = LiveUpdates.get(requireNotNull(appContext.reactContext))

  override fun definition() = ModuleDefinition {
    Name("RoundXLiveUpdates")

    OnActivityEntersForeground {
      if (Build.VERSION.SDK_INT >= 33) appContext.reactContext?.let {
        LiveUpdates.get(it).refreshAll()
        RemoteLiveUpdates.get(it).reconcile()
      }
    }

    AsyncFunction("isEnabled") { updates.enabled() }.runOnQueue(Queues.MAIN)

    AsyncFunction("canPromote") { updates.canPromote() }.runOnQueue(Queues.MAIN)

    AsyncFunction("setLocale") { tag: String -> updates.setLocale(tag) }.runOnQueue(Queues.MAIN)

    AsyncFunction("style") { updates.style() }.runOnQueue(Queues.MAIN)

    AsyncFunction("setStyle") { style: String -> updates.setStyle(style) }.runOnQueue(Queues.MAIN)

    AsyncFunction("start") { attributes: String, snapshot: String ->
      updates.start(JSONObject(attributes), FightState(JSONObject(snapshot)))
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("remoteAvailable") {
      RemoteLiveUpdates.get(requireNotNull(appContext.reactContext)).available()
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("remoteStatus") { eventId: String ->
      RemoteLiveUpdates.get(requireNotNull(appContext.reactContext)).load(eventId)?.takeIf { it.following }?.status
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("startRemote") { attributes: String, snapshot: String, endpoint: String, revision: Long ->
      updates.startRemote(JSONObject(attributes), FightState(JSONObject(snapshot)), endpoint, revision)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("update") { eventId: String, snapshot: String ->
      updates.update(eventId, FightState(JSONObject(snapshot)))
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("snapshot") { eventId: String -> updates.snapshot(eventId) }.runOnQueue(Queues.MAIN)

    AsyncFunction("presentation") { eventId: String -> updates.presentation(eventId) }.runOnQueue(Queues.MAIN)

    AsyncFunction("finishEvent") { eventId: String, confirmedAt: Long ->
      updates.finish(eventId, confirmedAt)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("dismiss") { eventId: String -> updates.dismiss(eventId) }.runOnQueue(Queues.MAIN)

    AsyncFunction("openPromotionSettings") {
      updates.openPromotionSettings(requireNotNull(appContext.currentActivity))
    }.runOnQueue(Queues.MAIN)
  }
}
