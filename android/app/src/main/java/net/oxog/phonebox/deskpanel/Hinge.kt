package net.oxog.phonebox.deskpanel

import org.json.JSONObject
import kotlin.math.roundToLong

/** Our own rectangle: android.graphics.Rect is a stub in JVM unit tests. */
data class IntBox(val left: Int, val top: Int, val right: Int, val bottom: Int) {
    val width: Int get() = right - left
    val height: Int get() = bottom - top
}

/** The hinge in CSS pixels, relative to the web window, as the page consumes it. */
data class CssHinge(
    val x: Double,
    val y: Double,
    val w: Double,
    val h: Double,
    val vertical: Boolean,
    val source: String,
) {
    fun toJson(): String = JSONObject()
        .put("x", round2(x)).put("y", round2(y)).put("w", round2(w)).put("h", round2(h))
        .put("orientation", if (vertical) "vertical" else "horizontal")
        .put("source", source)
        .toString()

    private fun round2(v: Double): Double = (v * 100).roundToLong() / 100.0
}

object Hinge {
    /**
     * Null unless the hinge lies inside [web] across the split and has area: a window confined to one screen
     * has no hinge to avoid, and a zero-size fold is not a hinge. Along the fold it is cut to [web], since any inset
     * on the spanned window (a status or nav bar, a pre-R layout without fullscreen flags) makes the panel shorter
     * or narrower than the screen-long fold without changing where the screens meet.
     */
    fun toCss(hinge: IntBox, web: IntBox, density: Float, source: String): CssHinge? {
        if (hinge.width <= 0 || hinge.height <= 0) return null
        val vertical = hinge.height > hinge.width
        val box = if (vertical) {
            if (hinge.left < web.left || hinge.right > web.right) return null
            IntBox(hinge.left, maxOf(hinge.top, web.top), hinge.right, minOf(hinge.bottom, web.bottom))
        } else {
            if (hinge.top < web.top || hinge.bottom > web.bottom) return null
            IntBox(maxOf(hinge.left, web.left), hinge.top, minOf(hinge.right, web.right), hinge.bottom)
        }
        if (box.width <= 0 || box.height <= 0) return null
        val d = density.toDouble()
        return CssHinge(
            x = (box.left - web.left) / d,
            y = (box.top - web.top) / d,
            w = box.width / d,
            h = box.height / d,
            vertical = vertical,
            source = source,
        )
    }

    /**
     * WindowManager first (Jetpack's view of the fold), the display mask as the fallback. The mask is read by
     * reflection, so it is only asked when WindowManager reports nothing (spec: the fallback, not a second opinion).
     */
    fun pick(windowManager: IntBox?, displayMask: () -> IntBox?): Pair<IntBox, String>? {
        if (windowManager != null) return windowManager to "WindowManager"
        return displayMask()?.let { it to "DisplayMask" }
    }
}
