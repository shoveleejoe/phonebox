# Surface Duo mode — design

Status: draft for approval · 2026-12-02

## Intent

PhoneBox's phone panel should behave like a native Surface Duo app. Today a Duo gets treated as an ordinary phone. The
app is locked to landscape, and when it spans both screens the 84 px hinge cuts through the middle of a 12 × 6 page.
The owner wants to use a Duo (1st gen) as a desk panel in every posture the device supports, including next to another
app.

## Goals

The panel must work in all five of these setups, and switching between them must not restart the app or lose the page
it was on:

| # | Setup | Window the app gets (Duo 1, px) | What the panel shows |
|---|---|---|---|
| 1 | Hinge vertical, both screens (book) | 2784 × 1800, vertical hinge strip in the middle | Two pages side by side |
| 2 | Hinge vertical, one screen | 1350 × 1800 (upright) | One page, upright layout |
| 3 | Hinge horizontal, laptop (both screens) | 1800 × 2784, horizontal hinge strip in the middle | Two pages, one above the other |
| 4 | Hinge horizontal, one screen | 1800 × 1350 (sideways) | One page, landscape layout |
| 5 | App on one screen, another app on the other | Same as 2 or 4 | Same as 2 or 4, and the panel keeps updating |

- **Two pages when spanned (setups 1 and 3).** Each screen shows a whole page laid out for that screen's shape, so a
  page looks the same spanned or on one screen. Nothing is drawn under the hinge.
- **Pin option.** The owner can pin one screen to a chosen page (for example Control Deck on the flat bottom screen in
  laptop mode). The pinned screen never changes page; the other screen swipes through the remaining pages.
- **Follow the device.** On a Duo the app rotates with the device, so setups 2–4 are reachable.
- **Overlays stay on one screen.** Permission prompts, the page-switch countdown, toasts, the page sheet and the night
  clock never straddle the hinge.

## Non-goals

- One page stretched across both screens, or page layouts drawn specially for the Duo in the editor.
- Pen input, the Duo's peek/notification features, and the iOS companion.
- Behaviour on foldables with no physical hinge gap (Galaxy Fold, Pixel Fold). They are untouched by this change.
- Testing on a Duo 2. It uses the same hinge reporting and should work, but the target and the test device are the
  Duo 1. Claude's call.
- CHANGELOG and version numbers (left to the maintainer, per CONTRIBUTING.md).

## Anti-goals (it fails even if it "works")

- Any visible change on ordinary phones and tablets, or on a Duo with the new setting turned off.
- A widget or button under the hinge, where it can't be seen or tapped.
- The panel freezing or going stale when the other screen's app has focus.
- Widgets running twice (double polling, two copies of a stateful widget drifting apart).

## Constraints from the project

- minSdk 21, and lint fails on unguarded newer calls (`NewApi` is fatal). The panel's code must parse on Chromium 83
  (`syntax-level.spec.js`).
- A new setting goes in `Config.cs` with a default and normalization, in all three `config.default*.json`, and in the
  settings page (CONTRIBUTING.md). Interface text must be translated (`i18n-coverage.spec.js`).
- UI built with `textContent`, never `innerHTML` with data.
- Under ~800 changed lines outside tests per pull request; split if it grows (see "Delivery").
- `MainActivity` already declares `configChanges` for size, layout and orientation, so spanning/unspanning reaches the
  page as a resize, not a restart.

## Approaches considered

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| A | Native hinge detection (Jetpack WindowManager) passed to the web panel, which lays out two panes | Small native piece, reuses the pager, page layouts and settings; works in all five setups | **Picked** (Claude's call; the owner left the how to Claude) |
| B | Web-only, using CSS viewport-segment / screen-spanning features | No native code, but support in the Duo's WebView is not dependable; could silently do nothing | Rejected |
| C | Two WebViews, one per screen | Truly independent screens, but doubles memory and the agent connection and needs a large panel rewrite | Rejected |

What each screen shows was the owner's decision: **two pages side by side, with the option to pin one screen**. The
alternative, one page stretched across both screens, was rejected.

## Design

### 1. Native: detect the hinge and report it

- Add Jetpack WindowManager (`androidx.window:window` plus `window-java` for the callback adapter). Listen to
  `WindowInfoTracker.windowLayoutInfo(activity)` from `onStart` to `onStop`.
- Treat a `FoldingFeature` as a hinge only when `isSeparating` and `occlusionType == FULL`. On the Duo that's true
  whenever the window spans both screens, and false for flexible folds (see Non-goals).
- Convert its bounds to CSS pixels relative to the WebView (subtract the WebView's on-screen origin, divide by
  density) and push them to the panel as
  `window.onAndroidHinge({ x, y, w, h, orientation: 'vertical' | 'horizontal' })`, or `window.onAndroidHinge(null)`
  when the window doesn't span. Push on every layout change and once after the page loads (the panel may ask too,
  via a bridge getter, like the other native values). Keep the conversion in a pure function so it has a JVM unit
  test.
- **Duo fallback, built up front (the owner's decision):** a Duo on an older OS may have no WindowManager support.
  Declare Microsoft's DisplayMask library as optional
  (`<uses-library android:name="com.microsoft.device.display.displaymask" android:required="false"/>`) and call it by
  reflection, so the app builds without Microsoft's SDK and runs unchanged where the library is missing:
  `DisplayMask.fromResourcesRectApproximation(context).getBoundingRectsForRotation(rotation)` gives the hinge rect in
  display coordinates. It counts as a hinge in this window only when the rect lies inside the window's on-screen
  bounds, which is true only while spanned. Orientation comes from the rect's shape.
- Order: WindowManager first. Use the fallback only when WindowManager reports no feature at all and the library is
  present. Both paths produce the same display-coordinate rect, feeding the same conversion function and push. Any
  reflection failure is caught and means "no hinge".
- **Diagnostics:** on a dual-screen device only, the overview (the all-pages screen) header shows a small line with
  the hinge source (`WindowManager`, `DisplayMask` or `none`) and the rect. That way the owner can see on the Duo
  which path works, without a debugger. It stays on the phone: no new agent endpoint, so the agent's allow-list is
  unchanged.

### 2. Native: rotation

- A device counts as dual-screen when it has the `com.microsoft.device.display.displaymask` system feature (present
  on Duo and Duo 2 from first launch), or WindowManager has ever reported a qualifying hinge (remembered in
  SharedPreferences).
- With Two-screen mode on, `setOrientation` uses `SCREEN_ORIENTATION_FULL_USER` (follows the device and the system
  rotation lock) whatever the Orientation setting says. With it off, the Orientation setting applies exactly as today.
  The settings page says so next to Orientation.
- So the app doesn't come up locked and then rotate, native code remembers the last Two-screen value it was given
  (SharedPreferences) and, on a dual-screen device, applies the matching orientation in `onCreate` before the panel
  loads. Default before any config: on. Setting `requestedOrientation` doesn't recreate the activity
  (`configChanges` covers orientation), so the page isn't lost.

### 3. Native: stay live next to another app

- Add `<meta-data android:name="android.allow_multiple_resumed_activities" android:value="true"/>` (multi-resume on
  Android 10).
- Today `onPause` tells the panel to stop polling (`onAppPause(true)`) and stops the agent stream. When
  `isInMultiWindowMode` is true (Android 7+, version-guarded), do that in `onStop` instead, and the matching resume
  in `onStart`, because the panel is still visible. Microphone, torch and sensors keep stopping on `onPause` (privacy
  first, unchanged).

### 4. Panel: two panes

New module `www/dual.js` (pure geometry, unit-testable in Playwright):

- Input: viewport size, the hinge rect (or null), and the settings. Output: null (normal panel), or
  `{ axis: 'v' | 'h', panes: [start, end], hinge, pin }`. `start` is the left or top screen, `end` the right or
  bottom. Ignore a hinge whose rect doesn't sit inside the viewport.
- Applies only when the hinge is present and `display.dualScreen` is `"pages"`.
- `body` gets `dual dual-v` or `dual dual-h`, and CSS variables `--pb-pane-w`, `--pb-pane-h`, `--pb-hinge`.
- Each page is laid out for the **pane's** size, not the window's: `gridForViewport(paneW, paneH)`. A book pane is
  upright (about 514 × 686 CSS px), so it uses the page's upright layout or the automatic packing. A laptop pane is
  landscape (about 686 × 514), so it uses the 12 × 6 layout. `layoutKey` includes the pane geometry, mode and pin, so
  spanning, unspanning and moving screens rebuild the layout and keep the current page (existing `prevId` logic).
- Everything that reads `window.innerWidth/innerHeight` to pick a layout goes through one helper that returns the
  pane size while spanned: `buildLayout`, `isPortrait()`, the overview's `designGrid` call. The size the phone
  reports to the agent (`viewWidth/viewHeight`) is the pane size too, since that's the screen a page is laid out on.
  Claude's call.
- A page without its own upright layout gets today's automatic packing in a book pane, as on any upright phone.

### 5. Panel: the two-page pager (no pin)

One pager, one instance of every widget, in both axes:

- **Book (vertical hinge):** each `.page` is one pane wide, and the hinge width sits between pages (an inline-end
  margin). The page pitch is pane + hinge, so the left screen shows page N and the right screen N + 1, each page's
  margin falling under the hinge. A swipe turns **one** page. The last reachable position shows the last two pages.
- **Laptop (horizontal hinge):** the pager becomes a two-row grid (`grid-auto-flow: column`, rows of pane height,
  row gap of the hinge height). Each column is the full width and holds pages 2k (top) and 2k + 1 (bottom). A sideways
  swipe turns **both** (a spread). Claude's call: turning one page at a time with stacked screens would need each page
  mounted twice, which the anti-goals rule out.
- `pageWidth()` returns the pitch. Page ↔ scroll position goes through one helper per axis. `curPage` stays "the
  first visible page". A new `visiblePages()` (1 or 2 indices) replaces `pages[curPage]` wherever the question is
  "is this page on screen": rules, `isShowing`, `pageOf`, page-pause, rotation. `activeSet()` covers the visible
  pages and their neighbours. `goPage(i)` brings page i on screen (book: clamped so the last page can be on the
  right; laptop: column `floor(i / 2)`). A request for a page that's already visible doesn't move anything.
- With one page in total, or an odd page count in laptop mode (the last column), a pane is left empty (background
  only).
- "The current page" questions use either visible page: a rule's goto to a visible page holds or no-ops, a rule
  scoped to a page matches if that page is in either pane, and the idle return counts as home when the home page is
  in either pane. Pausing page switching pauses the whole panel, as today. Automatic page rotation advances one turn
  (one page in book mode, one spread in laptop mode). Claude's call.
- Dots mark every visible page as on. Edge wrap-around and the volume keys keep working through `goPage`.

### 6. Panel: pin mode

- Settings: `display.dualPin` (page id or null) and `display.dualPinSide` (`"start"` or `"end"`, default `"end"`).
- The pinned page is mounted once in a fixed `#pinPane` over its screen, and is always counted as visible and active.
  It's removed from the pager's page list, the dots and the overview's swipe order. The pager fills the other screen
  as a normal single-pane pager (one page at a time, pitch = pane).
- A rule, webhook or `/api/goto` naming the pinned page is a no-op. If the home page is the pinned one, the idle
  return and Back go to the pager's first page.
- A pin naming a disabled or missing page is ignored (falls back to two pages).
- On one screen (setups 2, 4, 5) the pin is ignored and every page is in the normal pager.

### 7. Panel: overlays and chrome while spanned

- **Main pane:** the pager's screen in pin mode; otherwise the right screen (book) or the top, upright screen
  (laptop). Claude's call: the upright screen is the one you read; the flat one is for touch.
- Centred cards (permission prompt, page-switch card and chip, toasts, page sheet, Wake button, offline notice) are
  positioned and sized within the main pane.
- Full-screen layers (night screen, overview, page-pause dimmer, idle dim) still cover the whole window, but put
  their content in the main pane (night clock) or leave a hinge gutter (overview grid).
- Page dots sit at the bottom of the main pane. A page bar setting other than dots shows as dots while spanned.
  Claude's call for a first version: the bar's side strip doesn't map cleanly onto two panes.
- Pixel shift (burn-in) keeps working, and moves within each pane.

### 8. Settings

- `DisplayConfig` in `Config.cs`: `DualScreen` (`"pages"` default, `"off"`), `DualPin` (normalized like `HomePage`),
  `DualPinSide` (`"start"` / `"end"`, default `"end"`). Add them to all three `config.default*.json` files. They go
  to the phone with the rest of `display` (no secrets). Claude's call: global display settings rather than
  per-phone, since only a hinged device reacts to them. A per-phone override can come later.
- Settings page, **Display** section: a "Two-screen devices (Surface Duo)" group with
  - Layout: "Two pages side by side" / "One wide screen (off)"
  - Pin a screen: "Nothing pinned" + the page list
  - Pinned screen: "Left or top" / "Right or bottom" (shown when a page is pinned)
  - Hint: it applies only while the panel spans both screens of a device with a hinge, and on such a device the
    panel follows the device's rotation.
- Strings in `i18n.js`, with translations for every language, following how recent features shipped theirs (for
  example a `locale-zz-duo.js` like `locale-zz-bambu.js`; the builder checks the convention).
- The editor's screen preview is unchanged: book panes use the upright layout and laptop panes the landscape one,
  both of which the editor already shows.

## Testing

- **Playwright** (`tools/ui-tests/dual-screen.spec.js`) with the demo config and a faked `onAndroidHinge`:
  - Book (viewport 1060 × 686, hinge x 514, w 32) shows two pages with no widget box crossing the hinge; a swipe and
    `goPage` move by one; the last two pages are reachable.
  - Laptop (686 × 1060, horizontal hinge) shows two stacked pages; a swipe turns two.
  - Pin mode, both sides and both axes: the pinned page never changes; the rules/goto no-op.
  - The permission prompt, the toast and the night clock sit inside the main pane.
  - Hinge removed (unspan): back to a normal one-page panel on the same page. Setting off: today's layout.
  - The pure geometry in `dual.js` gets unit-style tests.
- **Agent:** `ConfigTests.cs` for defaults and normalization of the three settings.
- **Kotlin:** a JVM test for the hinge-rect conversion.
- **CI set:** `dotnet test`, the Playwright suite, `python tools/check-release.py`,
  `./gradlew lintDebug assembleDebug`.
- **On the owner's Surface Duo:** all five setups, moving the app between screens, spanning and unspanning, with
  another app focused on the other screen for a few minutes (the panel must keep updating). This is also where the
  WindowManager-vs-DisplayMask question gets answered (section 1).

## Delivery

This is a project, likely over the 800-line guide. Proposed order, each working on its own:

1. Native hinge reporting, rotation and staying live (sections 1–3). No visible change until the panel uses it.
2. Settings plus panel two-page mode without pin (sections 4, 5, 7, 8 minus pin).
3. Pin mode (section 6).

## Left to the builder

- The androidx.window version (the newest stable that supports minSdk 21 with the project's Kotlin/AGP).
- CSS details for the pager variants and overlay placement.
- Where the translation strings live, following the repo's convention.
- Adjusting edge-wrap and swipe gestures to the new pitch.
