package fr.louiscorbet.corxp

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager
import java.io.File
import java.net.URL
import javax.net.ssl.HttpsURLConnection
import java.security.MessageDigest
import android.content.pm.PackageManager

class CorxpUpdates(context: ReactApplicationContext): ReactContextBaseJavaModule(context) {
  override fun getName() = "CorxpUpdates"
  private val busy = java.util.concurrent.atomic.AtomicBoolean(false)
  private fun code(info: android.content.pm.PackageInfo): Long =
    if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()

  @ReactMethod
  fun downloadAndInstall(url: String, expectedHash: String, promise: Promise) {
    val context = reactApplicationContext
    val activity = context.currentActivity
    if (activity == null) { promise.reject("NO_ACTIVITY", "Ouvre CorXP."); return }
    if (Build.VERSION.SDK_INT >= 26 && !context.packageManager.canRequestPackageInstalls()) {
      try {
        activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}")))
        promise.resolve("permission")
      } catch (e: Exception) { promise.reject("PERMISSION", e) }
      return
    }
    if (!busy.compareAndSet(false,true)) { promise.reject("BUSY","Téléchargement déjà en cours."); return }
    Thread {
      val dir = File(context.cacheDir,"corxp-updates")
      val apk = File(dir,"update.apk")
      try {
        val initial = URL(url)
        require(initial.protocol == "https" && initial.host == "github.com" && initial.path.contains("/releases/download/"))
        dir.mkdirs()
        apk.delete()
        var target = initial
        var redirects = 0
        val digest = MessageDigest.getInstance("SHA-256")
        while (true) {
          require(target.protocol == "https" && (target.host == "github.com" || target.host.endsWith(".githubusercontent.com")))
          val connection = target.openConnection() as HttpsURLConnection
          connection.instanceFollowRedirects = false
          connection.connectTimeout = 15000
          connection.readTimeout = 30000
          try {
            val status = connection.responseCode
            if (status in 300..399) {
              require(++redirects <= 5)
              target = URL(target, connection.getHeaderField("Location") ?: error("Redirection invalide"))
              continue
            }
            require(status == 200) { "Téléchargement HTTP $status" }
            val total = connection.contentLengthLong
            var received = 0L
            var last = -1
            connection.inputStream.use { input -> apk.outputStream().use { output ->
              val buffer = ByteArray(65536)
              while (true) {
                val count = input.read(buffer)
                if (count < 0) break
                received += count
                require(received <= 1024L * 1024 * 1024) { "APK trop volumineux" }
                output.write(buffer,0,count)
                digest.update(buffer,0,count)
                val percent = if(total > 0) (received*100/total).toInt().coerceIn(0,100) else 0
                if(percent != last) {
                  last = percent
                  context.getJSModule(com.facebook.react.modules.core.DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit("CorxpUpdateProgress",percent)
                }
              }
            } }
            require(total < 0 || received == total) { "Téléchargement incomplet" }
            break
          } finally { connection.disconnect() }
        }
        val actual = digest.digest().joinToString("") { "%02x".format(it.toInt() and 255) }
        require(expectedHash.isEmpty() || actual.equals(expectedHash,true)) { "Intégrité SHA-256 invalide" }
        val pm = context.packageManager
        val flags = PackageManager.GET_SIGNATURES
        val incoming = pm.getPackageArchiveInfo(apk.absolutePath,flags) ?: error("APK invalide")
        val installed = pm.getPackageInfo(context.packageName,flags)
        require(incoming.packageName == context.packageName && code(incoming) > code(installed)) { "APK incompatible ou version Android non supérieure" }
        val incomingSignatures = incoming.signatures?.toSet().orEmpty()
        val installedSignatures = installed.signatures?.toSet().orEmpty()
        require(incomingSignatures.isNotEmpty() && incomingSignatures == installedSignatures) { "Signature APK différente de CorXP" }
        activity.runOnUiThread {
          try {
            val uri = FileProvider.getUriForFile(context,context.packageName+".updates",apk)
            activity.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri,"application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
            promise.resolve("installer")
          } catch(e: Exception) { apk.delete(); promise.reject("INSTALL",e) }
          finally { busy.set(false) }
        }
      } catch(e: Exception) { apk.delete(); busy.set(false); promise.reject("DOWNLOAD",e) }
    }.start()
  }
}
class CorxpUpdatesPackage: ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(CorxpUpdates(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*,*>> = emptyList()
}
