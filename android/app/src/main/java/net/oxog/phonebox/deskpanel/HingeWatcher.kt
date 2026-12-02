package net.oxog.phonebox.deskpanel

import android.app.Activity
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.View
import androidx.core.util.Consumer
import androidx.window.layout.FoldingFeature
import androidx.window.layout.WindowInfoTracker
import androidx.window.layout.WindowLayoutInfo
import androidx.window.java.layout.WindowInfoTrackerCallbackAdapter
import java.util.concurrent.Executor

/**
 * Finds the Surface Duo's hinge and reports it, in CSS pixels relative to the panel, whenever it changes.
 * WindowManager (Jetpack) is asked first; Microsoft's display mask, read by reflection because its library only
 * exists on the Duo, is the fallback for a Duo where WindowManager says nothing. Everything runs on the UI thread.
 */
class HingeWatcher(private val activity: Activity, private val onChange: (CssHinge?) -> Unit) {

    /** The hinge as last reported to [onChange], null while there is none. */
    @Volatile // the JavaBridge's thread reads it
    var last: CssHinge? = null
        private set

    // Raw fold in window coordinates, as the last layout info gave it (null: no separating, fully occluding fold)
    private var windowManagerBounds: IntBox? = null
    private var adapter: WindowInfoTrackerCallbackAdapter? = null
    private val uiHandler = Handler(Looper.getMainLooper())
    private val uiExecutor = Executor { uiHandler.post(it) }
    private var watchedContent: View? = null
    // onStart comes before the first layout pass, when the panel still measures 0x0 and no hinge can lie inside it;
    // the display mask has no callback of its own, so layout (and later moves or resizes that raise no
    // configuration change) is what re-asks. refresh() drops repeats.
    private val layoutListener = View.OnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> refresh() }
    private val consumer = Consumer<WindowLayoutInfo> { info -> guarded { onLayoutInfo(info) } }
    // Set once anything here has thrown: this runs on every phone, and a vendor's WindowManager extension that
    // misbehaves must not crash an ordinary phone for a feature it doesn't use. The watcher then stays quiet, hingeless.
    private var broken = false

    fun start() = guarded {
        if (adapter != null) return@guarded
        val a = WindowInfoTrackerCallbackAdapter(WindowInfoTracker.getOrCreate(activity))
        adapter = a
        watchedContent = activity.findViewById<View>(android.R.id.content)?.also { it.addOnLayoutChangeListener(layoutListener) }
        a.addWindowLayoutInfoListener(activity, uiExecutor, consumer)
        // the display mask needs no callback, so a Duo that WindowManager never reports still gets a first answer
        compute()
    }

    fun stop() {
        try { adapter?.removeWindowLayoutInfoListener(consumer) } catch (_: Throwable) {}
        adapter = null
        watchedContent?.removeOnLayoutChangeListener(layoutListener)
        watchedContent = null
    }

    /** Recomputes from the current geometry; call after anything that can move the panel (rotation, spanning). */
    fun refresh() = guarded { compute() }

    /** Runs [block] unless the watcher already failed; a throw stops it for good and leaves no hinge. */
    private inline fun guarded(block: () -> Unit) {
        if (broken) return
        try {
            block()
        } catch (e: Throwable) {
            broken = true
            Log.w("PhoneBox", "hinge watcher stopped: $e")
            stop()
            if (last != null) {
                last = null
                try { onChange(null) } catch (_: Throwable) {}
            }
        }
    }

    private fun compute() {
        val content = activity.findViewById<View>(android.R.id.content)
        val web = content?.let {
            val at = IntArray(2)
            it.getLocationOnScreen(at)
            IntBox(at[0], at[1], at[0] + it.width, at[1] + it.height)
        }
        val css = if (web == null) null else {
            val wm = windowManagerBounds?.let { toScreen(it) }
            Hinge.pick(wm) { displayMask() }?.let { (box, source) ->
                Hinge.toCss(box, web, activity.resources.displayMetrics.density, source)
            }
        }
        if (css != last) {
            last = css
            onChange(css)
        }
    }

    private fun onLayoutInfo(info: WindowLayoutInfo) {
        val fold = info.displayFeatures.filterIsInstance<FoldingFeature>()
            .firstOrNull { it.isSeparating && it.occlusionType == FoldingFeature.OcclusionType.FULL }
        windowManagerBounds = fold?.bounds?.let { IntBox(it.left, it.top, it.right, it.bottom) }
        if (fold != null) {
            // Task 3's "ever seen a hinge" memory: a Duo that is folded or not spanned right now still counts
            activity.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(EVER_HINGED, true).apply()
        }
        compute()
    }

    /** FoldingFeature bounds are relative to the window; the panel's geometry is in screen pixels. */
    private fun toScreen(box: IntBox): IntBox {
        val at = IntArray(2)
        activity.window.decorView.getLocationOnScreen(at)
        return IntBox(box.left + at[0], box.top + at[1], box.right + at[0], box.bottom + at[1])
    }

    @Suppress("DEPRECATION") // Display.getRotation through the window manager is the one call that exists on API 21
    private fun displayMask(): IntBox? {
        if (!hasDisplayMaskFeature(activity)) return null
        return try {
            val mask = Class.forName("com.microsoft.device.display.DisplayMask")
            val instance = mask.getMethod("fromResourcesRectApproximation", Context::class.java).invoke(null, activity)
            val rotation = activity.windowManager.defaultDisplay.rotation
            val rects = mask.getMethod("getBoundingRectsForRotation", Int::class.javaPrimitiveType)
                .invoke(instance, rotation) as? List<*>
            (rects?.firstOrNull() as? android.graphics.Rect)?.let { IntBox(it.left, it.top, it.right, it.bottom) }
        } catch (_: Throwable) {
            null // the library missing or changed shape: no hinge from this source
        }
    }

    companion object {
        const val PREFS = "phonebox.duo"
        const val EVER_HINGED = "everHinged"
        private const val DISPLAY_MASK_FEATURE = "com.microsoft.device.display.displaymask"

        fun hasDisplayMaskFeature(context: Context): Boolean =
            try { context.packageManager.hasSystemFeature(DISPLAY_MASK_FEATURE) } catch (_: Throwable) { false }
    }
}
