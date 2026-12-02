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
     * Null unless the hinge lies fully inside [web] and has area: a window confined to one screen
     * has no hinge to avoid, and a zero-size fold is not a hinge.
     */
    fun toCss(hinge: IntBox, web: IntBox, density: Float, source: String): CssHinge? {
        if (hinge.width <= 0 || hinge.height <= 0) return null
        val inside = hinge.left >= web.left && hinge.top >= web.top &&
            hinge.right <= web.right && hinge.bottom <= web.bottom
        if (!inside) return null
        val d = density.toDouble()
        return CssHinge(
            x = (hinge.left - web.left) / d,
            y = (hinge.top - web.top) / d,
            w = hinge.width / d,
            h = hinge.height / d,
            vertical = hinge.height > hinge.width,
            source = source,
        )
    }

    /** WindowManager first (Jetpack's view of the fold), the display mask as the fallback. */
    fun pick(windowManager: IntBox?, displayMask: IntBox?): Pair<IntBox, String>? = when {
        windowManager != null -> windowManager to "WindowManager"
        displayMask != null -> displayMask to "DisplayMask"
        else -> null
    }
}
