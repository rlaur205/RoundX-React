package expo.modules.roundxupdates

import android.content.Context
import android.content.pm.ApplicationInfo
import android.os.Handler
import android.os.Looper
import android.util.AtomicFile
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequest
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import com.google.android.gms.tasks.Tasks
import com.google.firebase.FirebaseApp
import com.google.firebase.installations.FirebaseInstallations
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.concurrent.ExecutionException
import java.util.concurrent.FutureTask
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

internal const val ANDROID_DEMO_EVENT = "roundx-lab-event-android"
private val eventIdPattern = Regex("[a-z0-9][a-z0-9-]{0,119}")
private val main = Handler(Looper.getMainLooper())
private const val TOMBSTONE_MS = 24 * 60 * 60_000L

internal class RemoteFollow(val json: JSONObject) {
  val endpoint: String = json.getString("endpoint")
  val version: Long = json.getLong("version")
  val expires: Long = json.getLong("expires")
  val following: Boolean = json.getBoolean("following")
  val status: String = json.getString("status")
}

internal class RemoteLiveUpdates private constructor(private val context: Context) {
  private val prefs = context.getSharedPreferences("roundx_remote_live_updates", Context.MODE_PRIVATE)

  fun available() = FirebaseApp.getApps(context).isNotEmpty()

  fun validEndpoint(id: String, endpoint: String): Boolean {
    if (!eventIdPattern.matches(id)) return false
    val url = runCatching { URI(endpoint) }.getOrNull() ?: return false
    if (url.host == null || url.userInfo != null || url.query != null || url.fragment != null ||
      url.rawPath != "/v1/live-activities/$id/android") return false
    val debug = context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
    if (id == ANDROID_DEMO_EVENT && !debug) return false
    return url.scheme == "https" || (debug && id == ANDROID_DEMO_EVENT &&
      url.scheme == "http" && url.host == "127.0.0.1" && url.port == 8787)
  }

  fun load(id: String): RemoteFollow? = prefs.getString(id, null)?.let { raw ->
    runCatching { RemoteFollow(JSONObject(raw)) }.getOrNull()
  }

  @Synchronized
  fun start(id: String, endpoint: String, expires: Long) {
    require(available() && validEndpoint(id, endpoint))
    val existing = load(id)
    require(existing == null || existing.endpoint == endpoint || existing.expires <= System.currentTimeMillis())
    save(id, endpoint, expires, true)
    enqueue(id, ExistingWorkPolicy.REPLACE)
  }

  @Synchronized
  fun stop(id: String) {
    val follow = load(id)?.takeIf { it.following } ?: return
    save(id, follow.endpoint, System.currentTimeMillis() + TOMBSTONE_MS, false)
    enqueue(id, ExistingWorkPolicy.REPLACE)
  }

  @Synchronized
  fun registered(installationId: String) {
    val fingerprint = android.util.Base64.encodeToString(
      MessageDigest.getInstance("SHA-256").digest(installationId.encodeToByteArray()), android.util.Base64.NO_WRAP,
    )
    val previous = prefs.getString("_fid", null)
    if (previous == fingerprint) return
    check(prefs.edit().putString("_fid", fingerprint).commit())
    if (previous != null) reconcile(renew = true)
  }

  @Synchronized
  fun reconcile(renew: Boolean = false) {
    val now = System.currentTimeMillis()
    for (id in prefs.all.keys) {
      if (!eventIdPattern.matches(id)) continue
      val follow = load(id) ?: continue
      if (follow.expires <= now) {
        if (follow.following) stop(id) else finishRequest(id, follow, null)
        continue
      }
      if (follow.following && renew) {
        save(id, follow.endpoint, follow.expires, true)
        enqueue(id, ExistingWorkPolicy.REPLACE)
      } else if (follow.status != "unavailable") {
        enqueue(id, ExistingWorkPolicy.KEEP)
      }
    }
  }

  @Synchronized
  fun finishRequest(id: String, follow: RemoteFollow, status: String?) {
    if (load(id)?.version != follow.version) return
    val edit = prefs.edit()
    if (status == null) edit.remove(id)
    else edit.putString(id, follow.json.put("status", status).toString())
    check(edit.commit())
  }

  private fun save(id: String, endpoint: String, expires: Long, following: Boolean) {
    val version = maxOf(System.currentTimeMillis(), prefs.getLong("_version", 0) + 1)
    val follow = JSONObject().put("endpoint", endpoint).put("version", version).put("expires", expires)
      .put("following", following).put("status", "pending")
    check(prefs.edit().putString(id, follow.toString()).putLong("_version", version).commit())
  }

  private fun enqueue(id: String, policy: ExistingWorkPolicy) {
    val request = OneTimeWorkRequest.Builder(RemoteFollowWorker::class.java)
      .setInputData(workDataOf("eventId" to id))
      .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
      .build()
    WorkManager.getInstance(context).enqueueUniqueWork("roundx-follow:$id", policy, request)
  }

  @Synchronized
  fun credential(): String {
    val file = AtomicFile(File(context.noBackupFilesDir, "roundx-fcm-installation"))
    if (file.baseFile.exists()) return file.readFully().decodeToString()
    val secret = ByteArray(32).also { SecureRandom().nextBytes(it) }
      .joinToString("") { "%02x".format(it.toInt() and 0xff) }
    val output = file.startWrite()
    try {
      output.write(secret.encodeToByteArray())
      file.finishWrite(output)
    } catch (error: IOException) {
      file.failWrite(output)
      throw error
    }
    return secret
  }

  companion object {
    @Volatile private var instance: RemoteLiveUpdates? = null
    fun get(context: Context): RemoteLiveUpdates = instance ?: synchronized(this) {
      instance ?: RemoteLiveUpdates(context.applicationContext).also { instance = it }
    }
  }
}

class RemoteFollowWorker(context: Context, parameters: WorkerParameters) : Worker(context, parameters) {
  override fun doWork(): Result {
    val id = inputData.getString("eventId") ?: return Result.failure()
    val remote = RemoteLiveUpdates.get(applicationContext)
    val follow = remote.load(id) ?: return Result.success()
    if (!remote.validEndpoint(id, follow.endpoint)) return Result.failure()
    if (follow.expires <= System.currentTimeMillis()) {
      remote.finishRequest(id, follow, null)
      return Result.success()
    }
    try {
      if (follow.status == "pending") {
        val fid = if (follow.following) {
          if (!remote.available()) return Result.failure()
          Tasks.await(FirebaseMessaging.getInstance().register(), 10, TimeUnit.SECONDS)
          Tasks.await(FirebaseInstallations.getInstance().id, 10, TimeUnit.SECONDS)
        } else null
        if (isStopped || remote.load(id)?.version != follow.version) return Result.success()
        val body = JSONObject().put("fid", fid ?: JSONObject.NULL).put("version", follow.version)
        if (follow.following) body.put("expiresAtMs", follow.expires)
        val (code, result) = request(follow.endpoint + "/subscription", remote.credential(), body)
        if (code == 429 || code >= 500) return Result.retry()
        if (!follow.following) {
          remote.finishRequest(id, follow, null)
          return Result.success()
        }
        remote.finishRequest(id, follow, if (code == 200 && result?.optBoolean("registered") == true)
          "registered" else "unavailable")
      }
      if (!follow.following || isStopped) return Result.success()
      val (code, response) = request(follow.endpoint + "/snapshot")
      if (code == 429 || code >= 500) return Result.retry()
      if (code == 200 && response != null && response.optJSONObject("attributes")?.text("eventId") == id) {
        main.post {
          val current = remote.load(id)
          if (current?.following == true && current.version == follow.version) {
            LiveUpdates.get(applicationContext).applyRemote(id, response)
          }
        }
      }
      return Result.success()
    } catch (_: IOException) {
      return Result.retry()
    } catch (_: ExecutionException) {
      return Result.retry()
    } catch (_: TimeoutException) {
      return Result.retry()
    } catch (_: org.json.JSONException) {
      return Result.failure()
    }
  }

  private fun request(url: String, secret: String? = null, body: JSONObject? = null): Pair<Int, JSONObject?> {
    val connection = URI(url).toURL().openConnection() as HttpURLConnection
    connection.instanceFollowRedirects = false
    connection.connectTimeout = 8_000
    connection.readTimeout = 8_000
    try {
      if (body != null) {
        connection.requestMethod = "PUT"
        connection.doOutput = true
        connection.setRequestProperty("Authorization", "Bearer $secret")
        connection.setRequestProperty("Content-Type", "application/json")
        val bytes = body.toString().encodeToByteArray()
        connection.setFixedLengthStreamingMode(bytes.size)
        connection.outputStream.use { it.write(bytes) }
      }
      val code = connection.responseCode
      val result = if (code == 200) connection.inputStream.bufferedReader().use { reader ->
        val chars = CharArray(4096)
        val text = StringBuilder()
        while (true) {
          val size = reader.read(chars)
          if (size < 0) break
          if (text.length + size > 8192) throw IOException("Response too large")
          text.append(chars, 0, size)
        }
        JSONObject(text.toString())
      } else null
      return code to result
    } finally {
      connection.disconnect()
    }
  }
}

class RoundXMessagingService : FirebaseMessagingService() {
  override fun onRegistered(installationId: String) {
    RemoteLiveUpdates.get(this).registered(installationId)
  }

  override fun onDeletedMessages() {
    RemoteLiveUpdates.get(this).reconcile()
  }

  override fun onMessageReceived(message: RemoteMessage) {
    val data = message.data
    val id = data["eventId"] ?: return
    if (!eventIdPattern.matches(id) || data["kind"] != "roundx.live.v1") return
    val revision = data["revision"]?.toLongOrNull()?.takeIf { it > 0 } ?: return
    val expires = data["expiresAtMs"]?.toLongOrNull() ?: return
    if (expires <= System.currentTimeMillis()) return
    val end = when (data["end"]) {
      "1" -> true
      "0" -> false
      else -> return
    }
    val raw = data["snapshot"]?.takeIf { it.length <= 4096 } ?: return
    val snapshot = runCatching { JSONObject(raw) }.getOrNull() ?: return
    val payload = JSONObject().put("revision", revision).put("end", end).put("snapshot", snapshot)
    val apply = FutureTask({
      if (expires > System.currentTimeMillis()) LiveUpdates.get(this).applyRemote(id, payload)
    }, Unit)
    main.post(apply)
    try {
      apply.get(3, TimeUnit.SECONDS)
    } catch (_: TimeoutException) {
      apply.cancel(false)
    } catch (_: InterruptedException) {
      apply.cancel(false)
      Thread.currentThread().interrupt()
    }
  }
}
