package dev.franciscodlx.nsmetaglasses

import android.app.Activity
import android.app.Application
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts
import java.lang.ref.WeakReference
import java.util.UUID
import kotlin.coroutines.resume
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import org.json.JSONObject

/**
 * NativeScript bridge over the shared GlassesController (Meta Wearables DAT).
 *
 * The SDK speaks coroutines and Flows; JavaScript gets one [call] with JSON in and out and a
 * status [Listener]. Every callback runs on the main thread, where NativeScript runs JavaScript.
 * NativeScript's activity is an AppCompatActivity, so permissions and Meta AI's permission
 * contract go through its ActivityResultRegistry, like in the other libraries.
 */
class MetaGlassesBridge(activity: Activity?) : ActivityHost {
  /** `done(resultJson, null, null)` or `done(null, code, message)`. */
  interface Callback {
    fun done(result: String?, code: String?, message: String?)
  }

  interface Listener {
    fun onStatus(status: String)
  }

  interface FrameListener {
    fun onFrame(frame: String)
  }

  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
  private val app: Application = (activity?.application ?: currentApplication())
  private var current = WeakReference(activity)
  private var listener: Listener? = null
  @Volatile private var frameListener: FrameListener? = null

  private val lifecycle = object : Application.ActivityLifecycleCallbacks {
    override fun onActivityResumed(activity: Activity) { current = WeakReference(activity) }
    override fun onActivityCreated(activity: Activity, state: Bundle?) { current = WeakReference(activity) }
    override fun onActivityDestroyed(activity: Activity) { if (current.get() === activity) current.clear() }
    override fun onActivityStarted(activity: Activity) = Unit
    override fun onActivityPaused(activity: Activity) = Unit
    override fun onActivityStopped(activity: Activity) = Unit
    override fun onActivitySaveInstanceState(activity: Activity, state: Bundle) = Unit
  }

  private val controller = GlassesController(
    context = app.applicationContext,
    host = this,
    mock = MockSupport(),
    emit = { status -> listener?.onStatus(JSONObject(status).toString()) },
    // Frames are encoded off the main thread; NativeScript runs JavaScript on the main thread.
    onFrame = { frame ->
      val json = JSONObject(frame).toString()
      scope.launch { frameListener?.onFrame(json) }
    },
  )

  init {
    app.registerActivityLifecycleCallbacks(lifecycle)
  }

  fun setStatusListener(listener: Listener?) {
    this.listener = listener
  }

  fun setFrameListener(listener: FrameListener?) {
    frameListener = listener
  }

  fun call(method: String, args: String, callback: Callback) {
    val options = runCatching { JSONObject(args) }.getOrDefault(JSONObject())
    scope.launch {
      try {
        val result = run(method, options)
        callback.done(if (result == null) "null" else JSONObject(result).toString(), null, null)
      } catch (e: GlassesException) {
        callback.done(null, e.code, e.message)
      } catch (e: Exception) {
        callback.done(null, "UNKNOWN", e.message ?: e.toString())
      }
    }
  }

  fun dispose() {
    app.unregisterActivityLifecycleCallbacks(lifecycle)
    controller.destroy()
    scope.cancel()
  }

  private suspend fun run(method: String, options: JSONObject): Map<String, Any>? {
    val timeout = options.optLong("timeoutMs", 20_000)
    return when (method) {
      "configure" -> controller.configure()
      "getStatus" -> controller.snapshot()
      "register" -> { controller.register(); null }
      "unregister" -> { controller.unregister(); null }
      "requestCameraPermission" -> mapOf("status" to controller.requestCameraPermission())
      "connect" -> { controller.connect(timeout); null }
      "startCamera" -> {
        controller.startCamera(CameraConfig(options.optString("quality", "medium"), options.optInt("frameRate", 15)), timeout)
        null
      }
      "capturePhoto" -> {
        val quality = (options.optDouble("jpegQuality", 0.7) * 100).toInt().coerceIn(1, 100)
        controller.capturePhoto(options.optInt("maxSide", 1024), quality, options.optBoolean("includeBase64", false), timeout)
      }
      "startPreview" -> {
        val quality = (options.optDouble("jpegQuality", 0.5) * 100).toInt().coerceIn(1, 100)
        controller.startPreview(
          PreviewConfig(options.optDouble("fps", 5.0), options.optInt("maxSide", 480), quality, options.optBoolean("includeBase64", false)),
          timeout,
        )
        null
      }
      "stopPreview" -> { controller.stopPreview(); null }
      "stopCamera" -> { controller.stopCamera(); null }
      "disconnect" -> { controller.disconnect(); null }
      "getAudioRoute" -> controller.audioRoute()
      "enableMock" -> { controller.enableMock(options.optString("imageUri", "")); null }
      "disableMock" -> { controller.disableMock(); null }
      else -> throw GlassesException("UNKNOWN", "Método desconocido: $method")
    }
  }

  // region ActivityHost

  override val activity: Activity?
    get() = current.get()

  override suspend fun requestPermission(permission: String): Boolean =
    launchForResult(ActivityResultContracts.RequestPermission(), permission) == true

  override suspend fun <I, O> launchForResult(contract: ActivityResultContract<I, O>, input: I): O? {
    val host = current.get() as? ComponentActivity
      ?: throw GlassesException("NO_ACTIVITY", "No hay una pantalla activa desde la cual pedirlo.")
    return suspendCancellableCoroutine { cont ->
      val key = "nativescript-meta-glasses-${UUID.randomUUID()}"
      var launcher: ActivityResultLauncher<I>? = null
      launcher = host.activityResultRegistry.register(key, contract) { result ->
        launcher?.unregister()
        if (cont.isActive) cont.resume(result)
      }
      cont.invokeOnCancellation { launcher.unregister() }
      launcher.launch(input)
    }
  }

  // endregion

  private companion object {
    @android.annotation.SuppressLint("PrivateApi")
    fun currentApplication(): Application =
      Class.forName("android.app.ActivityThread").getMethod("currentApplication").invoke(null) as Application
  }
}
