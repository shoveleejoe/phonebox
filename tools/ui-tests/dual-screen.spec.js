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
