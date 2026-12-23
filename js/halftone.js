// Halftone press: prints up to four grayscale "plates" (canvases, white = full ink) onto paper,
// each through its own rotated dot screen and ink colour, multiplied like risograph layers.
// One WebGL quad, so dots are cheap to animate: breathing, a pointer loupe, a print-in sweep,
// per-plate parallax and misregistration, and a wind that moves the picture under a still dot screen.

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const FRAG = `
precision highp float;
uniform vec2 res;           // drawing-buffer size, px
uniform float dpr, time;
uniform vec3 paper;
uniform vec2 pointer;        // px, top-left origin
uniform float lens;          // 0..1 pointer influence
uniform vec4 fade;           // x0, x1, y0, y1 in 0..1: dots dissolve outside this window
uniform float fadeSoft;
uniform float grain;
uniform float grit;          // 0 = clean dots, 1 = rough and speckled like a worn press
uniform float inset;         // plate margin (0..0.2) so parallax never shows an edge
uniform sampler2D p0, p1, p2, p3;
uniform vec3 ink0, ink1, ink2, ink3;
uniform vec4 angle, cell, reveal, alpha;  // per plate
uniform vec4 offX, offY;                  // per plate, px (CSS)
uniform float breathe;
uniform float sway;          // px (CSS) the picture drifts in the wind; 0 = still
uniform float ripple;        // 0..1 how much dots swell on the crest of each fold

float hash(vec2 p){return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);}

float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}

float window1(vec2 uv){
  float s = fadeSoft;
  float h = smoothstep(fade.x - s, fade.x + s, uv.x) * (1. - smoothstep(fade.y - s, fade.y + s, uv.x));
  float v = smoothstep(fade.z - s, fade.z + s, uv.y) * (1. - smoothstep(fade.w - s, fade.w + s, uv.y));
  return h * v;
}

// cloth in a breeze: xy = displacement (-1..1-ish), z = the light catching the fold. p is in CSS px.
vec3 wind(vec2 p){
  float a = dot(p, vec2(.0062, .0044)) - time * 1.3;       // long folds, rolling down and right
  float b = dot(p, vec2(-.0040, .0095)) - time * .85 + 1.7;
  float c = dot(p, vec2(.019, -.012)) - time * 2.1;        // a small flutter in the leaves
  vec2 d = vec2(sin(a) + .5 * sin(b) + .18 * sin(c), .7 * cos(a) - .6 * sin(b) + .18 * cos(c));
  return vec3(d, cos(a) * .75 + sin(b) * .25);
}

float dotInk(sampler2D tex, vec2 px, float ang, float cellCss, float rev, vec2 off, float seed){
  float c = cellCss * dpr;
  vec2 p = px - off * dpr;
  float ca = cos(ang), sa = sin(ang);
  vec2 q = mat2(ca, -sa, sa, ca) * p;
  vec2 id = floor(q / c);
  vec2 local = q - (id + .5) * c;
  vec2 centre = mat2(ca, sa, -sa, ca) * ((id + .5) * c) + off * dpr;  // back to screen
  vec2 uv = centre / res;
  vec3 air = wind(centre / dpr);
  vec2 tuv = (uv + air.xy * sway * dpr / res) * (1. - 2. * inset) + inset;
  float v = texture2D(tex, vec2(tuv.x, tuv.y)).r;
  float w = window1(uv);
  v *= w * mix(1., w, grit);  // a longer, softer dissolve for the gritty print
  if (v < .004) return 0.;
  // print-in sweep: dots grow in from lower right, a little ragged
  float sweep = (1. - uv.x) * .55 + uv.y * .25 + hash(id + seed) * .2;
  v *= clamp((rev * 1.45 - sweep) / .35, 0., 1.);
  v *= 1. + ripple * air.z;
  // breathing and the pointer loupe
  v *= 1. + breathe * sin(time * 1.1 + centre.x * .012 / dpr + centre.y * .009 / dpr + seed);
  vec2 pc = pointer * dpr - centre;
  float l = exp(-dot(pc, pc) / (2. * pow(90. * dpr, 2.)));
  v = mix(v, min(1., v * 1.55 + .06 * step(.02, v)), l * lens);
  v *= 1. + grit * (vnoise(px / (22. * dpr) + seed) - .5) * .7;        // patchy inking
  float r = sqrt(clamp(v, 0., 1.)) * c * .66;
  r *= 1. + grit * (hash(id + seed * 3.1) - .5) * .6;                  // uneven dots
  float d = length(local) + grit * (vnoise(px / (1.7 * dpr) + seed) - .5) * c * .55;  // torn edges
  float k = smoothstep(r + .75, r - .75, d) * step(.004, v);
  float h = hash(floor(px / (1.4 * dpr)) + seed * 11.);
  k *= 1. - grit * .8 * step(.9, h);                                  // pinholes in the ink
  return max(k, grit * step(h, .022) * smoothstep(.02, .3, v));        // stray flecks
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  vec3 col = paper;
  // paper tooth
  col *= 1. - grain * (hash(floor(px / dpr)) - .5) * mix(1., window1(px / res), grit);  // gritty grain fades with the dots
  float k;
  k = dotInk(p0, px, angle.x, cell.x, reveal.x, vec2(offX.x, offY.x), 1.3);  col = mix(col, col * ink0, k * alpha.x);
  k = dotInk(p1, px, angle.y, cell.y, reveal.y, vec2(offX.y, offY.y), 7.1);  col = mix(col, col * ink1, k * alpha.y);
  k = dotInk(p2, px, angle.z, cell.z, reveal.z, vec2(offX.z, offY.z), 3.7);  col = mix(col, col * ink2, k * alpha.z);
  k = dotInk(p3, px, angle.w, cell.w, reveal.w, vec2(offX.w, offY.w), 5.9);  col = mix(col, col * ink3, k * alpha.w);
  gl_FragColor = vec4(col, 1.);
}`;

export const hex = (h) => {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export function supportsWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl") || c.getContext("experimental-webgl"));
  } catch { return false; }
}

export class Halftone {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{plates: {source: HTMLCanvasElement, ink: string, angle: number, cell: number, alpha?: number}[], paper: string,
   *          fade?: number[], fadeSoft?: number, grain?: number, grit?: number, inset?: number, breathe?: number,
   *          sway?: number, ripple?: number}} opts
   */
  constructor(canvas, opts) {
    this.canvas = canvas;
    this.opts = opts;
    const gl = (this.gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false }));
    if (!gl) throw new Error("no webgl");
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = (this.prog = gl.createProgram());
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    for (const n of ["res", "dpr", "time", "paper", "pointer", "lens", "fade", "fadeSoft", "grain", "grit", "inset", "angle", "cell", "reveal", "alpha", "offX", "offY", "breathe", "sway", "ripple", "ink0", "ink1", "ink2", "ink3", "p0", "p1", "p2", "p3"])
      this.u[n] = gl.getUniformLocation(prog, n);

    // blank plate for unused slots
    const blank = document.createElement("canvas");
    blank.width = blank.height = 2;
    this.textures = [0, 1, 2, 3].map((i) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(this.u["p" + i], i);
      return t;
    });
    this.blank = blank;
    this.state = {
      time: 0, pointer: [-9999, -9999], lens: 0,
      reveal: [1, 1, 1, 1], offX: [0, 0, 0, 0], offY: [0, 0, 0, 0],
    };
    this.upload();
    this.resize();
  }

  /** Re-send plate canvases to the GPU (call after redrawing an animated source). */
  upload(only) {
    const gl = this.gl;
    for (let i = 0; i < 4; i++) {
      if (only && !only.includes(i)) continue;
      const src = this.opts.plates[i]?.source || this.blank;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, src);
    }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.dpr = dpr;
    this.gl.viewport(0, 0, w, h);
  }

  draw() {
    const { gl, u, opts, state } = this;
    const P = opts.plates;
    const get = (k, d) => [0, 1, 2, 3].map((i) => (P[i] ? (P[i][k] ?? d) : 0));
    gl.uniform2f(u.res, this.canvas.width, this.canvas.height);
    gl.uniform1f(u.dpr, this.dpr);
    gl.uniform1f(u.time, state.time);
    gl.uniform3fv(u.paper, hex(opts.paper));
    gl.uniform2fv(u.pointer, state.pointer);
    gl.uniform1f(u.lens, state.lens);
    gl.uniform4fv(u.fade, opts.fade || [0, 1, 0, 1]);
    gl.uniform1f(u.fadeSoft, opts.fadeSoft ?? 0.0001);
    gl.uniform1f(u.grain, opts.grain ?? 0.04);
    gl.uniform1f(u.grit, opts.grit ?? 0);
    gl.uniform1f(u.inset, opts.inset ?? 0);
    gl.uniform1f(u.breathe, opts.breathe ?? 0.06);
    gl.uniform1f(u.sway, opts.sway ?? 0);
    gl.uniform1f(u.ripple, opts.ripple ?? 0);
    gl.uniform4fv(u.angle, get("angle", 0).map((a) => (a * Math.PI) / 180));
    gl.uniform4fv(u.cell, get("cell", 6).map((c) => c || 6));
    gl.uniform4fv(u.alpha, get("alpha", 1));
    gl.uniform4fv(u.reveal, state.reveal);
    gl.uniform4fv(u.offX, state.offX);
    gl.uniform4fv(u.offY, state.offY);
    for (let i = 0; i < 4; i++) gl.uniform3fv(u["ink" + i], hex(P[i]?.ink || "#ffffff"));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

/** Track the pointer over an element in its own coordinates, easing the loupe in and out. */
export function trackPointer(el, state, { strength = 1 } = {}) {
  let target = 0, raf = 0;
  const ease = () => {
    state.lens += (target - state.lens) * 0.12;
    if (Math.abs(target - state.lens) > 0.002) raf = requestAnimationFrame(ease);
    else { state.lens = target; raf = 0; }
  };
  const set = (t) => { target = t; if (!raf) raf = requestAnimationFrame(ease); };
  el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    state.pointer = [e.clientX - r.left, e.clientY - r.top];
    state.nx = (e.clientX - r.left) / r.width - 0.5;
    state.ny = (e.clientY - r.top) / r.height - 0.5;
    if (e.pointerType === "mouse") set(strength);
  });
  el.addEventListener("pointerleave", () => set(0));
}
