/* ascii.js — turns a vector scene into a grid of coloured glyphs */
(function (G) {
  'use strict';
  const MONO = 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
  const GLYPHS = {
    classic: '.,:;-=+*#%&@',
    letters: 'ilrtfjcvxzsunoeaYXCUJLZOQ0mwpdbkqhgGDKMNWBR8@',
    code:    ".,;:'`-~=+^*/\\|()[]{}<>!?$&%#@",
    binary:  '01',
    words:   '',
  };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);

  class AsciiView {
    constructor(o) {
      this.canvas = o.canvas;
      this.ctx = this.canvas.getContext('2d');
      this.DW = o.designW; this.DH = o.designH;
      this.K = o.K || 3;
      this.scene = document.createElement('canvas');
      this.sctx = this.scene.getContext('2d');
      this.buf = o.buf || document.createElement('canvas');
      this.bctx = this.buf.getContext('2d', { willReadFrequently: true });
      this.glyph = o.glyph || 'letters';
      this.shimmer = o.shimmer == null ? 0.3 : o.shimmer;
      this.text = 'bloom';
      this.cache = new Array(32768);
      this.chars = [];
      this.cols = 0; this.rows = 0;
    }

    resize(cssW, cssH, cols, dpr) {
      const probe = AsciiView._probe || (AsciiView._probe = document.createElement('canvas').getContext('2d'));
      probe.font = `600 100px ${MONO}`;
      const ratio = probe.measureText('M').width / 100 || 0.6;
      const cw = cssW / cols, fs = cw / ratio;
      const rows = Math.max(6, Math.round(cssH / (fs * 0.98)));
      this.cssW = cssW; this.cssH = cssH; this.cols = cols; this.rows = rows; this.dpr = dpr;
      this.cw = cw; this.ch = cssH / rows; this.fs = fs;
      this.canvas.width = Math.round(cssW * dpr); this.canvas.height = Math.round(cssH * dpr);
      this.canvas.style.width = cssW + 'px'; this.canvas.style.height = cssH + 'px';
      this.scene.width = cols * this.K; this.scene.height = rows * this.K;
      this.buf.width = cols; this.buf.height = rows;
      this.chars = new Array(cols * rows).fill(' ');
    }

    colorStyle(r, g, b) {
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      return this.cache[key] || (this.cache[key] = `rgb(${(r >> 3 << 3) | 4},${(g >> 3 << 3) | 4},${(b >> 3 << 3) | 4})`);
    }

    render(draw, now, particles) {
      const { cols, rows, sctx: sc, bctx: bc, ctx, ch, cw } = this;
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.clearRect(0, 0, this.scene.width, this.scene.height);
      sc.setTransform(this.scene.width / this.DW, 0, 0, this.scene.height / this.DH, 0, 0);
      draw(sc);
      bc.setTransform(1, 0, 0, 1, 0, 0);
      bc.clearRect(0, 0, cols, rows);
      bc.imageSmoothingEnabled = true; bc.imageSmoothingQuality = 'high';
      bc.drawImage(this.scene, 0, 0, cols, rows);
      const d = bc.getImageData(0, 0, cols, rows).data;

      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.cssW, this.cssH);
      ctx.font = `600 ${this.fs}px ${MONO}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

      const mode = this.glyph, ramp = GLYPHS[mode], words = mode === 'words';
      const text = this.text.replace(/\s+/g, '') || 'bloom';
      const nR = Math.max(2, ramp.length), sh = this.shimmer, tick = Math.floor(now * 8);
      const yoff = this.fs * 0.04, chars = this.chars;
      let lastKey = -1;

      for (let r = 0; r < rows; r++) {
        const y = (r + 0.5) * ch + yoff;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c, i = idx * 4, a = d[i + 3];
          if (a < 22) { chars[idx] = ' '; continue; }
          const R = d[i], Gc = d[i + 1], B = d[i + 2];
          const lum = (R * 0.299 + Gc * 0.587 + B * 0.114) / 255, cov = a / 255;
          const dens = Math.pow(lum, 0.72) * (0.35 + 0.65 * cov);
          const hs = ((c * 73856093) ^ (r * 19349663)) >>> 0;
          const ht = ((hs ^ (tick * 83492791)) >>> 0) % 1000 / 1000;
          const dither = BAYER[(r & 3) * 4 + (c & 3)] * 0.9;
          let ch2, R2, G2, B2;
          if (words) {
            ch2 = text[idx % text.length];
            const m = (0.3 + 0.95 * dens) * (1 + (ht - 0.5) * sh * 0.5);
            R2 = Math.min(255, R * m); G2 = Math.min(255, Gc * m); B2 = Math.min(255, B * m);
          } else {
            let k = Math.round(dens * (nR - 1) + dither + (ht - 0.5) * sh * 2.2);
            if (k < 0) k = 0; else if (k >= nR) k = nR - 1;
            ch2 = ramp[k];
            const boost = 1.1 + 0.25 * (1 - dens);
            R2 = Math.min(255, R * boost + 8); G2 = Math.min(255, Gc * boost + 8); B2 = Math.min(255, B * boost + 8);
          }
          chars[idx] = ch2;
          const key = (((R2 | 0) >> 3) << 10) | (((G2 | 0) >> 3) << 5) | ((B2 | 0) >> 3);
          if (key !== lastKey) { ctx.fillStyle = this.colorStyle(R2 | 0, G2 | 0, B2 | 0); lastKey = key; }
          ctx.fillText(ch2, (c + 0.5) * cw, y);
        }
      }

      if (particles && particles.length) {
        for (const p of particles) {
          const c = Math.floor((p.x / this.DW) * cols), r = Math.floor((p.y / this.DH) * rows);
          if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
          ctx.clearRect(c * cw, r * ch, cw, ch);
          ctx.globalAlpha = p.a;
          ctx.fillStyle = p.col;
          ctx.fillText(p.ch, (c + 0.5) * cw, (r + 0.5) * ch + yoff);
          ctx.globalAlpha = 1;
        }
      }
    }

    toText() {
      const out = [];
      for (let r = 0; r < this.rows; r++) out.push(this.chars.slice(r * this.cols, (r + 1) * this.cols).join('').replace(/\s+$/, ''));
      while (out.length && !out[out.length - 1]) out.pop();
      while (out.length && !out[0]) out.shift();
      return out.join('\n');
    }
  }

  G.AsciiView = AsciiView;
  G.GLYPH_SETS = Object.keys(GLYPHS);
})(window);
