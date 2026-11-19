package fr.louiscorbet.corxp

import android.app.Activity
import android.app.AlarmManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager

class CorxpTimerPermissions(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  private var pending: Promise? = null
  private val requestCode = 7241
  private fun allowed(): Boolean = Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
    (reactApplicationContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager).canScheduleExactAlarms()

  init {
    context.addActivityEventListener(object : BaseActivityEventListener() {
      override fun onActivityResult(activity: Activity, request: Int, result: Int, data: Intent?) {
        if (request == requestCode) {
          pending?.resolve(allowed())
          pending = null
        }
      }
    })
  }

  override fun getName() = "CorxpTimerPermissions"

  @ReactMethod
  fun ensurePermission(promise: Promise) {
    if (allowed()) { promise.resolve(true); return }
    val activity = reactApplicationContext.currentActivity
    if (activity == null) { promise.reject("NO_ACTIVITY", "Ouvre CorXP pour autoriser le minuteur."); return }
    if (pending != null) { promise.reject("BUSY", "Une demande est déjà ouverte."); return }
    pending = promise
    try {
      activity.startActivityForResult(
        Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${reactApplicationContext.packageName}")),
        requestCode
      )
    } catch (error: Exception) {
      pending = null
      promise.reject("EXACT_ALARM", "Impossible d’ouvrir les autorisations Alarmes et rappels.", error)
    }
  }
}

class CorxpTimerPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(CorxpTimerPermissions(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
