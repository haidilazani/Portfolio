// Pixel art for the DOM: a bitmap written as rows of letters becomes an inline SVG made of crisp
// rectangles (one path per colour, runs merged), so it scales by whole pixels and takes
// `currentColor` like any icon.

/** `rows`: array of equal-length strings; `.` and space are empty. `pal`: letter → css colour (or { fill, opacity }). */
export function pixelPaths(rows, pal) {
  const byColour = new Map();
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || ch === ' ' || !pal[ch]) {
        x++;
        continue;
      }
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) run++;
      const d = byColour.get(ch) || [];
      d.push(`M${x} ${y}h${run}v1h-${run}z`);
      byColour.set(ch, d);
      x += run;
    }
  });
  let out = '';
  for (const [ch, d] of byColour) {
    const p = pal[ch];
    const fill = typeof p === 'string' ? p : p.fill;
    const op = typeof p === 'string' || p.opacity == null ? '' : ` fill-opacity="${p.opacity}"`;
    out += `<path fill="${fill}"${op} d="${d.join('')}"/>`;
  }
  return out;
}

export function pixelSvg(rows, pal, { cls = '', label = '', extra = '' } = {}) {
  const w = Math.max(...rows.map((r) => r.length));
  return `<svg class="${cls}" viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} ${extra}>${pixelPaths(rows, pal)}</svg>`;
}

export const mirror = (rows) => rows.map((r) => r + [...r].reverse().join(''));

// ------------------------------------------------------------------ small things used in several places
const FLAME = [
  '..a..',
  '.aya.',
  '.aya.',
  'ayyya',
  'ayhya',
  'ayhya',
  '.aya.',
];
const FLAME_B = [
  '.....',
  '..a..',
  '.aya.',
  'ayyya',
  'ayhya',
  'ayhya',
  '.aya.',
];
const FLAME_PAL = { a: '#ff8a2a', y: '#ffd24a', h: '#fff6d0' };
/** A candle flame in two frames; CSS swaps them with steps(). */
export const flameSvg = () =>
  `<span class="flame" aria-hidden="true">${pixelSvg(FLAME, FLAME_PAL, { cls: 'f1' })}${pixelSvg(FLAME_B, FLAME_PAL, { cls: 'f2' })}</span>`;

/** The hourglass for the focus timer: `sand` 0..1 is how much is still in the top. */
export function hourglassSvg(sand = 1, n = 5) {
  const W = 2 * n + 1;
  const bar = 'o'.repeat(W);
  const rows = [bar];
  const widths = Array.from({ length: n }, (_, i) => W - 2 - i * 2);
  const topN = Math.round(sand * n);
  const botN = Math.round((1 - sand) * n);
  const row = (w, fill) => {
    const pad = '.'.repeat((W - (w + 2)) / 2);
    return `${pad}o${(fill ? 's' : '.').repeat(w)}o${pad}`;
  };
  widths.forEach((w, i) => rows.push(row(w, i >= n - topN)));
  [...widths].reverse().forEach((w, j) => rows.push(row(w, j >= n - botN)));
  rows.push(bar);
  return pixelSvg(rows, { o: 'currentColor', s: '#ffc46b' }, { cls: 'hourglass' });
}
