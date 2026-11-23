package fr.louiscorbet.corxp

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.ViewConfiguration
import android.view.WindowManager
import android.widget.TextView
import kotlin.math.roundToInt

class CorxpTimerOverlayService : Service() {
  companion object {
    const val DEADLINE = "deadline"
    private const val CHANNEL = "corxp-timer-overlay"
    private const val NOTIFICATION_ID = 7242
    private val main = Handler(Looper.getMainLooper())
    private var appVisible = true
    private var instance: CorxpTimerOverlayService? = null

    fun setAppVisible(visible: Boolean) {
      main.post {
        appVisible = visible
        instance?.render()
      }
    }
  }

  private var deadline: Long = 0
  private var bubblePosition: Pair<Int, Int>? = null
  private var bubble: TextView? = null
  private val tick = Runnable { render() }
  private val windows by lazy { getSystemService(WindowManager::class.java) }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    instance = this
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    deadline = intent?.getLongExtra(DEADLINE, 0) ?: 0
    val notification = notification()
    if (Build.VERSION.SDK_INT >= 34) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
    render()
    return START_NOT_STICKY
  }

  private fun entryIntent(): Intent? = packageManager.getLaunchIntentForPackage(packageName)?.apply {
    action = Intent.ACTION_VIEW
    data = Uri.parse("corxp://rest-timer")
    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
  }

  @Suppress("DEPRECATION")
  private fun notification(): Notification {
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      getSystemService(NotificationManager::class.java).createNotificationChannel(
        NotificationChannel(CHANNEL, "Chrono flottant", NotificationManager.IMPORTANCE_LOW)
      )
      Notification.Builder(this, CHANNEL)
    } else Notification.Builder(this).setPriority(Notification.PRIORITY_LOW)
    entryIntent()?.let {
      builder.setContentIntent(PendingIntent.getActivity(this, NOTIFICATION_ID, it,
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
    }
    return builder.setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle("Chrono de repos CorXP")
      .setContentText("Toucher pour ouvrir la saisie")
      .setWhen(deadline)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setChronometerCountDown(true)
      .setOngoing(true)
      .build()
  }

  private fun render() {
    main.removeCallbacks(tick)
    val millis = deadline - System.currentTimeMillis()
    if (millis <= 0 || !Settings.canDrawOverlays(this)) {
      removeBubble()
      stopSelf()
      return
    }
    if (appVisible) {
      removeBubble()
    } else {
      val view = bubble ?: addBubble()
      val seconds = (millis + 999) / 1000
      view?.text = "${seconds / 60}:${(seconds % 60).toString().padStart(2, '0')}"
    }
    main.postDelayed(tick, ((millis - 1) % 1000) + 1)
  }

  private fun dp(value: Int) = (value * resources.displayMetrics.density).roundToInt()

  @Suppress("DEPRECATION")
  private fun addBubble(): TextView? {
    val view = TextView(this).apply {
      gravity = Gravity.CENTER
      setPadding(dp(10), 0, dp(10), 0)
      setTextColor(Color.WHITE)
      textSize = 18f
      typeface = Typeface.create("monospace", Typeface.BOLD)
      contentDescription = "Chrono de repos, ouvrir la saisie CorXP"
      background = GradientDrawable().apply {
        setColor(Color.rgb(22, 27, 45))
        setStroke(dp(1), Color.rgb(121, 197, 255))
        cornerRadius = dp(12).toFloat()
      }
      setOnClickListener { entryIntent()?.let { intent -> startActivity(intent) } }
    }
    val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      else WindowManager.LayoutParams.TYPE_PHONE
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT, dp(44), type,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
      PixelFormat.TRANSLUCENT
    ).apply {
      gravity = Gravity.TOP or Gravity.LEFT
      x = bubblePosition?.first ?: (resources.displayMetrics.widthPixels - dp(86)).coerceAtLeast(0)
      y = bubblePosition?.second ?: dp(110)
    }
    var downX = 0f
    var downY = 0f
    var originalX = 0
    var originalY = 0
    var dragged = false
    val slop = ViewConfiguration.get(this).scaledTouchSlop
    view.setOnTouchListener { touched, event ->
      when (event.actionMasked) {
        MotionEvent.ACTION_DOWN -> {
          downX = event.rawX
          downY = event.rawY
          originalX = params.x
          originalY = params.y
          dragged = false
          true
        }
        MotionEvent.ACTION_MOVE -> {
          val dx = event.rawX - downX
          val dy = event.rawY - downY
          if (kotlin.math.abs(dx) > slop || kotlin.math.abs(dy) > slop) dragged = true
          if (dragged) {
            val display = resources.displayMetrics
            params.x = (originalX + dx.roundToInt()).coerceIn(0, (display.widthPixels - view.width).coerceAtLeast(0))
            params.y = (originalY + dy.roundToInt()).coerceIn(0, (display.heightPixels - view.height).coerceAtLeast(0))
            windows.updateViewLayout(view, params)
            bubblePosition = params.x to params.y
          }
          true
        }
        MotionEvent.ACTION_UP -> {
          if (!dragged) touched.performClick()
          true
        }
        MotionEvent.ACTION_CANCEL -> true
        else -> false
      }
    }
    return try {
      windows.addView(view, params)
      view.also { bubble = it }
    } catch (_: SecurityException) {
      null
    } catch (_: WindowManager.BadTokenException) {
      null
    }
  }

  private fun removeBubble() {
    bubble?.let { windows.removeViewImmediate(it) }
    bubble = null
  }

  override fun onDestroy() {
    main.removeCallbacks(tick)
    removeBubble()
    if (instance === this) instance = null
    super.onDestroy()
  }
}
