const { test, expect } = require('@playwright/test');

// The panel's ES modules are served at /panel/. Any page on the demo origin can import them, so the tests load a
// cheap static file first and run the module code inside it.
async function inPanel(page, fn, arg) {
  await page.goto('/panel/style.css');
  return page.evaluate(fn, arg);
}

const VHINGE = { x: 514, y: 0, w: 32, h: 686, orientation: 'vertical' };
const HHINGE = { x: 0, y: 514, w: 686, h: 32, orientation: 'horizontal' };

test.describe('dualLayout', () => {
  const run = (page, args) => inPanel(page, async (a) => {
    const { dualLayout } = await import('/panel/dual.js');
    return dualLayout(...a);
  }, args);

  test('a vertical hinge splits left and right, main on the right', async ({ page }) => {
    const d = await run(page, [1060, 686, VHINGE, {}]);
    expect(d.axis).toBe('v');
    expect(d.panes[0]).toEqual({ x: 0, y: 0, w: 514, h: 686 });
    expect(d.panes[1]).toEqual({ x: 546, y: 0, w: 514, h: 686 });
    expect(d.hinge).toEqual({ x: 514, y: 0, w: 32, h: 686 });
    expect(d.main).toBe(1);
    expect(d.pin).toBeNull();
  });

  test('a horizontal hinge splits top and bottom, main on top', async ({ page }) => {
    const d = await run(page, [686, 1060, HHINGE, {}]);
    expect(d.axis).toBe('h');
    expect(d.panes[0]).toEqual({ x: 0, y: 0, w: 686, h: 514 });
    expect(d.panes[1]).toEqual({ x: 0, y: 546, w: 686, h: 514 });
    expect(d.main).toBe(0);
  });

  test('returns null without a usable hinge or when switched off', async ({ page }) => {
    expect(await run(page, [1060, 686, null, {}])).toBeNull();
    expect(await run(page, [1060, 686, VHINGE, { dualScreen: 'off' }])).toBeNull();
    expect(await run(page, [1060, 686, { ...VHINGE, x: 2000 }, {}])).toBeNull();
    expect(await run(page, [1060, 686, { ...VHINGE, w: 0 }, {}])).toBeNull();
    expect(await run(page, [1060, 686, { ...VHINGE, h: 0 }, {}])).toBeNull();
  });

  test('tolerates the native hinge being a fraction taller than the integer viewport', async ({ page }) => {
    const d = await run(page, [1060, 685, { x: 514.29, y: 0, w: 32, h: 685.71, orientation: 'vertical' }, {}]);
    expect(d.axis).toBe('v');
    expect(d.panes[1].x).toBeCloseTo(546.29, 2);
  });

  test('returns null for a non-finite or empty viewport', async ({ page }) => {
    expect(await run(page, [NaN, 686, VHINGE, {}])).toBeNull();
    expect(await run(page, [1060, undefined, VHINGE, {}])).toBeNull();
    expect(await run(page, [0, 686, VHINGE, {}])).toBeNull();
  });

  test('a pin keeps the other pane as main', async ({ page }) => {
    const end = await run(page, [1060, 686, VHINGE, { dualPin: 'deck' }]);
    expect(end.pin).toEqual({ side: 'end', pageId: 'deck' });
    expect(end.main).toBe(0);
    const start = await run(page, [1060, 686, VHINGE, { dualPin: 'deck', dualPinSide: 'start' }]);
    expect(start.pin).toEqual({ side: 'start', pageId: 'deck' });
    expect(start.main).toBe(1);
  });

  test('a blank pin counts as none', async ({ page }) => {
    const d = await run(page, [1060, 686, VHINGE, { dualPin: '  ' }]);
    expect(d.pin).toBeNull();
    expect(d.main).toBe(1);
  });

  test('paneSize is the first pane, or the viewport without a dual layout', async ({ page }) => {
    const r = await inPanel(page, async () => {
      const { dualLayout, paneSize } = await import('/panel/dual.js');
      const d = dualLayout(1060, 686, { x: 514, y: 0, w: 32, h: 686, orientation: 'vertical' }, {});
      return [paneSize(d, 1060, 686), paneSize(null, 1060, 686)];
    });
    expect(r[0]).toEqual({ w: 514, h: 686 });
    expect(r[1]).toEqual({ w: 1060, h: 686 });
  });
});

// ---------------------------------------------------------------- the panel while spanned
const BOOK = { width: 1060, height: 686 };
const LAPTOP = { width: 686, height: 1060 };
const notePage = (n) => ({ id: `p${n}`, title: `P${n}`, enabled: true,
  widgets: [{ id: `n${n}`, type: 'note', x: 0, y: 0, w: 6, h: 3, options: { text: `P${n}` } }] });
const FIVE = [1, 2, 3, 4, 5].map(notePage);

async function seedPanel(page, { pages = FIVE, display = {}, size = BOOK } = {}) {
  await page.setViewportSize(size);
  await page.goto('/panel/style.css');
  await page.evaluate(([pages, display]) => {
    localStorage.clear();
    localStorage.setItem('pb-demo-config', JSON.stringify({ night: { enabled: false }, shortcuts: [],
      display: { idleReturnSec: 0, ...display }, pages }));
  }, [pages, display]);
}
async function openPanel(page, opts = {}) {
  await seedPanel(page, opts);
  await page.goto('/panel/');
  await expect(page.locator('.page[data-id="p1"]')).toBeAttached();
}
const hingeTo = (page, h) => page.evaluate((h) => window.onAndroidHinge(h), h);
const visible = (page) => page.evaluate(async () => (await import('/panel/main.js')).visiblePages());
const shownId = (page) => page.evaluate(async () => { const m = await import('/panel/main.js'); return m.pages[m.curPage]?.id; });
const go = (page, i) => page.evaluate(async (i) => (await import('/panel/main.js')).goPage(i, true), i);
// the widget boxes of the pages on screen, in viewport pixels
const visibleBoxes = (page) => page.evaluate(async () => {
  const m = await import('/panel/main.js');
  return m.visiblePages().flatMap((i) => [...document.querySelectorAll(`.page[data-id="${m.pages[i].id}"] .w`)].map((el) => {
    const r = el.getBoundingClientRect();
    return { id: m.pages[i].id, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  }));
});
const tracks = (page, id) => page.locator(`.page[data-id="${id}"] .grid`).evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length);
// a real touch swipe, as the compositor scrolls it (scroll snapping included); dx < 0 drags the finger to the left
async function swipe(page, dx, x, y) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.synthesizeScrollGesture', { x, y, xDistance: dx, yDistance: 0, gestureSourceType: 'touch', speed: 1200, preventFling: true });
  await cdp.detach();
}

test.describe('two pages while spanned', () => {
  test('book: two pages side by side, none crossing the hinge; a turn and a swipe move by one', async ({ page }) => {
    await openPanel(page);
    await hingeTo(page, VHINGE);
    await expect(page.locator('body')).toHaveClass(/\bdual-v\b/);
    expect(await visible(page)).toEqual([0, 1]);
    const boxes = await visibleBoxes(page);
    expect(boxes.map((b) => b.id)).toEqual(['p1', 'p2']);
    for (const b of boxes) {
      const inPane = (b.left >= 0 && b.right <= 514) || (b.left >= 546 && b.right <= 1060);
      expect(inPane, `${b.id} at ${b.left}–${b.right}`).toBe(true);
    }
    expect(boxes[0].right).toBeLessThanOrEqual(514);
    expect(boxes[1].left).toBeGreaterThanOrEqual(546);

    // goPage brings a page into view, so the right-hand one is already there; a turn moves one page
    await go(page, 1);
    expect(await visible(page)).toEqual([0, 1]);
    await page.evaluate(async () => (await import('/panel/main.js')).turnPage(1));
    expect(await visible(page)).toEqual([1, 2]);
    await go(page, 4);
    expect(await visible(page)).toEqual([3, 4]);

    await go(page, 0);
    await swipe(page, -514, 800, 600);
    await expect.poll(() => visible(page)).toEqual([1, 2]);
    await page.waitForTimeout(400);
    expect(await visible(page)).toEqual([1, 2]);
  });

  test('laptop: two pages stacked, a spread per column; none crossing the hinge', async ({ page }) => {
    await openPanel(page, { size: LAPTOP });
    await hingeTo(page, HHINGE);
    await expect(page.locator('body')).toHaveClass(/\bdual-h\b/);
    expect(await visible(page)).toEqual([0, 1]);
    const boxes = await visibleBoxes(page);
    expect(boxes.map((b) => b.id)).toEqual(['p1', 'p2']);
    for (const b of boxes) {
      const inPane = (b.top >= 0 && b.bottom <= 514) || (b.top >= 546 && b.bottom <= 1060);
      expect(inPane && b.left >= 0 && b.right <= 686, `${b.id} at ${b.top}–${b.bottom}`).toBe(true);
    }
    await go(page, 2);
    expect(await visible(page)).toEqual([2, 3]);
    await go(page, 4);
    expect(await visible(page)).toEqual([4]);

    // a sideways swipe turns both screens
    await go(page, 0);
    await swipe(page, -600, 400, 300);
    await expect.poll(() => visible(page)).toEqual([2, 3]);
  });

  test('the volume keys turn one page in a book, a spread when stacked, and wrap once the last page shows', async ({ page }) => {
    await openPanel(page);
    await hingeTo(page, VHINGE);
    const key = async (k) => { await page.evaluate((k) => window.onAndroidKey(k), k); return visible(page); };
    expect(await key('next')).toEqual([1, 2]);
    await go(page, 4);
    expect(await key('next')).toEqual([0, 1]);
    expect(await key('prev')).toEqual([3, 4]);
    expect(await key('prev')).toEqual([2, 3]);

    await page.setViewportSize(LAPTOP);
    await hingeTo(page, HHINGE);
    await go(page, 0);
    expect(await key('next')).toEqual([2, 3]);
    expect(await key('next')).toEqual([4]);
    expect(await key('next')).toEqual([0, 1]);
    expect(await key('prev')).toEqual([4]);
  });

  test('each page is laid out for its pane: upright columns in a book pane, 12 in a laptop pane', async ({ page }) => {
    await openPanel(page);
    await hingeTo(page, VHINGE);
    expect(await tracks(page, 'p1')).toBe(6);
    expect(await tracks(page, 'p2')).toBe(6);

    await page.setViewportSize(LAPTOP);
    await hingeTo(page, HHINGE);
    await expect(page.locator('body')).toHaveClass(/\bdual-h\b/);
    expect(await tracks(page, 'p1')).toBe(12);
    expect(await tracks(page, 'p2')).toBe(12);
  });

  test('unspanning keeps the page that was showing', async ({ page }) => {
    await openPanel(page);
    await hingeTo(page, VHINGE);
    await go(page, 2);
    expect(await shownId(page)).toBe('p3');
    await hingeTo(page, null);
    await expect(page.locator('body')).not.toHaveClass(/\bdual\b/);
    expect(await shownId(page)).toBe('p3');
    expect(await visible(page)).toEqual([2]);
  });

  test('with the setting off, a hinge leaves the normal one-page panel', async ({ page }) => {
    await openPanel(page, { display: { dualScreen: 'off' } });
    await hingeTo(page, VHINGE);
    await expect(page.locator('body')).not.toHaveClass(/\bdual\b/);
    expect(await visible(page)).toEqual([0]);
    expect(await page.locator('.page[data-id="p1"]').evaluate((el) => el.getBoundingClientRect().width)).toBe(1060);
  });

  test('a hinge reported before the settings arrive: the first layout with pages is already two panes', async ({ page }) => {
    await seedPanel(page);
    await page.addInitScript((h) => {
      // the native app reports the hinge as soon as the panel defines its handler, before the first layout
      let fn;
      Object.defineProperty(window, 'onAndroidHinge', { configurable: true, get: () => fn, set: (f) => { fn = f; f(h); } });
      window.__firstLayouts = [];
      new MutationObserver(() => {
        const p = document.querySelector('#pager > .page');
        if (!p || window.__firstLayouts.some((l) => l.id === p.dataset.id)) return;
        window.__firstLayouts.push({ id: p.dataset.id, dual: document.body.classList.contains('dual-v'), width: p.getBoundingClientRect().width });
      }).observe(document, { subtree: true, childList: true });
    }, VHINGE);
    await page.goto('/panel/');
    await expect(page.locator('.page[data-id="p1"]')).toBeAttached();
    const first = await page.evaluate(() => window.__firstLayouts);
    expect(first.length).toBeGreaterThan(0);
    for (const l of first) expect(l, JSON.stringify(l)).toMatchObject({ dual: true, width: 514 });
    expect(await visible(page)).toEqual([0, 1]);
  });

  test('a smooth move cut short by unspanning settles on the page it was going to', async ({ page }) => {
    await openPanel(page);
    await hingeTo(page, VHINGE);
    await page.evaluate(async (none) => {
      const m = await import('/panel/main.js');
      m.goPage(3);
      window.onAndroidHinge(none);
    }, null);
    await expect.poll(() => shownId(page)).toBe('p4');
    await page.waitForTimeout(800);
    expect(await shownId(page)).toBe('p4');
    expect(await visible(page)).toEqual([3]);
  });

  for (const count of [1, 2]) {
    test(`book with ${count} page${count > 1 ? 's' : ''}: no errors, and a swipe changes nothing`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await openPanel(page, { pages: FIVE.slice(0, count) });
      await hingeTo(page, VHINGE);
      const before = await visible(page);
      expect(before).toEqual(count === 1 ? [0] : [0, 1]);
      await swipe(page, -514, 800, 600);
      await swipe(page, 514, 300, 600);
      // the wrap-around listens for touch events on the pager
      await page.locator('#pager').evaluate((node) => {
        const mk = (type, x) => {
          const e = new Event(type, { bubbles: true, cancelable: true });
          const t = { clientX: x, clientY: 600 };
          e.touches = type === 'touchstart' ? [t] : [];
          e.changedTouches = [t];
          return e;
        };
        node.dispatchEvent(mk('touchstart', 800));
        node.dispatchEvent(mk('touchend', 600));
        node.dispatchEvent(mk('touchstart', 300));
        node.dispatchEvent(mk('touchend', 500));
      });
      await page.waitForTimeout(500);
      expect(await visible(page)).toEqual(before);
      expect(errors).toEqual([]);
    });
  }

  test('in Arabic the first page is still in the left pane', async ({ page }) => {
    await openPanel(page, { display: { language: 'ar' } });
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await hingeTo(page, VHINGE);
    const p1 = await page.locator('.page[data-id="p1"] .w').evaluate((el) => { const r = el.getBoundingClientRect(); return [r.left, r.right]; });
    expect(p1[0]).toBeGreaterThanOrEqual(0);
    expect(p1[1]).toBeLessThanOrEqual(514);
    const p2 = await page.locator('.page[data-id="p2"] .w').evaluate((el) => el.getBoundingClientRect().left);
    expect(p2).toBeGreaterThanOrEqual(546);
  });
});

// "The current page" means either visible page: a rule, a dot, the overview, the idle return and the widgets that only
// work while on screen all count the page in the other pane too.
test.describe('the visible page while spanned', () => {
  const procsPage = { id: 'p2', title: 'P2', enabled: true,
    widgets: [{ id: 'pr', type: 'processes', x: 0, y: 0, w: 6, h: 3, options: {} }] };
  const buttonsPage = { id: 'p1', title: 'P1', enabled: true,
    widgets: [{ id: 'pb', type: 'pagebuttons', x: 0, y: 0, w: 6, h: 3, options: {} }] };
  const M = (page, fn, arg) => page.evaluate(async ([src, arg]) => {
    const m = await import('/panel/main.js');
    return new Function('m', 'arg', `return (${src})(m, arg);`)(m, arg);
  }, [fn.toString(), arg]);
  const onDots = (page) => page.locator('#dots .dot.on').evaluateAll((els) => els.map((e) => +e.dataset.i));

  test('pageOf counts a kind on the right-hand page only while that page shows', async ({ page }) => {
    await openPanel(page, { pages: [FIVE[0], procsPage, ...FIVE.slice(2)] });
    await hingeTo(page, VHINGE);
    expect(await visible(page)).toEqual([0, 1]);
    expect(await M(page, (m) => m.pageOf('procs'))).toBe(true);
    await go(page, 2);
    expect(await M(page, (m) => m.pageOf('procs'))).toBe(false);
  });

  test('both visible pages have their dot on, and stay active with their neighbours', async ({ page }) => {
    await openPanel(page);
    await hingeTo(page, VHINGE);
    expect(await onDots(page)).toEqual([0, 1]);
    await go(page, 3);
    expect(await visible(page)).toEqual([3, 4]);
    expect(await onDots(page)).toEqual([3, 4]);
    await go(page, 1);
    expect(await visible(page)).toEqual([1, 2]);
    const act = await M(page, (m) => [...m.activeSet()].sort((a, b) => a - b));
    for (const i of [0, 1, 2, 3]) expect(act).toContain(i);
  });

  test('a goto or a rule for the right-hand page moves nothing; a rule takes the page over', async ({ page }) => {
    await openPanel(page);
    await hingeTo(page, VHINGE);
    expect(await M(page, (m) => m.gotoPageRef(2))).toBe(1);
    await page.waitForTimeout(400);
    expect(await visible(page)).toEqual([0, 1]);

    // already on screen, so the rule takes the page over at once: no countdown card for a switch that moves nothing
    await M(page, (m) => m.requestPage({ page: 'p2', rule: 'r1', name: 'R1', hold: true, priority: 5 }));
    await expect.poll(() => M(page, (m) => m.ruleHold && m.ruleHold.page), { timeout: 1000 }).toBe(1);
    expect(await page.locator('#navCard').evaluate((el) => el.classList.contains('on'))).toBe(false);
    expect(await M(page, (m) => m.navQueue.length)).toBe(0);
    await page.waitForTimeout(400);
    expect(await visible(page)).toEqual([0, 1]);
  });

  test('the idle return stays put while the home page is in the right pane, and still comes home from elsewhere', async ({ page }) => {
    await openPanel(page, { display: { homePage: 'p2', idleReturnSec: 1, minDwellSec: 0 } });
    await hingeTo(page, VHINGE);
    await go(page, 0);
    expect(await visible(page)).toEqual([0, 1]);
    // the idle return would ask with a countdown card first
    await page.waitForTimeout(3000);
    expect(await page.locator('#navCard').evaluate((el) => el.classList.contains('on'))).toBe(false);
    expect(await M(page, (m) => m.navQueue.length)).toBe(0);
    expect(await visible(page)).toEqual([0, 1]);

    await go(page, 3);
    await expect.poll(() => visible(page), { timeout: 10000 }).toContain(1);
  });

  test('the overview marks both visible tiles, and a tap on the right-hand one moves nothing', async ({ page }) => {
    await openPanel(page);
    await hingeTo(page, VHINGE);
    await M(page, (m) => m.openOverview());
    const onTiles = () => page.locator('#ovGrid .ov-tile').evaluateAll((els) => els.flatMap((e, i) => (e.classList.contains('on') ? [i] : [])));
    expect(await onTiles()).toEqual([0, 1]);
    await page.locator('#ovGrid .ov-tile').nth(1).dispatchEvent('click');
    await page.waitForTimeout(300);
    expect(await visible(page)).toEqual([0, 1]);
  });

  test('a tap on the right-hand dot moves nothing: like the current page\'s dot it opens the overview', async ({ page }) => {
    await openPanel(page);
    await hingeTo(page, VHINGE);
    await page.locator('#dots .dot[data-i="1"]').dispatchEvent('click');
    await page.waitForTimeout(400);
    expect(await visible(page)).toEqual([0, 1]);
    await expect(page.locator('#overview')).toBeVisible();
  });

  test('widgets that only run on screen count the right-hand page', async ({ page }) => {
    await openPanel(page, { pages: [buttonsPage, ...FIVE.slice(1)] });
    await hingeTo(page, VHINGE);
    expect(await M(page, (m) => m.pageShown(m.pages[1]))).toBe(true);
    expect(await M(page, (m) => m.pageShown(m.pages[2]))).toBe(false);
    // the page buttons light every page on screen
    await expect.poll(() => page.locator('.pgb-b.on').evaluateAll((els) => els.map((e) => +e.dataset.i))).toEqual([0, 1]);
  });

  test('a turn moves one page in a book, but a goto for a visible page does not', async ({ page }) => {
    await openPanel(page);
    await hingeTo(page, VHINGE);
    await go(page, 1);
    expect(await visible(page)).toEqual([0, 1]);
    await M(page, (m) => m.turnPage(1));
    expect(await visible(page)).toEqual([1, 2]);
    await M(page, (m) => m.turnPage(-1));
    expect(await visible(page)).toEqual([0, 1]);
    // next and prev from the computer turn too, and stop at either end
    await M(page, (m) => m.stepPage('next'));
    expect(await visible(page)).toEqual([1, 2]);
    await go(page, 4);
    await M(page, (m) => m.stepPage('next'));
    expect(await visible(page)).toEqual([3, 4]);

    await page.setViewportSize(LAPTOP);
    await hingeTo(page, HHINGE);
    await go(page, 0);
    await M(page, (m) => m.stepPage('next'));
    expect(await visible(page)).toEqual([2, 3]);
    await M(page, (m) => m.stepPage('prev'));
    expect(await visible(page)).toEqual([0, 1]);
  });

  // a step an hour later each time, so the panel's own once-a-second rotation never fires during the test
  const rotate = (page) => M(page, (m) => { m.rotationTick(Date.now() + 3601e3); return m.visiblePages(); });
  const rotating = { rotationEnabled: true, rotationSec: 3600, minDwellSec: 0, touchGraceSec: 0 };

  test('automatic rotation turns one page in a book and wraps at the last spread', async ({ page }) => {
    await openPanel(page, { display: rotating });
    await hingeTo(page, VHINGE);
    await go(page, 0);
    expect(await rotate(page)).toEqual([1, 2]);
    expect(await rotate(page)).toEqual([2, 3]);
    expect(await rotate(page)).toEqual([3, 4]);
    expect(await rotate(page)).toEqual([0, 1]);
  });

  test('automatic rotation turns a spread when stacked and wraps at the last column', async ({ page }) => {
    await openPanel(page, { size: LAPTOP, display: rotating });
    await hingeTo(page, HHINGE);
    await go(page, 0);
    expect(await rotate(page)).toEqual([2, 3]);
    expect(await rotate(page)).toEqual([4]);
    expect(await rotate(page)).toEqual([0, 1]);
  });

  test('a rotation list keeps its order and skips a listed page that already shows', async ({ page }) => {
    await openPanel(page, { display: { ...rotating, rotationPages: ['p1', 'p3', 'p5'] } });
    await hingeTo(page, VHINGE);
    await go(page, 0);
    expect(await rotate(page)).toEqual([2, 3]);
    expect(await rotate(page)).toEqual([3, 4]);
    expect(await rotate(page)).toEqual([0, 1]);

    await M(page, (m) => { m.cfg.display.rotationPages = ['p1', 'p2', 'p4']; });
    // p2 is already on the right of p1
    expect(await rotate(page)).toEqual([3, 4]);
    expect(await rotate(page)).toEqual([0, 1]);
  });

  // a listed page can land on the right or bottom screen, beside an unlisted one: the list goes on from where rotation
  // went, not from the first page on screen, or it starts over and some listed page is never reached
  const listedShown = async (page, steps) => {
    const seen = new Set();
    const views = [];
    for (let k = 0; k < steps; k++) {
      const v = await rotate(page);
      views.push(v);
      for (const i of v) seen.add(`p${i + 1}`);
    }
    return { views, seen: [...seen].sort() };
  };

  test('a rotation list goes on in order when a listed page lands on the right-hand screen', async ({ page }) => {
    await openPanel(page, { display: { ...rotating, rotationPages: ['p2', 'p5', 'p1'] } });
    await hingeTo(page, VHINGE);
    await go(page, 2);
    expect(await visible(page)).toEqual([2, 3]);
    const { views, seen } = await listedShown(page, 5);
    // p2, then p5 (on the right of p4), then p1; p2 is already beside p1, so p5 follows again
    expect(views).toEqual([[1, 2], [3, 4], [0, 1], [3, 4], [0, 1]]);
    for (const id of ['p1', 'p2', 'p5']) expect(seen).toContain(id);
  });

  test('a rotation list goes on in order when a listed page lands on the bottom screen', async ({ page }) => {
    await openPanel(page, { size: LAPTOP, display: { ...rotating, rotationPages: ['p2', 'p4', 'p5'] } });
    await hingeTo(page, HHINGE);
    await go(page, 0);
    const { views, seen } = await listedShown(page, 4);
    // p2 already shows below p1, so p4 (below p3), then p5, then round to p2
    expect(views).toEqual([[2, 3], [4], [0, 1], [2, 3]]);
    for (const id of ['p2', 'p4', 'p5']) expect(seen).toContain(id);
  });
});

// ---------------------------------------------------------------- overlays and chrome while spanned
test.describe('overlays while spanned', () => {
  // The main pane: the right screen in a book, the top screen stacked (spec §7). Overlays sit inside it.
  const AXES = [
    { name: 'book', size: BOOK, hinge: VHINGE, main: { x: 546, y: 0, w: 514, h: 686 }, strip: { x: 514, y: 0, w: 32, h: 686 } },
    { name: 'laptop', size: LAPTOP, hinge: HHINGE, main: { x: 0, y: 0, w: 686, h: 514 }, strip: { x: 0, y: 514, w: 686, h: 32 } },
  ];
  const M = (page, fn, arg) => page.evaluate(async ([src, arg]) => {
    const m = await import('/panel/main.js');
    return new Function('m', 'arg', `return (${src})(m, arg);`)(m, arg);
  }, [fn.toString(), arg]);
  const box = (page, sel) => page.locator(sel).first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  });
  // tol: how far pixel shift may move the whole panel (0 with it off, the default)
  const expectInMain = (b, main, what, tol = 0) => {
    const ok = b.left >= main.x - tol && b.right <= main.x + main.w + tol && b.top >= main.y - tol && b.bottom <= main.y + main.h + tol;
    expect(ok, `${what} at x ${b.left}–${b.right}, y ${b.top}–${b.bottom}`).toBe(true);
  };
  const crosses = (b, s) => b.left < s.x + s.w && b.right > s.x && b.top < s.y + s.h && b.bottom > s.y;
  // overlays slide in with a transition: settle them so the boxes are their resting place
  const noMotion = (page) => page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
  const spanned = async (page, a, opts = {}) => {
    await openPanel(page, { size: a.size, ...opts });
    await hingeTo(page, a.hinge);
    await expect(page.locator('body')).toHaveClass(new RegExp(`\\bdual-${a.hinge.orientation === 'vertical' ? 'v' : 'h'}\\b`));
    await noMotion(page);
  };

  for (const a of AXES) {
    test(`overlay: ${a.name} sets the main pane's box, and unspanning removes it`, async ({ page }) => {
      await spanned(page, a);
      const vars = () => page.evaluate(() => ['x', 'y', 'w', 'h'].map((k) => document.documentElement.style.getPropertyValue(`--pb-main-${k}`)));
      expect(await vars()).toEqual([a.main.x, a.main.y, a.main.w, a.main.h].map((v) => `${v}px`));
      await hingeTo(page, null);
      await expect(page.locator('body')).not.toHaveClass(/\bdual\b/);
      expect(await vars()).toEqual(['', '', '', '']);
    });

    test(`overlay: ${a.name} keeps the approval card, a toast and the dots in the main pane`, async ({ page }) => {
      await spanned(page, a);
      expectInMain(await box(page, '#dots'), a.main, '#dots');
      await M(page, (m) => m.toast('x'));
      await expect(page.locator('#toast')).toHaveClass(/\bon\b/);
      expectInMain(await box(page, '#toast'), a.main, 'toast');
      await page.evaluate(() => window.PhoneBoxDemo.ask({ kind: 'question', tool: 'Claude has a question', detail: 'A?', project: 'shop' }));
      await expect(page.locator('#approval')).toBeVisible();
      expectInMain(await box(page, '#approval .ap-card'), a.main, 'approval card');
      // the dimmer behind the card still covers both screens: the prompt is modal
      expect(await box(page, '#approval')).toEqual({ left: 0, top: 0, right: a.size.width, bottom: a.size.height });
    });

    for (const hour12 of [false, true]) test(`overlay: ${a.name} centres the ${hour12 ? '12' : '24'}-hour night clock in the main pane, over a night screen that covers the window`, async ({ page }) => {
      await spanned(page, a, { display: { hour12 } });
      await M(page, (m) => m.setAod(true));
      await expect(page.locator('body')).toHaveClass(/(^|\s)night($|\s)/);
      expect(await box(page, '#night')).toEqual({ left: 0, top: 0, right: a.size.width, bottom: a.size.height });
      // the clock is written once a second: wait for the format asked for ("12:04 pm" is the wide one)
      await expect(page.locator('#nClock')).toHaveText(hour12 ? /^\d+:\d\d \S+$/ : /^\d\d:\d\d$/);
      for (const sel of ['#nClock', '#nDate']) expectInMain(await box(page, sel), a.main, sel);
      const c = await box(page, '#nClock');
      expect(Math.abs((c.left + c.right) / 2 - (a.main.x + a.main.w / 2))).toBeLessThanOrEqual(1);
    });

    test(`overlay: ${a.name} keeps the drifting night clock in the main pane with pixel shift on`, async ({ page }) => {
      // the wider 12-hour clock, so the drift has the least room
      await spanned(page, a, { display: { pixelShift: true, hour12: true } });
      await M(page, (m) => m.setAod(true));
      await expect(page.locator('body')).toHaveClass(/\bshifted\b/);
      await expect(page.locator('#nClock')).toHaveText(/^\d+:\d\d \S+$/);
      // the furthest the night clock drifts (NIGHT_SHIFT in main.js), in each corner
      for (const [x, y] of [[4, 4], [-4, -4], [4, -4], [-4, 4]]) {
        await page.evaluate(([x, y]) => {
          document.documentElement.style.setProperty('--night-x', `${x}vmin`);
          document.documentElement.style.setProperty('--night-y', `${y}vmin`);
        }, [x, y]);
        for (const sel of ['#nClock', '#nDate']) expectInMain(await box(page, sel), a.main, `${sel} drifted ${x},${y}`, 2);
      }
    });

    for (const count of [5, 3, 1]) {
      test(`overlay: ${a.name} overview with ${count} page${count > 1 ? 's' : ''}: no tile crosses the hinge`, async ({ page }) => {
        await spanned(page, a, { pages: FIVE.slice(0, count) });
        await M(page, (m) => m.openOverview());
        await expect(page.locator('#overview')).toBeVisible();
        const tiles = await page.locator('#ovGrid .ov-tile').evaluateAll((els) => els.map((el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        }));
        expect(tiles.length).toBe(count);
        tiles.forEach((t, i) => {
          expect(crosses(t, a.strip), `tile ${i} at x ${t.left}–${t.right}, y ${t.top}–${t.bottom}`).toBe(false);
          expect(t.left >= 0 && t.top >= 0 && t.right <= a.size.width && t.bottom <= a.size.height, `tile ${i} on screen`).toBe(true);
        });
        // the heading and its buttons sit on the main screen, clear of the tiles
        const head = await box(page, '.ov-head');
        expectInMain(head, a.main, '.ov-head');
        tiles.forEach((t, i) => expect(crosses(t, { x: head.left, y: head.top, w: head.right - head.left, h: head.bottom - head.top }), `tile ${i} under the heading`).toBe(false));
      });
    }

    test(`overlay: ${a.name} with the dots hidden keeps them hidden, and every widget stays in its pane`, async ({ page }) => {
      await spanned(page, a, { display: { pageBar: 'hidden' } });
      // hidden has no strip to map onto two panes: the user's choice stands while spanned
      await expect(page.locator('body')).toHaveClass(/\bdots-hidden\b/);
      await expect(page.locator('#dots')).toBeHidden();
      const panes = a.name === 'book'
        ? [{ x: 0, y: 0, w: 514, h: 686 }, { x: 546, y: 0, w: 514, h: 686 }]
        : [{ x: 0, y: 0, w: 686, h: 514 }, { x: 0, y: 546, w: 686, h: 514 }];
      const boxes = await visibleBoxes(page);
      expect(boxes.length).toBe(2);
      for (const b of boxes) {
        const inPane = panes.some((p) => b.left >= p.x && b.right <= p.x + p.w && b.top >= p.y && b.bottom <= p.y + p.h);
        expect(inPane, `${b.id} at x ${b.left}–${b.right}, y ${b.top}–${b.bottom}`).toBe(true);
      }
    });

    for (const display of [{ pageBar: 'bar' }, { pageBar: 'bar', pageBarSide: 'left' }, { pageBar: 'auto' }]) {
      test(`overlay: ${a.name} with ${JSON.stringify(display)} shows dots, and every widget stays in its pane`, async ({ page }) => {
        await spanned(page, a, { display });
        await expect(page.locator('body')).not.toHaveClass(/\bpagebar-docked\b/);
        await expect(page.locator('#dots')).not.toHaveClass(/\bpagebar\b/);
        // in auto, a touch on the dots would open the bar: spanned it stays dots
        await page.locator('#dots').dispatchEvent('pointerdown', { pointerId: 1, pointerType: 'touch', isPrimary: true });
        await expect(page.locator('#dots')).not.toHaveClass(/\bpagebar\b/);
        expectInMain(await box(page, '#dots'), a.main, '#dots');
        const panes = a.name === 'book'
          ? [{ x: 0, y: 0, w: 514, h: 686 }, { x: 546, y: 0, w: 514, h: 686 }]
          : [{ x: 0, y: 0, w: 686, h: 514 }, { x: 0, y: 546, w: 686, h: 514 }];
        const boxes = await visibleBoxes(page);
        expect(boxes.length).toBe(2);
        for (const b of boxes) {
          const inPane = panes.some((p) => b.left >= p.x && b.right <= p.x + p.w && b.top >= p.y && b.bottom <= p.y + p.h);
          expect(inPane, `${b.id} at x ${b.left}–${b.right}, y ${b.top}–${b.bottom}`).toBe(true);
        }
        // unspanned, the setting is the page bar again
        if (display.pageBar === 'bar') {
          await hingeTo(page, null);
          await expect(page.locator('body')).toHaveClass(/\bpagebar-docked\b/);
        }
      });
    }
  }
});

test.describe('settings and the hinge readout', () => {
  async function openSettings(page, display = {}) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/panel/style.css');
    await page.evaluate(([pages, display]) => {
      localStorage.clear();
      localStorage.setItem('pb-demo-config', JSON.stringify({ night: { enabled: false }, shortcuts: [],
        display: { idleReturnSec: 0, dualScreen: 'pages', dualPin: null, dualPinSide: 'end', ...display }, pages }));
    }, [FIVE, display]);
    await page.goto('/settings/#general');
    await expect(page.locator('select[data-bind="display.dualScreen"]')).toBeVisible();
  }
  const savedDisplay = (page) => page.evaluate(() => ({ s: cfg.display.dualScreen, p: cfg.display.dualPin, side: cfg.display.dualPinSide }));

  test('the layout select saves "off"', async ({ page }) => {
    await openSettings(page);
    await expect(page.locator('select[data-bind="display.dualScreen"] option:checked')).toHaveText('Two pages side by side');
    await page.locator('select[data-bind="display.dualScreen"]').selectOption('off');
    expect((await savedDisplay(page)).s).toBe('off');
    await expect(page.locator('select[data-bind="display.dualScreen"] option:checked')).toHaveText('One wide screen (off)');
  });

  test('the pin select lists the pages and saves the id; the side select shows only while pinned', async ({ page }) => {
    await openSettings(page);
    const pin = page.locator('#dualPinSel');
    const side = page.locator('select[data-bind="display.dualPinSide"]');
    await expect(pin.locator('option')).toHaveText(['Nothing pinned', ...FIVE.map((p) => `${p.title}`)].map((s) => new RegExp(s)));
    await expect(side).toBeHidden();
    await pin.selectOption('p3');
    expect((await savedDisplay(page)).p).toBe('p3');
    await expect(side).toBeVisible();
    await side.selectOption('start');
    expect((await savedDisplay(page)).side).toBe('start');
    await pin.selectOption('');
    expect((await savedDisplay(page)).p).toBeNull();
    await expect(side).toBeHidden();
  });

  test('a saved pin shows its page and the side select on load', async ({ page }) => {
    await openSettings(page, { dualPin: 'p2' });
    await expect(page.locator('#dualPinSel')).toHaveValue('p2');
    await expect(page.locator('select[data-bind="display.dualPinSide"]')).toBeVisible();
  });

  test('the overview header names the hinge source once one was reported', async ({ page }) => {
    await openPanel(page);
    await page.evaluate(() => window.openOverview());
    await expect(page.locator('#overview')).toBeVisible();
    await expect(page.locator('#ovHinge')).toBeHidden();
    await expect(page.locator('.ov-head')).not.toContainText('Hinge:');
    await page.evaluate(() => window.closeOverview?.());
    await hingeTo(page, { ...VHINGE, source: 'DisplayMask' });
    await page.evaluate(() => window.openOverview());
    await expect(page.locator('.ov-head')).toContainText('Hinge: DisplayMask');
  });
});
