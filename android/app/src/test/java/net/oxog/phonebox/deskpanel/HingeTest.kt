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
    fun aCrossAxisInsetClipsTheHingeInsteadOfDroppingIt() {
        // a status bar (or a pre-R layout without fullscreen flags) keeps the web box 48 px below the top of the screen:
        // the fold still crosses the whole panel, so it converts, cut to the panel's own height
        val css = Hinge.toCss(IntBox(1350, 0, 1434, 1800), IntBox(0, 48, 2784, 1800), 2.625f, "WindowManager")!!
        assertEquals(514.29, css.x, 0.01); assertEquals(0.0, css.y, 0.01)
        assertEquals(32.0, css.w, 0.01); assertEquals(1752 / 2.625, css.h, 0.01)
        assertTrue(css.vertical)
        // a nav bar on the right of the laptop posture: the horizontal fold is cut to the panel's width
        val laptop = Hinge.toCss(IntBox(0, 1350, 1800, 1434), IntBox(0, 0, 1674, 2784), 2.625f, "WindowManager")!!
        assertEquals(0.0, laptop.x, 0.01); assertEquals(514.29, laptop.y, 0.01)
        assertEquals(1674 / 2.625, laptop.w, 0.01); assertEquals(32.0, laptop.h, 0.01)
        assertFalse(laptop.vertical)
    }

    @Test
    fun theSplitAxisMustStillBeInside() {
        // the fold sticks out of the panel sideways (a window that ends inside the hinge): no hinge to split around
        assertNull(Hinge.toCss(IntBox(1350, 0, 1434, 1800), IntBox(0, 48, 1400, 1800), 2.625f, "WindowManager"))
        assertNull(Hinge.toCss(IntBox(0, 1350, 1800, 1434), IntBox(0, 0, 1674, 1400), 2.625f, "WindowManager"))
    }

    @Test
    fun windowManagerWinsOverDisplayMask() {
        val wm = IntBox(1350, 0, 1434, 1800); val dm = IntBox(1, 1, 2, 2)
        assertEquals(wm to "WindowManager", Hinge.pick(wm) { dm })
        assertEquals(dm to "DisplayMask", Hinge.pick(null) { dm })
        assertNull(Hinge.pick(null) { null })
    }

    @Test
    fun theDisplayMaskIsOnlyAskedWhenWindowManagerHasNoFold() {
        var asked = 0
        Hinge.pick(IntBox(1350, 0, 1434, 1800)) { asked++; IntBox(1, 1, 2, 2) }
        assertEquals(0, asked)
        Hinge.pick(null) { asked++; null }
        assertEquals(1, asked)
    }

    @Test
    fun jsonCarriesOrientationAndSource() {
        val json = JSONObject(CssHinge(1.0, 2.0, 3.0, 4.0, true, "DisplayMask").toJson())
        assertEquals("vertical", json.getString("orientation")); assertEquals("DisplayMask", json.getString("source"))
    }
}
