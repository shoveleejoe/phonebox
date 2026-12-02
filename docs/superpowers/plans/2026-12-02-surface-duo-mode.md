# Surface Duo Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the PhoneBox Android panel behave like a native Surface Duo app: two pages side by side (or stacked in laptop mode) when spanned, an optional pinned screen, correct rotation, and a live panel next to another app.

**Architecture:** Native code finds the hinge (Jetpack WindowManager first, Microsoft DisplayMask by reflection as a fallback), converts it to CSS pixels and pushes it to the WebView panel. A pure `dual.js` module turns viewport + hinge + settings into two panes. `main.js` lays each page out for its pane, makes the pager turn one page (book) or one spread (laptop), and treats "the current page" as "any visible page". Three new display settings live in the agent's config.

**Tech Stack:** Kotlin (Android, minSdk 21), androidx.window, vanilla ES modules (Chromium 83 syntax floor), C# .NET 10 agent, Playwright UI tests, JUnit 4, xUnit.

**Spec:** `docs/superpowers/specs/2026-12-02-surface-duo-mode-design.md`. Read it before any task. Section numbers below (§n) refer to it.

## Global Constraints

- minSdk 21; `NewApi` lint is fatal, so guard every call above API 21 with `Build.VERSION.SDK_INT`.
- Panel code must parse on Chromium 83: no `||=`, `&&=`, `??=`, private `#fields`, class static blocks (`syntax-level.spec.js`).
- UI elements are built with `textContent` / `h()`, never `innerHTML` with data.
- A hinge counts only when `isSeparating && occlusionType == FULL` (WindowManager), or when a DisplayMask rect lies inside the window.
- Setting values: `display.dualScreen` ∈ {`"pages"` (default), `"off"`}; `display.dualPin` = page id or `null` (default `null`); `display.dualPinSide` ∈ {`"start"`, `"end"` (default)}.
- Ordinary phones/tablets, and a Duo with `dualScreen: "off"`, must behave exactly as today, rotation included.
- No new agent endpoint; the Wi-Fi allow-list in `Lan.cs` is unchanged.
- Don't touch `CHANGELOG.md` or version numbers.
- Delivery is three branches/PRs: Phase 1 (Tasks 1–3), Phase 2 (Tasks 4–9), Phase 3 (Task 10). Task 11 runs at the end of each phase.
- CI commands: `dotnet test agent/PhoneBox.Agent.Tests`; `cd tools/ui-tests && npx playwright test`; `python tools/check-release.py`; `cd android && ./gradlew lintDebug assembleDebug testDebugUnitTest`.

## Review Focus

1. **Hinge pushed before the config or first layout exists** (cold start on a spanned Duo). Expected: the first real layout is already two-pane. Test in Task 6.
2. **Span/unspan in the middle of a smooth page turn.** Expected: the panel ends on the page it was heading to, in the new mode. Test in Task 6.
3. **One or two pages in total while spanned** (scroll range 0). Expected: both panes are filled or the second is empty, swipes and edge wrap do nothing odd, and no errors. Test in Task 6.
4. **A right-to-left language in book mode.** Expected: the left screen still shows page N and the right N + 1, as the pager is LTR today. Test in Task 6.
5. **A pinned page that is later disabled or deleted.** Expected: falls back to two pages with no pin and no blank screen. Test in Task 10.

---

## Phase 1 — native hinge, rotation, staying live

### Task 1: Hinge geometry (pure Kotlin)

**Files:**
- Create: `android/app/src/main/java/net/oxog/phonebox/deskpanel/Hinge.kt`
- Test: `android/app/src/test/java/net/oxog/phonebox/deskpanel/HingeTest.kt`

**Interfaces:**
- Produces:
  - `data class IntBox(val left: Int, val top: Int, val right: Int, val bottom: Int)`. Our own type, because `android.graphics.Rect` is a stub in JVM tests.
  - `data class CssHinge(val x: Double, val y: Double, val w: Double, val h: Double, val vertical: Boolean, val source: String) { fun toJson(): String }`. Values rounded to 2 decimals. JSON keys `x, y, w, h, orientation ("vertical"|"horizontal"), source`.
  - `object Hinge { fun toCss(hinge: IntBox, web: IntBox, density: Float, source: String): CssHinge?; fun pick(windowManager: IntBox?, displayMask: IntBox?): Pair<IntBox, String>? }`.
  - `hinge` and `web` are in screen pixels; `toCss` returns null unless the hinge lies fully inside `web` and has non-zero area. `pick` returns WindowManager's rect with `"WindowManager"`, else DisplayMask's with `"DisplayMask"`, else null.

- [ ] **Step 1: Write the failing tests** (`HingeTest`)

```kotlin
@Test fun duoBookHingeBecomesCssPixels() {
    val css = Hinge.toCss(IntBox(1350, 0, 1434, 1800), IntBox(0, 0, 2784, 1800), 2.625f, "WindowManager")!!
    assertEquals(514.29, css.x, 0.01); assertEquals(0.0, css.y, 0.01)
    assertEquals(32.0, css.w, 0.01); assertEquals(685.71, css.h, 0.01)
    assertTrue(css.vertical)
}
@Test fun laptopHingeIsHorizontal() {
    assertFalse(Hinge.toCss(IntBox(0, 1350, 1800, 1434), IntBox(0, 0, 1800, 2784), 2.625f, "WindowManager")!!.vertical)
}
@Test fun aHingeOutsideASingleScreenWindowIsNone() {
    // app on the right screen only: its window starts after the hinge
    assertNull(Hinge.toCss(IntBox(1350, 0, 1434, 1800), IntBox(1434, 0, 2784, 1800), 2.625f, "DisplayMask"))
}
@Test fun aWindowOffsetIsSubtracted() {
    assertEquals(500.0, Hinge.toCss(IntBox(1100, 0, 1184, 1800), IntBox(100, 0, 2200, 1800), 2.0f, "WindowManager")!!.x, 0.01)
}
@Test fun windowManagerWinsOverDisplayMask() {
    val wm = IntBox(1350, 0, 1434, 1800); val dm = IntBox(1, 1, 2, 2)
    assertEquals(wm to "WindowManager", Hinge.pick(wm, dm))
    assertEquals(dm to "DisplayMask", Hinge.pick(null, dm))
    assertNull(Hinge.pick(null, null))
}
@Test fun jsonCarriesOrientationAndSource() {
    val json = JSONObject(CssHinge(1.0, 2.0, 3.0, 4.0, true, "DisplayMask").toJson())
    assertEquals("vertical", json.getString("orientation")); assertEquals("DisplayMask", json.getString("source"))
}
```

- [ ] **Step 2: Run to see them fail.** Run: `cd android && ./gradlew testDebugUnitTest --tests '*HingeTest*'`. Expected: compilation failure (unresolved `Hinge`).
- [ ] **Step 3: Implement `Hinge.kt`** with the interfaces above. CSS px = (screen px − web origin) / density.
- [ ] **Step 4: Run the tests.** Same command. Expected: PASS.
- [ ] **Step 5: Commit.** `git add` both files; message `Duo: hinge geometry in CSS pixels`.

### Task 2: Hinge sources and the push to the panel

**Files:**
- Create: `android/app/src/main/java/net/oxog/phonebox/deskpanel/HingeWatcher.kt`
- Modify: `android/app/build.gradle.kts` (dependencies), `android/app/src/main/AndroidManifest.xml` (`<application>`), `android/app/src/main/java/net/oxog/phonebox/deskpanel/MainActivity.kt` (onStart/onStop, Bridge)

**Interfaces:**
- Consumes: `Hinge.toCss`, `Hinge.pick`, `IntBox`, `CssHinge` (Task 1).
- Produces:
  - `class HingeWatcher(activity: Activity, onChange: (CssHinge?) -> Unit) { fun start(); fun stop(); val last: CssHinge?; fun refresh() }`.
  - JS callback `window.onAndroidHinge(obj | null)`, where `obj` is `CssHinge.toJson()` parsed.
  - Bridge getter `hinge(key): String` (JSON or `"null"`), added to `BRIDGE` in Task 6.
  - `HingeWatcher.hasDisplayMaskFeature(context): Boolean`, which checks the system feature `com.microsoft.device.display.displaymask`.

- [ ] **Step 1: Add dependencies.** Add `androidx.window:window` and `androidx.window:window-java`, pinned to the newest stable release whose minSdk ≤ 21 and which builds with AGP 8.7.3 / Kotlin 2.0.21. Check `./gradlew :app:dependencies` resolves.
- [ ] **Step 2: Update the manifest.** Inside `<application>` add `<uses-library android:name="com.microsoft.device.display.displaymask" android:required="false" />` and `<meta-data android:name="android.allow_multiple_resumed_activities" android:value="true" />`.
- [ ] **Step 3: Implement `HingeWatcher`.**
  - **WindowManager:** `WindowInfoTrackerCallbackAdapter(WindowInfoTracker.getOrCreate(activity)).addWindowLayoutInfoListener(activity, mainExecutor, consumer)` in `start()`, removed in `stop()`. Keep the first `FoldingFeature` with `isSeparating && occlusionType == FoldingFeature.OcclusionType.FULL`. Its bounds are window-relative, so add the window origin to get screen coordinates.
  - **DisplayMask:** by reflection, `Class.forName("com.microsoft.device.display.DisplayMask")`, then `fromResourcesRectApproximation(Context)` and `getBoundingRectsForRotation(Int)` (rotation from `windowManager.defaultDisplay.rotation`), giving the first `Rect` in display coordinates. Catch every `Throwable` and treat it as none.
  - On each layout info, and on `onConfigurationChanged` via `refresh()`: compute `web` from `web.getLocationOnScreen` + size, `pick(...)`, `toCss(...)`. Call `onChange` only when the value changed.
  - Whenever WindowManager reports a qualifying feature, set SharedPreferences `phonebox.duo` → `everHinged = true`.
- [ ] **Step 4: Wire it into `MainActivity`.**
  - Create the watcher after the WebView. `start()` in `onStart`, `stop()` in `onStop`, `refresh()` at the end of `onConfigurationChanged`.
  - `onChange` runs `web.evaluateJavascript("window.onAndroidHinge && window.onAndroidHinge(${json ?: "null"})", null)` on the UI thread, guarded by `destroyed`/`hasWeb` like `pushPhoneMedia`.
  - Add `@JavascriptInterface fun hinge(key: String): String = if (ok(key)) watcher.last?.toJson() ?: "null" else "null"`.
- [ ] **Step 5: Build and lint.** Run: `cd android && ./gradlew lintDebug assembleDebug testDebugUnitTest`. Expected: BUILD SUCCESSFUL, no NewApi errors.
- [ ] **Step 6: Commit.** Message `Duo: report the hinge to the panel (WindowManager, DisplayMask fallback)`.

### Task 3: Rotation and staying live next to another app

**Files:**
- Create: `android/app/src/main/java/net/oxog/phonebox/deskpanel/DuoOrientation.kt`
- Modify: `MainActivity.kt` (`onCreate`, `setOrientation`, new `setDualScreen`, `onPause`/`onStop`/`onStart`/`onResume`)
- Test: `android/app/src/test/java/net/oxog/phonebox/deskpanel/DuoOrientationTest.kt`

**Interfaces:**
- Consumes: `HingeWatcher.hasDisplayMaskFeature`, the `everHinged` pref (Task 2).
- Produces:
  - `object DuoOrientation { fun forMode(mode: String, dualDevice: Boolean, dualOn: Boolean): Int }`. Returns `SCREEN_ORIENTATION_FULL_USER` when `dualDevice && dualOn`; otherwise `"portrait"` → `SENSOR_PORTRAIT`, `"auto"` → `FULL_SENSOR`, anything else → `SENSOR_LANDSCAPE` (today's mapping).
  - Bridge `setDualScreen(key: String, on: Boolean)`. It stores `dualOn` in the `phonebox.duo` prefs and re-applies `forMode(lastMode, ...)`.
  - The `dualOn` pref defaults to `true`.

- [ ] **Step 1: Write the failing tests.** Cover: a Duo with dual on gives `FULL_USER` for `"landscape"`, `"portrait"` and `"auto"`. A Duo with dual off gives today's three values. A non-Duo with dual on gives today's three values.
- [ ] **Step 2: Run to see them fail.** Run: `./gradlew testDebugUnitTest --tests '*DuoOrientationTest*'`. Expected: FAIL (unresolved).
- [ ] **Step 3: Implement.**
  - `forMode` as specified.
  - In `MainActivity`, `dualDevice = HingeWatcher.hasDisplayMaskFeature(this) || prefs.everHinged`.
  - `setOrientation` stores `lastMode` in the `phonebox.duo` prefs and uses `forMode`.
  - `onCreate` applies `forMode(prefs.lastMode ?: "landscape", dualDevice, prefs.dualOn)` before the WebView loads, so the first frame already has the right orientation.
  - Note for the Phase 1 PR description: until Phase 2 ships, a Duo follows the device's rotation while the panel still shows one page per window. That's expected, not a regression to fix.
- [ ] **Step 4: Stay live in multi-window.** In `onPause`, skip only `stream.stop()` and the `onAppPause(true)` + `web.onPause()` block when `Build.VERSION.SDK_INT >= 24 && isInMultiWindowMode`. Run that same block in `onStop` if it was skipped. Mirror it on the way back: `onStart` resumes if `onStop` paused, and `onResume` doesn't double-resume. Torch, dictation, sensors and `link.searchesAutomatically` stay in `onPause`.
- [ ] **Step 5: Run the tests and the build.** Run: `./gradlew lintDebug assembleDebug testDebugUnitTest`. Expected: PASS.
- [ ] **Step 6: Commit.** Message `Duo: follow the device's rotation and stay live beside another app`.

---

## Phase 2 — settings and two-page mode

### Task 4: Agent settings

**Files:**
- Modify: `agent/PhoneBox.Agent/Config.cs` (`DisplayConfig` near line 322; `Normalize` near lines 1111 and 1171), `agent/PhoneBox.Agent/config.default.json`, `config.default.linux.json`, `config.default.macos.json` (the `"display"` line)
- Test: `agent/PhoneBox.Agent.Tests/ConfigTests.cs` (new `DualScreenConfigTests` class beside `PageBarConfigTests`)

**Interfaces:**
- Produces: `DisplayConfig.DualScreen` (string, default `"pages"`), `DualPin` (string?, default null), `DualPinSide` (string, default `"end"`). They serialize as `dualScreen`, `dualPin`, `dualPinSide` and reach the phone in `display`.

- [ ] **Step 1: Write the failing test.** A `[Theory]` in the `PageBarConfigTests` style:

| Input JSON | DualScreen | DualPin | DualPinSide |
|---|---|---|---|
| `{}` | `"pages"` | null | `"end"` |
| `{"display":{"dualScreen":"off","dualPinSide":"start"}}` | `"off"` | null | `"start"` |
| `{"display":{"dualScreen":"wide","dualPinSide":"top"}}` | `"pages"` | null | `"end"` |
| `{"display":{"dualPin":"  "}}` | `"pages"` | null | `"end"` |

  Plus a `[Fact]` that `dualPin` naming a page id with stray spaces resolves to that page's id, like `HomePage` (reuse the `PageId` local).
- [ ] **Step 2: Run to see it fail.** Run: `dotnet test agent/PhoneBox.Agent.Tests --filter DualScreenConfigTests`. Expected: FAIL.
- [ ] **Step 3: Implement.** Add the properties with XML doc comments, normalization next to `PageBarSide`/`HomePage`, and `"dualScreen": "pages", "dualPin": null, "dualPinSide": "end"` in all three default JSON files.
- [ ] **Step 4: Run the test and the whole suite.** Run: `dotnet test agent/PhoneBox.Agent.Tests`. Expected: PASS.
- [ ] **Step 5: Commit.** Message `Duo: two-screen display settings`.

### Task 5: `dual.js` pane geometry

**Files:**
- Create: `android/app/src/main/assets/www/dual.js`
- Test: `tools/ui-tests/dual-screen.spec.js` (geometry block; it imports `/panel/dual.js` the way `upright.spec.js` imports `grid.js`)

**Interfaces:**
- Produces:
  - `export function dualLayout(viewW, viewH, hinge, display)`. Returns `null` or `{ axis: 'v'|'h', panes: [Box, Box], hinge: Box, pin: { side: 'start'|'end', pageId } | null, main: 0|1 }`, where `Box = { x, y, w, h }` in CSS px and `panes[0]` is the left/top screen.
  - `export const paneSize = (dual, viewW, viewH) => ({ w, h })`: `panes[0]`'s size, or the viewport when `dual` is null.
  - `pin` is filled only from `display.dualPin`/`dualPinSide`. Task 10 validates the page id.

- [ ] **Step 1: Write the failing tests** (`test.describe('dualLayout')`):
  - `dualLayout(1060, 686, {x:514,y:0,w:32,h:686,orientation:'vertical'}, {})` gives `axis 'v'`, `panes[0] {x:0,y:0,w:514,h:686}`, `panes[1] {x:546,y:0,w:514,h:686}`, `main 1`, `pin null`.
  - Laptop `(686, 1060, {x:0,y:514,w:686,h:32,orientation:'horizontal'}, {})` gives `axis 'h'`, `panes[1].y 546`, `main 0`.
  - Returns `null` when the hinge is null, when `display.dualScreen === 'off'`, when the hinge lies outside the viewport, or when it has zero area.
  - With `{dualPin:'deck'}`, `pin` is `{side:'end', pageId:'deck'}` and `main` is 0 (the unpinned pane). With `dualPinSide:'start'`, `main` is 1.
- [ ] **Step 2: Run to see them fail.** Run: `cd tools/ui-tests && npx playwright test dual-screen.spec.js -g dualLayout`. Expected: FAIL (module 404).
- [ ] **Step 3: Implement `dual.js`.** No DOM access, Chromium 83 syntax.
- [ ] **Step 4: Run the tests.** Same command. Expected: PASS.
- [ ] **Step 5: Commit.** Message `Duo: pane geometry for a spanned panel`.

### Task 6: Pane-aware layout and the two-page pager

**Files:**
- Modify: `android/app/src/main/assets/www/main.js` (`BRIDGE` line 69; `isPortrait` 1950; `buildLayout` 1968–2057; `pageWidth`/`goPage` 2384–2399; `onScroll` 2731; the edge-wrap block 2975–3050; the resize listener 3153; the config-apply block near 3560; the battery report 3914)
- Modify: `android/app/src/main/assets/www/style.css` (`#pager`, `.page` near lines 84–110)
- Test: `tools/ui-tests/dual-screen.spec.js`

**Interfaces:**
- Consumes: `dualLayout`, `paneSize` (Task 5); `window.onAndroidHinge` and `bridge.hinge` (Task 2); `bridge.setDualScreen` (Task 3).
- Produces (exported from `main.js`):
  - `export let dual` (the current `dualLayout` result or null)
  - `export function visiblePages(): number[]` (pager indices on screen: 1 or 2)
  - `export function pageShown(page): boolean` (true when the page object is visible, or pinned in Task 10)
  - `export function pagesPerTurn(): 1|2`

- [ ] **Step 1: Write the failing tests.** Seed 5 note pages titled P1…P5, and fake the hinge with `page.evaluate(() => window.onAndroidHinge({...}))`.
  - **Book** (viewport 1060 × 686, hinge x 514, w 32):
    - `visiblePages()` is `[0, 1]`.
    - Every `.page .w` box of the two visible pages lies inside `[0, 514]` or `[546, 1060]`.
    - After `goPage(1, true)` it's `[1, 2]`.
    - `goPage(4, true)` gives `[3, 4]`.
    - A real swipe (mouse drag of −514 px on the pager) moves by one.
  - **Laptop** (686 × 1060, horizontal hinge y 514, h 32):
    - `[0, 1]`, then `goPage(2, true)` gives `[2, 3]`, then `goPage(4, true)` gives `[4]`.
    - Boxes lie inside `[0, 514]` or `[546, 1060]` vertically.
  - **Pane layout:** in book mode each page's grid uses the upright columns (`grid-template-columns` has 6 tracks). In laptop mode it has 12.
  - **Unspan:** `onAndroidHinge(null)` keeps `pages[curPage]` (go to P3, unspan, still P3) and gives `visiblePages()` `[2]`.
  - **Setting off:** `display.dualScreen: 'off'` plus the hinge gives a normal one-page panel.
  - **Review Focus 1:** call `onAndroidHinge` before the demo config is applied. The first layout with pages is two-pane.
  - **Review Focus 2:** `goPage(3)` (smooth) immediately followed by `onAndroidHinge(null)` settles with `pages[curPage]` = P4.
  - **Review Focus 3:** with 1 page and with 2 pages in book mode, no page errors (collect `pageerror`), and a swipe leaves `visiblePages()` unchanged.
  - **Review Focus 4:** with `display.language: 'ar'` in book mode, the P1 box is in the left pane.
- [ ] **Step 2: Run to see them fail.** Run: `npx playwright test dual-screen.spec.js`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.**
  - **Hinge input:** `window.onAndroidHinge = (o) => { hinge = o; applyDual(); }`. At startup, read `bridge.hinge` once if present. `applyDual()` recomputes `dual` from `window.innerWidth/innerHeight`, the hinge and `cfg.display`. It sets `body.dual`, `.dual-v`/`.dual-h` and the CSS vars `--pb-pane-w`, `--pb-pane-h`, `--pb-hinge`, then calls `buildLayout(); goPage(curPage, true)`.
  - **Pane size everywhere:** `buildLayout`, `isPortrait`, the overview's `designGrid` call and the battery report's `viewWidth/viewHeight` all use `paneSize(dual, innerWidth, innerHeight)`. Add `dual` (axis + pane size) to `layoutKey`.
  - **Book CSS:** `body.dual-v .page { flex-basis: var(--pb-pane-w); margin-inline-end: var(--pb-hinge) }`. `pageWidth()` returns pane + hinge.
  - **Laptop CSS:** `body.dual-h #pager { display: grid; grid-auto-flow: column; grid-template-rows: var(--pb-pane-h) var(--pb-pane-h); row-gap: var(--pb-hinge); grid-auto-columns: 100vw }`, with `.page` height `var(--pb-pane-h)`. `pageWidth()` returns the full width.
  - **Scroll ↔ page:** one helper pair, `scrollFor(i)` and `pageAt(scrollLeft)`. Book: `min(i, pages.length - 2) * pitch`. Laptop: `floor(i / 2) * width`, and `pageAt` gives `col * 2`. `goPage` and `onScroll` use them. `goPage(i)` is a no-op move when `visiblePages()` already contains `i`.
  - **Edge wrap** compares against the first/last reachable position instead of `pages.length - 1`.
  - **Rotation lock:** where the config is applied, call `bridge.setDualScreen(d.dualScreen !== 'off')` before `setOrientation`, and call `applyDual()` (a settings change can toggle the mode). Add `'hinge'` and `'setDualScreen'` to `BRIDGE`.
- [ ] **Step 4: Run the tests.** Run: `npx playwright test dual-screen.spec.js grid.spec.js upright.spec.js tablet-rows.spec.js navigation.spec.js edge-wrap.spec.js page-dots.spec.js syntax-level.spec.js`. Expected: PASS.
- [ ] **Step 5: Commit.** Message `Duo: two pages side by side or stacked while spanned`.

### Task 7: "Current page" means any visible page

**Files:**
- Modify: `android/app/src/main/assets/www/main.js` (lines 2060, 2155, 2279, 2371–2372, 2475–2561, 2496–2504, 2625–2648, 2767, 3150, 3502, 3902)
- Modify: `widgets/basic.js:1828`, `widgets/camera.js:35`, `widgets/console.js:99`, `widgets/controls.js:134`, `widgets/dictate.js:37`, `widgets/pc.js:125,179,373,1560`, `widgets/photos.js:24`, `widgets/spectrum.js:41`
- Test: `tools/ui-tests/dual-screen.spec.js`

**Interfaces:**
- Consumes: `visiblePages()`, `pageShown(page)` (Task 6).

- [ ] **Step 1: Write the failing tests** (book mode, 5 pages):
  - `pageOf(kind)` is true for a kind only on the right-hand page.
  - Both visible pages' dots have `.on`.
  - A rule/`gotoPageRef` to the right-hand page leaves `curPage` unchanged.
  - The idle return doesn't move when the home page is in the right pane.
  - The overview marks both visible tiles `.on`.
  - A camera-style visibility check (`pageShown(pages[1])`) is true.
- [ ] **Step 2: Run to see them fail.** Run: `npx playwright test dual-screen.spec.js -g "visible page"`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Each listed comparison asks "is page X on screen". Change those to `visiblePages().includes(i)` / `pageShown(page)`.
  - `activeSet()` covers each visible page ±1.
  - Places that ask "which page to leave from / return to" (`ruleHold.from`, `prevId`, `pausedPageId`, the rotation list index) keep using `curPage`.
  - Automatic rotation steps by `pagesPerTurn()`.
- [ ] **Step 4: Run the tests and the regression set.** Run: `npx playwright test dual-screen.spec.js rotation.spec.js rotation-idle.spec.js rules-pause.spec.js idle-swipe.spec.js idle-sync.spec.js camera.spec.js console.spec.js controls.spec.js spectrum.spec.js page-bar.spec.js`. Expected: PASS.
- [ ] **Step 5: Commit.** Message `Duo: rules, widgets and dots treat either screen's page as current`.

### Task 8: Overlays and chrome stay off the hinge

**Files:**
- Modify: `android/app/src/main/assets/www/style.css`, `controls.css` (overlay rules for `#approval`, `#navCard`, `#navChip`, `.toast`, `.p-sheet`, `#wake`, `#offline`, `#dots`, `#ptitle`, `#night`, `#overview`, `#pagePauseOverlay`)
- Modify: `main.js` (the page-bar mode applier near line 2843: while `dual` is set, use dots; pixel shift keeps its offsets inside each pane)
- Test: `tools/ui-tests/dual-screen.spec.js`

**Interfaces:**
- Consumes: `dual.main`, `dual.panes` via the CSS vars from Task 6. Add `--pb-main-x`, `--pb-main-y`, `--pb-main-w`, `--pb-main-h` (the main pane's box), set in `applyDual()`.

- [ ] **Step 1: Write the failing tests.** In book and laptop mode, these bounding boxes lie inside the main pane (book: x ≥ 546; laptop: y + h ≤ 514): the approval card (open it via the demo's approval helper used by `claude-question-card.spec.js`), a toast (`toast('x')`), `#nClock` with the night screen forced on (`aod.spec.js` shows how), and `#dots`. In the overview, no tile crosses the hinge strip.
- [ ] **Step 2: Run to see them fail.** Run: `npx playwright test dual-screen.spec.js -g overlay`. Expected: FAIL.
- [ ] **Step 3: Implement.** Use `body.dual` rules that position these elements within `--pb-main-*`. The overview grid gets a hinge-wide gutter (`column-gap` or `row-gap` = `--pb-hinge`, columns aligned to the panes). While `dual`, `pageBar` other than `dots` renders as dots.
- [ ] **Step 4: Run the tests and the regression set.** Run: `npx playwright test dual-screen.spec.js aod.spec.js burnin.spec.js page-bar.spec.js pagebar-tight.spec.js claude-question-card.spec.js panel.spec.js`. Expected: PASS.
- [ ] **Step 5: Commit.** Message `Duo: prompts, toasts and the night clock stay on one screen`.

### Task 9: Settings page, translations and the diagnostics line

**Files:**
- Modify: `agent/PhoneBox.Agent/settings.html` (Display section after the Orientation field at line ~906; script list at ~1244–1248)
- Create: `android/app/src/main/assets/www/locale-zz-duo.js` (same deep-merge pattern as `locale-zz-bambu.js`, with all languages in `i18n.js`)
- Modify: `android/app/src/main/assets/www/index.html` (script list before `i18n.js`), `tools/pages/build.py` / `tools/check-release.py` only if they list locale files (check with `grep -n zz-bambu`)
- Modify: `main.js` `openOverview` (diagnostics line)
- Test: `tools/ui-tests/dual-screen.spec.js`, and the existing `i18n-coverage.spec.js` / `i18n.spec.js`

**Interfaces:**
- Consumes: the config fields from Task 4; `hinge.source` (Task 2's JSON).
- Produces these i18n keys (English copy fixed here):
  - `s.display.duo` "Two-screen devices (Surface Duo)"
  - `s.display.duoLayout` "Layout"
  - `s.display.duoLayout.pages` "Two pages side by side"
  - `s.display.duoLayout.off` "One wide screen (off)"
  - `s.display.duoPin` "Pin a screen"
  - `s.display.duoPin.none` "Nothing pinned"
  - `s.display.duoPinSide` "Pinned screen"
  - `s.display.duoPinSide.start` "Left or top"
  - `s.display.duoPinSide.end` "Right or bottom"
  - `s.display.duoHint` "Applies only while the panel spans both screens of a device with a hinge. On such a device the panel follows the device's rotation unless the layout is off."
  - `panel.hingeSource` "Hinge: {source}"

- [ ] **Step 1: Write the failing tests.**
  - Settings: selecting "One wide screen (off)" saves `display.dualScreen = 'off'`.
  - The pin select lists the pages and saves `display.dualPin`.
  - The side select is hidden while nothing is pinned.
  - Panel: with a hinge from source `DisplayMask`, the overview header contains `Hinge: DisplayMask`. Without a hinge and with `bridge` absent, no such line.
- [ ] **Step 2: Run to see them fail.** Run: `npx playwright test dual-screen.spec.js -g settings`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Settings fields with `data-bind="display.dualScreen"` and `display.dualPinSide`. The pin select is filled like `homePageSel` (line 1864), with an `onchange` setting `cfg.display.dualPin = this.value || null`.
  - The locale file has every key for every language, and is loaded in both `index.html` and `settings.html`.
  - The overview line is built with `textContent`, shown only when a hinge has ever been reported in this session.
- [ ] **Step 4: Run the tests and the i18n set.** Run: `npx playwright test dual-screen.spec.js i18n-coverage.spec.js i18n.spec.js panel-strings.spec.js settings-save.spec.js arabic-settings.spec.js && python ../check-release.py`. Expected: PASS.
- [ ] **Step 5: Commit.** Message `Duo: settings, translations and a hinge readout`.

---

## Phase 3 — pin mode

### Task 10: Pin one screen to a page

**Files:**
- Modify: `android/app/src/main/assets/www/main.js` (`buildLayout`, `homeIndex` 2448, `resolvePage`/`gotoPageRef`, `buildDots`, `openOverview`, `activeSet`, `pageShown`), `style.css` (`#pinPane`), `index.html` (`<div id="pinPane" hidden></div>` after `#pager`)
- Test: `tools/ui-tests/dual-screen.spec.js`

**Interfaces:**
- Consumes: `dual.pin`, `dual.panes`, `dual.main` (Task 5); `pageShown` (Task 6).
- Produces: `export let pinned` (the pinned page object or null). The `mounted` entries of the pinned page get `pi: -1`. `pages` excludes the pinned page while pinned.

- [ ] **Step 1: Write the failing tests.** Seed 5 pages; pin `P3`.
  - Book, side `end`: `#pinPane` sits at x 546–1060 and shows P3; the pager is 514 wide and turns one page at a time through P1, P2, P4, P5. `goPage` to the last page still leaves P3 in the right pane.
  - Laptop, side `end`: `#pinPane` is the bottom screen.
  - Side `start`: `#pinPane` is the left/top screen.
  - `gotoPageRef('P3')` doesn't move the pager.
  - The home page set to P3 makes the idle return go to P1.
  - Dots count 4.
  - `pageShown(P3 page)` is true.
  - On unspan, P3 is back in the pager and `#pinPane` is hidden.
  - **Review Focus 5:** pin a page id that isn't among the enabled pages. The result is the normal two-page view and `#pinPane` hidden.
- [ ] **Step 2: Run to see them fail.** Run: `npx playwright test dual-screen.spec.js -g pin`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - In `buildLayout`, when `dual?.pin` names an enabled page: remove it from `pages` and mount it once into `#pinPane`, laid out for the pane size. Position `#pinPane` via the pinned pane's box. Set the pager box to the other pane with `body.dual-pin` (single-pane pager, pitch = pane).
  - `pageShown` and `activeSet` always include the pinned page.
  - `resolvePage` returns a sentinel for the pinned id, which `gotoPageRef` treats as "already showing".
  - `homeIndex` falls back to 0 when home is pinned.
  - Add `dual.pin` to `layoutKey`.
- [ ] **Step 4: Run the tests and the regression set.** Run: `npx playwright test dual-screen.spec.js navigation.spec.js rotation.spec.js page-dots.spec.js`. Expected: PASS.
- [ ] **Step 5: Commit.** Message `Duo: pin one screen to a page`.

---

### Task 11: Phase verification (run at the end of each phase)

- [ ] **Step 1: Run the full CI set** from Global Constraints. Expected: all pass. Record the output in the PR description.
- [ ] **Step 2: Do the device checklist on the owner's Surface Duo** (the owner runs it; the APK comes from `./gradlew assembleDebug`):
  - The overview shows `Hinge: WindowManager` or `Hinge: DisplayMask` while spanned, and none on one screen.
  - Setups 1–5 from the spec's Goals table each look right.
  - Drag the app between screens, then span and unspan: no restart, same page.
  - With another app focused on the other screen for 3 minutes, the clock and stats keep updating.
  - With Two-screen layout off, the panel is landscape-locked like today.
- [ ] **Step 3: Commit any fixes** with a message naming the failing check.
