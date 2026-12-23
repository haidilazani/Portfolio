/* Glass helpers: displacement map made once per vessel silhouette, SVG filter factory. */
(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var XLINK = 'http://www.w3.org/1999/xlink';

  function svgEl(name, attrs) {
    var e = document.createElementNS(SVGNS, name);
    for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { e.setAttribute(k, attrs[k]); } }
    return e;
  }

  /* Separable running box blur, zero outside the image. */
  function boxBlur(src, w, h, r) {
    var tmp = new Float32Array(w * h);
    var out = new Float32Array(w * h);
    var d = 2 * r + 1;
    var x, y, acc, a, b;
    for (y = 0; y < h; y++) {
      acc = 0;
      for (x = -r; x <= r; x++) { if (x >= 0 && x < w) { acc += src[y * w + x]; } }
      for (x = 0; x < w; x++) {
        tmp[y * w + x] = acc / d;
        a = x + r + 1; b = x - r;
        if (a < w) { acc += src[y * w + a]; }
        if (b >= 0) { acc -= src[y * w + b]; }
      }
    }
    for (x = 0; x < w; x++) {
      acc = 0;
      for (y = -r; y <= r; y++) { if (y >= 0 && y < h) { acc += tmp[y * w + x]; } }
      for (y = 0; y < h; y++) {
        out[y * w + x] = acc / d;
        a = y + r + 1; b = y - r;
        if (a < h) { acc += tmp[a * w + x]; }
        if (b >= 0) { acc -= tmp[b * w + x]; }
      }
    }
    return out;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  /*
   * Rasterise the silhouette, blur it into a dome, and use the dome's gradient as
   * the refraction vector (pointing inward, so the belly magnifies). A small shear
   * and a soft pinch down the middle make the letters lean and split.
   * R channel = x displacement, G channel = y displacement, neutral at 128.
   */
  function buildMap(d, evenodd, mw, mh) {
    var canvas, ctx, path, data, m, b, i, p, x, y;
    try {
      canvas = document.createElement('canvas');
      canvas.width = mw; canvas.height = mh;
      ctx = canvas.getContext('2d');
      if (!ctx || typeof Path2D === 'undefined') { return null; }
      path = new Path2D(d);
      ctx.scale(mw / 400, mh / 560);
      ctx.fillStyle = '#fff';
      ctx.fill(path, evenodd ? 'evenodd' : 'nonzero');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      data = ctx.getImageData(0, 0, mw, mh).data;
      m = new Float32Array(mw * mh);
      for (i = 0; i < m.length; i++) { m[i] = data[i * 4 + 3] / 255; }
      b = m;
      for (p = 0; p < 4; p++) { b = boxBlur(b, mw, mh, 16); }

      var gx = new Float32Array(mw * mh);
      var gy = new Float32Array(mw * mh);
      var maxMag = 1e-6, hmax = 1e-6, mag, xl, xr, yu, yd;
      for (y = 0; y < mh; y++) {
        yu = y > 0 ? y - 1 : y; yd = y < mh - 1 ? y + 1 : y;
        for (x = 0; x < mw; x++) {
          xl = x > 0 ? x - 1 : x; xr = x < mw - 1 ? x + 1 : x;
          i = y * mw + x;
          gx[i] = (b[y * mw + xr] - b[y * mw + xl]) / 2;
          gy[i] = (b[yd * mw + x] - b[yu * mw + x]) / 2;
          mag = Math.sqrt(gx[i] * gx[i] + gy[i] * gy[i]);
          if (mag > maxMag) { maxMag = mag; }
          if (b[i] > hmax) { hmax = b[i]; }
        }
      }

      var img = ctx.createImageData(mw, mh);
      var o = img.data, nx, ny, hn, dx, dy;
      for (y = 0; y < mh; y++) {
        ny = (y + 0.5) / mh * 2 - 1;
        for (x = 0; x < mw; x++) {
          nx = (x + 0.5) / mw * 2 - 1;
          i = y * mw + x;
          hn = b[i] / hmax;
          dx = gx[i] / maxMag * 0.9 + 0.4 * ny * hn + 0.12 * Math.tanh(nx * 3) * hn * hn;
          dy = gy[i] / maxMag * 0.9;
          o[i * 4]     = Math.round(128 + 127 * clamp(dx, -1, 1));
          o[i * 4 + 1] = Math.round(128 + 127 * clamp(dy, -1, 1));
          o[i * 4 + 2] = 128;
          o[i * 4 + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      return canvas.toDataURL('image/png');
    } catch (e) {
      return null;
    }
  }

  var CHANNELS = [
    ['R', 0.94, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0'],
    ['G', 1.0,  '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0'],
    ['B', 1.06, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0']
  ];

  /* o: {id, url, w, h, scale, chroma}. One feImage plus one (or three) displacement passes. */
  function makeFilter(o) {
    var f = svgEl('filter', {
      id: o.id, x: 0, y: 0, width: o.w, height: o.h,
      filterUnits: 'userSpaceOnUse',
      'color-interpolation-filters': 'sRGB'
    });
    var img = svgEl('feImage', { x: 0, y: 0, width: o.w, height: o.h, preserveAspectRatio: 'none', result: 'map' });
    img.setAttribute('href', o.url);
    img.setAttributeNS(XLINK, 'xlink:href', o.url);
    f.appendChild(img);

    if (!o.chroma) {
      f.appendChild(svgEl('feDisplacementMap', {
        'in': 'SourceGraphic', in2: 'map', scale: o.scale,
        xChannelSelector: 'R', yChannelSelector: 'G'
      }));
    } else {
      var i, c;
      for (i = 0; i < CHANNELS.length; i++) {
        c = CHANNELS[i];
        f.appendChild(svgEl('feDisplacementMap', {
          'in': 'SourceGraphic', in2: 'map', scale: (o.scale * c[1]).toFixed(1),
          xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' + c[0]
        }));
        f.appendChild(svgEl('feColorMatrix', { 'in': 'd' + c[0], type: 'matrix', values: c[2], result: 'c' + c[0] }));
      }
      f.appendChild(svgEl('feBlend', { 'in': 'cR', in2: 'cG', mode: 'screen', result: 'cRG' }));
      f.appendChild(svgEl('feBlend', { 'in': 'cRG', in2: 'cB', mode: 'screen' }));
    }
    return f;
  }

  window.SoffiatoGlass = { svgEl: svgEl, buildMap: buildMap, makeFilter: makeFilter };
})();
