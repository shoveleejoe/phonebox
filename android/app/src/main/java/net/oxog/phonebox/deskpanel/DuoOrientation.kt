package net.oxog.phonebox.deskpanel

import android.content.pm.ActivityInfo

/** Which orientation the activity asks the system for. */
object DuoOrientation {
    /**
     * A Surface Duo with dual-screen mode on follows the device completely, so the panel can sit on one screen or span
     * both in either posture; every other case is the panel's own choice: "portrait", "auto" (follow the phone) or landscape.
     */
    fun forMode(mode: String, dualDevice: Boolean, dualOn: Boolean): Int = when {
        dualDevice && dualOn -> ActivityInfo.SCREEN_ORIENTATION_FULL_USER
        mode == "portrait" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
        mode == "auto" -> ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR
        else -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
    }
}
