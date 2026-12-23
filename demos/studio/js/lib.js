// Small helpers shared by every view: safe HTML templating, formatting, DOM utilities.

class Raw {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"'`]/g, (c) => ESC[c]);
export const raw = (s) => new Raw(String(s ?? ''));

function stringify(v) {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(stringify).join('');
  return esc(v);
}

/** Tagged template: interpolations are escaped unless wrapped in raw() or another html``. */
export function html(strings, ...values) {
  let out = '';
  for (let i = 0; i < strings.length; i++) {
    out += strings[i];
    if (i < values.length) out += stringify(values[i]);
  }
  return new Raw(out);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function setHTML(el, content) {
  el.innerHTML = content instanceof Raw ? content.s : stringify(content);
  return el;
}

export function debounce(fn, ms = 200) {
  let t;
  const d = (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
  d.flush = (...args) => {
    clearTimeout(t);
    fn(...args);
  };
  return d;
}

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = (n) => String(n).padStart(2, '0');

export function dayKey(d = new Date()) {
  d = d instanceof Date ? d : new Date(d);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const addDays = (n, from = new Date()) => dayKey(new Date(from.getFullYear(), from.getMonth(), from.getDate() + n));

export function relTime(ts) {
  if (!ts) return '--';
  const diff = Date.now() - ts;
  const abs = Math.abs(diff);
  const s = Math.round(abs / 1000);
  const fmt = (n, u) => (diff >= 0 ? `${n}${u} ago` : `in ${n}${u}`);
  if (s < 45) return diff >= 0 ? 'just now' : 'in a moment';
  const m = Math.round(s / 60);
  if (m < 60) return fmt(m, 'm');
  const h = Math.round(m / 60);
  if (h < 24) return fmt(h, 'h');
  const d = Math.round(h / 24);
  if (d < 7) return fmt(d, 'd');
  if (d < 35) return fmt(Math.round(d / 7), 'w');
  if (d < 365) return fmt(Math.round(d / 30), 'mo');
  return fmt(Math.round(d / 365), 'y');
}

/** Friendly label for a YYYY-MM-DD follow-up date. */
export function dueLabel(key) {
  if (!key) return '';
  const today = dayKey();
  if (key === today) return 'Today';
  if (key === addDays(1)) return 'Tomorrow';
  if (key === addDays(-1)) return 'Yesterday';
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const days = Math.round((date - new Date(new Date().toDateString())) / 86400000);
  if (days < 0) return `${-days}d overdue`;
  if (days < 7) return date.toLocaleDateString(undefined, { weekday: 'long' });
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function fmtDate(ts, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!ts) return '--';
  return new Date(ts).toLocaleDateString(undefined, opts);
}
export function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function bytes(n) {
  if (!n && n !== 0) return '--';
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

export function minutes(m) {
  m = Math.round(m || 0);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export function initials(name) {
  const words = String(name || '?')
    .replace(/\.(com|my|ai|net|org)(\.\w+)?$/i, '')
    .split(/[\s._-]+/)
    .filter(Boolean);
  return ((words[0]?.[0] || '?') + (words[1]?.[0] || words[0]?.[1] || '')).toUpperCase();
}

/** Stable hue from a string, for generated project art. */
export function hueOf(s) {
  let h = 0;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 360;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Animate numbers inside [data-count] from 0 to their value. */
export function countUp(root) {
  for (const el of $$('[data-count]', root)) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    if (!Number.isFinite(target) || reducedMotion() || target === 0) {
      el.textContent = (Number.isFinite(target) ? target.toLocaleString() : el.dataset.count) + suffix;
      continue;
    }
    const start = performance.now();
    const dur = 900;
    const decimals = String(el.dataset.count).includes('.') ? 1 : 0;
    const step = (now) => {
      const t = clamp((now - start) / dur, 0, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = (target * eased).toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

/** Tiny event bus for cross-view updates. */
const listeners = new Map();
export const bus = {
  on(evt, fn) {
    if (!listeners.has(evt)) listeners.set(evt, new Set());
    listeners.get(evt).add(fn);
    return () => listeners.get(evt)?.delete(fn);
  },
  emit(evt, data) {
    for (const fn of listeners.get(evt) || []) {
      try {
        fn(data);
      } catch (err) {
        console.error(err);
      }
    }
  },
};

export const local = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem('studio-hq:' + key);
      return v === null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem('studio-hq:' + key, JSON.stringify(value));
    } catch {}
  },
};

export const encodePath = (rel) => String(rel).split('/').map(encodeURIComponent).join('/');
export const siteUrl = (slug, rel = '') => `/site/${encodeURIComponent(slug)}/${encodePath(rel)}`;

export function isTyping(e) {
  const t = e.target;
  return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Burning the midnight oil';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Late shift';
}

// ------------------------------------------------------------------ terminal glyphs

const BLOCKS = '▁▂▃▄▅▆▇█';

/** Values as a one-line block-character sparkline: ▁▂▅█▃ */
export function blockSpark(values) {
  const max = Math.max(1, ...values);
  return values.map((v) => (v ? BLOCKS[Math.min(7, Math.max(0, Math.round((v / max) * 7)))] : ' ')).join('');
}

/** Shade cells for a heat strip: blank, ░ ▒ ▓ █ */
export function heatCells(values) {
  const max = Math.max(1, ...values);
  return values.map((v) => (v ? '░▒▓█'[Math.min(3, Math.floor((v / max) * 3.999))] : '·'));
}

/** Fixed-width ASCII meter split into filled / empty runs, e.g. ■■■■■□□□ */
export function meterParts(pct, width = 10, on = '■', off = '□') {
  const filled = Math.round(clamp(pct, 0, 100) / 100 * width);
  return { on: on.repeat(filled), off: off.repeat(width - filled) };
}

const SCRAMBLE = '!<>-_\\/[]{}=+*^?#01';

/** Decode a heading's text from noise: signals that the view just changed. */
export function scramble(el, duration = 420) {
  // Only plain-text headings: rewriting textContent would drop child elements.
  if (!el || reducedMotion() || el.children.length) return;
  const target = el.textContent;
  if (!target || target.length > 60) return;
  const start = performance.now();
  const tick = (now) => {
    const t = clamp((now - start) / duration, 0, 1);
    const revealed = Math.floor(t * target.length);
    let out = target.slice(0, revealed);
    for (let i = revealed; i < target.length; i++) out += target[i] === ' ' ? ' ' : SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0];
    el.textContent = out;
    if (t < 1) requestAnimationFrame(tick);
    else el.textContent = target;
  };
  requestAnimationFrame(tick);
}
