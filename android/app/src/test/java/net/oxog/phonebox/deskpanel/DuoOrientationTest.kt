package net.oxog.phonebox.deskpanel

import android.content.pm.ActivityInfo
import org.junit.Assert.assertEquals
import org.junit.Test

class DuoOrientationTest {
    private val modes = listOf("landscape", "portrait", "auto")

    @Test fun duoWithDualOnFollowsTheDeviceForEveryMode() {
        for (m in modes)
            assertEquals(m, ActivityInfo.SCREEN_ORIENTATION_FULL_USER, DuoOrientation.forMode(m, dualDevice = true, dualOn = true))
    }

    @Test fun duoWithDualOffKeepsTodaysMapping() {
        assertEquals(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE, DuoOrientation.forMode("landscape", true, false))
        assertEquals(ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT, DuoOrientation.forMode("portrait", true, false))
        assertEquals(ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR, DuoOrientation.forMode("auto", true, false))
    }

    @Test fun otherPhonesKeepTodaysMappingWhateverDualSays() {
        assertEquals(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE, DuoOrientation.forMode("landscape", false, true))
        assertEquals(ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT, DuoOrientation.forMode("portrait", false, true))
        assertEquals(ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR, DuoOrientation.forMode("auto", false, true))
    }

    @Test fun anUnknownModeIsLandscape() {
        assertEquals(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE, DuoOrientation.forMode("sideways", false, false))
    }
}
