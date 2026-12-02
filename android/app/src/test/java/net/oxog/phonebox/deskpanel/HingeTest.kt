package net.oxog.phonebox.deskpanel

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The hinge arrives in screen pixels; the page needs it in CSS pixels relative to its own window. */
class HingeTest {
    @Test
    fun duoBookHingeBecomesCssPixels() {
        val css = Hinge.toCss(IntBox(1350, 0, 1434, 1800), IntBox(0, 0, 2784, 1800), 2.625f, "WindowManager")!!
        assertEquals(514.29, css.x, 0.01); assertEquals(0.0, css.y, 0.01)
        assertEquals(32.0, css.w, 0.01); assertEquals(685.71, css.h, 0.01)
        assertTrue(css.vertical)
    }

    @Test
    fun laptopHingeIsHorizontal() {
        assertFalse(Hinge.toCss(IntBox(0, 1350, 1800, 1434), IntBox(0, 0, 1800, 2784), 2.625f, "WindowManager")!!.vertical)
    }

    @Test
    fun aHingeOutsideASingleScreenWindowIsNone() {
        // app on the right screen only: its window starts after the hinge
        assertNull(Hinge.toCss(IntBox(1350, 0, 1434, 1800), IntBox(1434, 0, 2784, 1800), 2.625f, "DisplayMask"))
    }

    @Test
    fun aWindowOffsetIsSubtracted() {
        assertEquals(500.0, Hinge.toCss(IntBox(1100, 0, 1184, 1800), IntBox(100, 0, 2200, 1800), 2.0f, "WindowManager")!!.x, 0.01)
    }

    @Test
    fun windowManagerWinsOverDisplayMask() {
        val wm = IntBox(1350, 0, 1434, 1800); val dm = IntBox(1, 1, 2, 2)
        assertEquals(wm to "WindowManager", Hinge.pick(wm, dm))
        assertEquals(dm to "DisplayMask", Hinge.pick(null, dm))
        assertNull(Hinge.pick(null, null))
    }

    @Test
    fun jsonCarriesOrientationAndSource() {
        val json = JSONObject(CssHinge(1.0, 2.0, 3.0, 4.0, true, "DisplayMask").toJson())
        assertEquals("vertical", json.getString("orientation")); assertEquals("DisplayMask", json.getString("source"))
    }
}
