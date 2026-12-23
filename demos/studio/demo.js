// The castle, sky and owls are the real scene from Studio HQ. The projects and agents are made up.
import { castle } from './js/castle/castle.js';
import { skyWord, moonName, moonPhase } from './js/castle/astro.js';
import { flameSvg } from './js/pixelart.js';

const $ = (s) => document.querySelector(s);
const note = (t) => { $('#note').textContent = t; };
castle.start($('#sky'));

const projects = [
  { name: 'Portfolio', x: 0.2, y: 0.42 },
  { name: 'Design Bot', x: 0.42, y: 0.3 },
  { name: 'ASCII Florist', x: 0.66, y: 0.36 },
  { name: 'Café site', x: 0.84, y: 0.48 },
];
const working = new Map(); // project index → agent kind
const kinds = ['claude', 'codex', 'gemini'];

const candles = projects.map((p, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'candle'; b.setAttribute('aria-pressed', 'false');
  b.style.cssText = `left:${p.x * 100}%;top:${p.y * 100}%;animation-delay:${-i * 0.9}s`;
  b.innerHTML = `${flameSvg()}<span class="wax"></span><span class="name">${p.name}</span>`;
  b.addEventListener('click', () => toggle(i));
  $('#candles').append(b);
  return b;
});

function toggle(i) {
  if (working.delete(i)) note(`The owl left ${projects[i].name}.`);
  else {
    const kind = kinds[(working.size + i) % kinds.length];
    working.set(i, kind);
    note(`A ${kind} agent is working in ${projects[i].name}.`);
    castle.pulse(0.3);
  }
  candles[i].setAttribute('aria-pressed', String(working.has(i)));
}

// each owl circles the candle of the project it is working in
function fly(t) {
  castle.setOwls([...working].map(([i, kind]) => ({
    id: `p${i}`, kind, working: true, waiting: false,
    x: projects[i].x * innerWidth + Math.cos(t / 900 + i) * 46,
    y: projects[i].y * innerHeight - 70 + Math.sin(t / 900 + i) * 18,
  })));
  requestAnimationFrame(fly);
}
requestAnimationFrame(fly);

$('#owl').addEventListener('click', () => {
  const free = projects.map((_, i) => i).filter((i) => !working.has(i));
  if (free.length) toggle(free[Math.floor(Math.random() * free.length)]);
  else { [...working.keys()].forEach(toggle); note('All the owls went home.'); }
});
$('#sky').addEventListener('pointerdown', (e) => castle.sparkle(e.clientX, e.clientY));

// time of day, on Kuala Lumpur's clock like the original
const klHours = () => { const d = new Date(); return (d.getUTCHours() + d.getUTCMinutes() / 60 + 8) % 24; };
$('#time').value = klHours();
$('#time').addEventListener('input', (e) => castle.travel(Number(e.target.value), 300));
$('#now').addEventListener('click', () => { castle.travel(null); $('#time').value = klHours(); });
const describe = () => {
  const h = (castle.virtualHours ?? klHours()) % 24;
  $('#greet').textContent = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  $('#skyline').textContent = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')} in KL · ${skyWord(castle.sky)} · ${moonName(moonPhase())}`;
};
setInterval(describe, 250);

const WEATHER = { clear: { cloud: 0.2, rain: 0, wind: 0.4, mist: 0.15 }, rain: { cloud: 0.95, rain: 0.8, wind: 0.8, mist: 0.3 }, mist: { cloud: 0.6, rain: 0, wind: 0.2, mist: 0.95 } };
for (const b of document.querySelectorAll('[data-w]')) {
  b.addEventListener('click', () => {
    castle.setWeather(WEATHER[b.dataset.w]);
    document.querySelectorAll('[data-w]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
}
castle.setWeather(WEATHER.clear);

// a 25 minute focus block, squeezed into 25 seconds
let timer = 0;
$('#focus').addEventListener('click', () => {
  const stop = () => { clearInterval(timer); timer = 0; castle.setFocus(false, 0); $('#focus').textContent = 'Start focus'; };
  if (timer) { stop(); note('Focus stopped.'); return; }
  let s = 0;
  $('#focus').textContent = 'Stop focus';
  note('Focus: the tallest tower lights its windows as the time runs down.');
  timer = setInterval(() => {
    s += 0.25;
    castle.setFocus(true, s / 25);
    $('#focus').textContent = `Stop · ${String(Math.ceil(25 - s)).padStart(2, '0')}:00`;
    if (s >= 25) { stop(); castle.pulse(1); setTimeout(() => castle.pulse(1), 600); note('Focus block done.'); }
  }, 250);
});
