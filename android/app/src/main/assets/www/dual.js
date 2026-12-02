// Pane geometry for a panel spanned across a dual-screen device (Surface Duo). Pure: no DOM, so the layout can be
// unit-tested and reused wherever the viewport size and hinge are known.

/**
 * @typedef {{ x: number, y: number, w: number, h: number }} Box CSS pixels, relative to the viewport
 * @param {number} viewW viewport width, CSS pixels
 * @param {number} viewH viewport height, CSS pixels
 * @param {(Box & { orientation?: 'vertical'|'horizontal' })|null} hinge the fold as reported by the native app
 * @param {{ dualScreen?: string, dualPin?: string|null, dualPinSide?: string }} [display] the panel's cfg.display
 * @returns {{ axis: 'v'|'h', panes: [Box, Box], hinge: Box, pin: { side: 'start'|'end', pageId: string }|null,
 *   main: 0|1 }|null} null when the panel should stay a single screen. panes[0] is the left or top screen.
 */
export function dualLayout(viewW, viewH, hinge, display) {
  const d = display || {};
  if ((d.dualScreen == null ? 'pages' : d.dualScreen) !== 'pages') return null;
  if (!hinge) return null;
  const { x, y, w, h } = hinge;
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null;
  if (!(Number.isFinite(viewW) && Number.isFinite(viewH) && viewW > 0 && viewH > 0)) return null;
  const vertical = hinge.orientation !== 'horizontal';
  // A hinge that reaches past the viewport (stale report, split-screen with another app) leaves no second pane.
  // The native hinge is fractional (1800 px / 2.625 = 685.71) while innerHeight is an integer, so the cross axis
  // gets 1 px of slack; the split axis must still fit exactly.
  // It must also cross the whole viewport: a rotation while spanned delivers the new hinge and the new viewport size
  // separately, and in between the old hinge (or the new one in the old viewport) would cut a sliver of a pane.
  const TOL = 1;
  const fits = vertical
    ? x >= 0 && x + w <= viewW && y >= -TOL && y <= TOL && h >= viewH - TOL && y + h <= viewH + TOL
    : y >= 0 && y + h <= viewH && x >= -TOL && x <= TOL && w >= viewW - TOL && x + w <= viewW + TOL;
  if (!fits) return null;

  const panes = vertical
    ? [{ x: 0, y: 0, w: x, h: viewH }, { x: x + w, y: 0, w: viewW - (x + w), h: viewH }]
    : [{ x: 0, y: 0, w: viewW, h: y }, { x: 0, y: y + h, w: viewW, h: viewH - (y + h) }];
  if (panes.some((p) => p.w <= 0 || p.h <= 0)) return null;

  const pageId = typeof d.dualPin === 'string' ? d.dualPin.trim() : '';
  const side = d.dualPinSide === 'start' ? 'start' : 'end';
  const pin = pageId ? { side, pageId } : null;
  // The pinned pane is fixed; the other one is where the user navigates. Unpinned, the right (portrait-held, vertical
  // hinge) or top (laptop) screen takes the pages.
  const main = pin ? (side === 'end' ? 0 : 1) : (vertical ? 1 : 0);
  return { axis: vertical ? 'v' : 'h', panes, hinge: { x, y, w, h }, pin, main };
}

/** The size the grid should lay out in: the first pane (both are the same size), or the whole viewport. */
export const paneSize = (dual, viewW, viewH) => (dual ? { w: dual.panes[0].w, h: dual.panes[0].h } : { w: viewW, h: viewH });
