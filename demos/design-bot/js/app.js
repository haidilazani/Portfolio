// Design Bot dashboard. No dependencies. Hash routes:
//   #/ask  #/library  #/graph   prompt mode, component library, knowledge graph
//   #/                       all days
//   #/day/<id>               one day: theme, brief, the designs
//   #/day/<id>/<slug>[/tab]  viewer: preview | research | review | files
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad = (n, w = 2) => String(n).padStart(w, '0');

const S = { days: [], run: { state: 'idle' }, origin: '', perDay: 5, today: '', tick: 0 };
const STAGE = { scout: 'Scouting trends', researcher: 'Researching', builder: 'Building', screenshots: 'Screenshots', critic: 'Reviewing', starting: 'Starting', idle: '' };
const DEVICES = {
  desktop: { label: 'Desktop', w: 1440, h: 900 },
  laptop: { label: 'Laptop', w: 1280, h: 800 },
  tablet: { label: 'Tablet', w: 820, h: 1180 },
  mobile: { label: 'Mobile', w: 390, h: 844 },
  split: { label: 'Side by side' },
};

async function j(url, opt) {
  const r = await fetch(url, { ...opt, headers: { 'Content-Type': 'application/json', ...(opt?.headers || {}) } });
  const t = await r.text();
  let data;
  try { data = JSON.parse(t); } catch { data = t; }
  if (!r.ok) throw new Error(data?.error || r.statusText);
  return data;
}

const fmtDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtDay = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const money = (n) => (n ? `$${n.toFixed(2)}` : '$0');
const dayLabel = (d) => (d.ask ? 'ask' : d.demo ? 'demo' : pad(d.number, 2));
const dayName = (d) => (d.ask ? 'Ask' : d.demo ? 'Demo' : `Day ${pad(d.number, 2)}`);
const done = (d) => d.designs.filter((x) => x.status === 'done').length;
const statusChip = (d) => {
  if (d.demo) return '<span class="status demo">demo</span>';
  if (d.ask && !['planning', 'building'].includes(d.status)) return `<span class="status ${d.status === 'done' ? 'done' : 'partial'}">${d.status === 'done' ? 'built' : esc(d.status)}</span>`;
  const live = ['planning', 'building'].includes(d.status) && S.run.state === 'running' && S.run.day === d.id;
  if (live) return '<span class="status live">in progress</span>';
  const map = { done: ['done', 'complete'], partial: ['partial', 'partial'], failed: ['failed', 'failed'], stopped: ['partial', 'stopped'], planning: ['', 'planned'], building: ['', 'unfinished'] };
  const [c, l] = map[d.status] || ['', d.status];
  return `<span class="status ${c}">${l}</span>`;
};

// ---- tiny markdown ----------------------------------------------------------
function md(src) {
  const inline = (s) => esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
  const lines = String(src || '').replace(/\r/g, '').split('\n');
  const out = [];
  let list = null, code = null, para = [];
  const flushP = () => { if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`); para = []; };
  const flushL = () => { if (list) out.push(`</${list}>`); list = null; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (code !== null) { if (/^```/.test(l)) { out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`); code = null; } else code.push(l); continue; }
    if (/^```/.test(l)) { flushP(); flushL(); code = []; continue; }
    let m;
    if (!l.trim()) { flushP(); flushL(); continue; }
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { flushP(); flushL(); out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); continue; }
    if (/^---+$/.test(l.trim())) { flushP(); flushL(); out.push('<hr>'); continue; }
    if (/^\|.*\|$/.test(l.trim()) && /^\|?[\s:|-]+\|?$/.test(lines[i + 1] || '')) {
      flushP(); flushL();
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()));
      const head = cells(l); i += 2; const rows = [];
      while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) rows.push(cells(lines[i++]));
      i--;
      out.push(`<table><thead><tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }
    if ((m = l.match(/^>\s?(.*)/))) { flushP(); flushL(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue; }
    if ((m = l.match(/^\s*([-*]|\d+\.)\s+(.*)/))) {
      flushP();
      const t = /\d/.test(m[1]) ? 'ol' : 'ul';
      if (list !== t) { flushL(); out.push(`<${t}>`); list = t; }
      out.push(`<li>${inline(m[2])}</li>`); continue;
    }
    flushL(); para.push(l.trim());
  }
  flushP(); flushL();
  return out.join('\n');
}

// ---- data ---------------------------------------------------------------------
let lastDays = '';
async function refresh() {
  const [days, run] = await Promise.all([j('/api/days'), j('/api/run')]);
  const changed = JSON.stringify(days) !== lastDays || JSON.stringify(run.run) !== JSON.stringify(S.run);
  lastDays = JSON.stringify(days);
  Object.assign(S, { days, run: run.run, origin: run.designsOrigin, perDay: run.perDay, today: run.today });
  return changed;
}
const dayById = (id) => S.days.find((d) => d.id === id);

// ---- rail ---------------------------------------------------------------------
function renderRail(route) {
  const r = S.run;
  const today = S.days.find((d) => d.date === S.today && !d.demo && !d.ask);
  const todayDone = today ? done(today) : 0;
  const total = r.state === 'running' ? r.count : S.perDay;
  const runDay = r.state === 'running' ? r.day && dayById(r.day) : today;
  const segs = Array.from({ length: total }, (_, i) => {
    const d = runDay?.designs[i];
    const cls = d?.status === 'done' ? 'done' : r.state === 'running' && r.designIndex === i + 1 ? 'now' : d?.status === 'failed' ? '' : '';
    return `<i class="${cls}"></i>`;
  }).join('');

  let head, msg = '', actions;
  if (r.state === 'running') {
    head = `<span><span class="dot run"></span>Running${r.demo ? ' (demo)' : ''}</span><span>${runDay ? `${done(runDay)}/${total}` : ''}</span>`;
    const where = r.stage === 'scout' ? 'Planning the day' : r.designIndex ? `Design ${r.designIndex} of ${total}` : 'Starting';
    msg = `<div class="rp-title">${where}</div><div class="rp-msg" title="${esc(r.message)}">${esc(STAGE[r.stage] || r.stage)}${r.message && r.message !== 'starting' ? ` · ${esc(r.message)}` : ''}</div>`;
    actions = `<button class="btn" data-act="stop">Stop</button><button class="linkbtn" data-act="log">Log</button>`;
  } else {
    const dotc = r.state === 'failed' ? 'bad' : r.state === 'finished' ? 'ok' : '';
    head = `<span><span class="dot ${dotc}"></span>${r.state === 'idle' ? 'Idle' : r.state === 'finished' ? 'Last run done' : r.state === 'stopped' ? 'Stopped' : 'Last run failed'}</span><span>${fmtDay(S.today)}</span>`;
    const complete = today && todayDone >= S.perDay;
    msg = `<div class="rp-title">${complete ? `Today's ${S.perDay} are done` : todayDone ? `${todayDone} of ${S.perDay} made today` : `Nothing made today`}</div>
      <div class="rp-msg" title="${esc(r.message || '')}">${esc(r.state === 'failed' || r.state === 'stopped' ? r.message || '' : 'Theme is drawn at random')}</div>`;
    actions = `<button class="btn primary" data-act="run" ${complete ? 'disabled' : ''}>${todayDone ? 'Finish today' : `Generate today's ${S.perDay}`}</button>
      <button class="linkbtn" data-act="demo" title="Three placeholder designs, no agents, no cost">Try a demo</button><button class="linkbtn" data-act="log">Log</button>`;
  }
  $('#runpanel').innerHTML = `<div class="rp-top">${head}</div>${msg}<div class="segs">${segs}</div><div class="rp-actions">${actions}</div>`;

  $$('#tools a').forEach((a) => (route.view === a.dataset.view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $('#days').innerHTML = `<h2>Days</h2>${S.days.map((d) => `<a class="day-link" href="#/day/${d.id}" ${route.day === d.id ? 'aria-current="page"' : ''}>
      <span class="n">${dayLabel(d)}</span><span class="t">${esc(d.title || d.theme.name)}</span><span class="d">${done(d)}/${d.designs.length || '·'}</span></a>`).join('') || '<p class="dim" style="padding:0 8px">No days yet.</p>'}`;
}


// ---- usage monitor (overview) ---------------------------------------------------------
const fmtTok = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n || 0));
const usd = (n) => (n == null ? '·' : n >= 100 ? `$${Math.round(n)}` : `$${n.toFixed(2)}`);
const fmtMin = (s) => (s >= 3600 ? `${(s / 3600).toFixed(1)} h` : `${Math.round(s / 60)} min`);

function usageHtml(u) {
  const t = u.totals, maxDay = Math.max(0.01, ...u.daily.map((d) => d.costUsd));
  const delta = t.prevWeek > 0 ? Math.round(((t.week - t.prevWeek) / t.prevWeek) * 100) : null;
  const trend = t.avgRecent != null && t.avgEarlier > 0 ? Math.round(((t.avgRecent - t.avgEarlier) / t.avgEarlier) * 100) : null;
  const stageTotal = u.byStage.reduce((s, x) => s + x.costUsd, 0), timeTotal = u.byStage.reduce((s, x) => s + x.seconds, 0);
  const byCost = stageTotal > 0;
  const maxDesign = Math.max(0.01, ...u.designs.map((d) => d.costUsd));
  const tokens = t.tokens.input + t.tokens.output + t.tokens.cacheRead + t.tokens.cacheCreate;
  return `<div class="sec-head"><h2>Claude usage</h2>${u.live ? `<span class="status live" role="status">running now · ${usd(u.live.costUsd)} so far</span>` : ''}</div>
    <div class="stats ustats">
      <div class="stat"><b>${usd(t.today)}</b><span>Today</span></div>
      <div class="stat"><b>${usd(t.week)}</b><span>Last 7 days${delta == null ? '' : ` <em class="${delta > 0 ? 'up' : 'down'}">${delta > 0 ? '+' : ''}${delta}%</em>`}</span></div>
      <div class="stat"><b>${usd(t.costUsd)}</b><span>All time</span></div>
      <div class="stat"><b>${usd(t.avgPerDesign)}</b><span>Per design${trend == null ? '' : ` <em class="${trend > 0 ? 'up' : 'down'}" title="Newest half of designs versus the older half">${trend > 0 ? '+' : ''}${trend}%</em>`}</span></div>
      <div class="stat"><b>${fmtMin(t.minutes * 60)}</b><span>Agent time</span></div>
      <div class="stat"><b>${tokens ? fmtTok(t.tokens.output) : '·'}</b><span>Output tokens${tokens ? ` · ${fmtTok(t.tokens.cacheRead + t.tokens.input + t.tokens.cacheCreate)} in` : ''}</span></div>
    </div>
    <div class="ugrid">
      <section aria-label="Cost per day, last 14 days"><h3 class="uh">Cost per day · 14 days</h3>
        <div class="ubars">${u.daily.map((d) => `<div class="ubar" title="${fmtDate(d.date)} · ${usd(d.costUsd)} · ${d.designs} design(s)"><small>${d.costUsd ? usd(d.costUsd).replace('.00', '') : ''}</small><i style="height:${d.costUsd ? Math.max(3, (d.costUsd / maxDay) * 100) : 0}%"></i><small class="dd">${Number(d.date.slice(8))}</small></div>`).join('')}</div></section>
      <section aria-label="Usage by stage"><h3 class="uh">By stage · share of ${byCost ? 'cost' : 'time'}</h3>
        <table class="gtable"><thead><tr><th>Stage</th><th></th><th>${byCost ? 'Cost' : 'Time'}</th><th>Turns</th><th>Cap</th></tr></thead><tbody>${u.byStage.map((s) => {
          const share = byCost ? (stageTotal ? s.costUsd / stageTotal : 0) : (timeTotal ? s.seconds / timeTotal : 0);
          return `<tr><td title="${esc(`${s.model || 'default'} · effort ${s.effort || 'default'}`)}">${esc(s.stage)}<br><small class="dim mono">${esc(s.model || '')}${s.effort ? ` · ${esc(s.effort)}` : ''}</small></td><td><span class="bar wide"><i style="width:${Math.round(share * 100)}%"></i></span></td><td class="n">${byCost ? usd(s.costUsd) : fmtMin(s.seconds)}</td><td class="n">${s.turns || '·'}</td><td class="n">${s.cap ? usd(s.cap) : '·'}</td></tr>`;
        }).join('')}</tbody></table></section>
    </div>
    ${u.designs.length ? `<h3 class="uh" style="margin-top:28px">Cost per design · latest ${u.designs.length}</h3>
      <div class="ubars dbars">${u.designs.map((d) => `<a class="ubar" href="#/day/${esc(d.dayId)}/${esc(d.slug)}" title="${esc(d.title)} · ${usd(d.costUsd)} · ${fmtMin(d.seconds)}${d.ask ? ' · from a prompt' : ''}"><small>${usd(d.costUsd).replace('.00', '')}</small><i class="${d.ask ? 'ask' : ''}" style="height:${Math.max(3, (d.costUsd / maxDesign) * 100)}%"></i></a>`).join('')}</div>
      <p class="dim mono" style="font-size:11px;margin-top:8px"><span class="key"></span>daily bot <span class="key ask"></span>from a prompt</p>` : ''}
    <p class="dim usub">Cost is the API-equivalent figure Claude Code reports. On a subscription it shows how much of your allowance the bot uses, not a charge. ${t.trackedShare < 1 && t.costUsd > 0 ? `Stage, turn and token detail covers ${Math.round(t.trackedShare * 100)}% of the cost so far; it was added after the first runs.` : ''}</p>`;
}

async function loadUsage() {
  try {
    S.usage = await j('/api/usage');
    const box = $('#usage');
    if (box) box.innerHTML = usageHtml(S.usage);
  } catch (e) {
    const box = $('#usage');
    if (box && !S.usage) box.innerHTML = `<div class="sec-head"><h2>Claude usage</h2></div><div class="notice" style="text-align:left">${/not found/i.test(e.message) ? 'The dashboard server is running old code with no usage endpoint. Stop it (Ctrl+C in its terminal, or close “Start Design Bot”) and start it again with <code>npm start</code>.' : esc(e.message)}</div>`;
  }
}

// ---- overview -----------------------------------------------------------------
function thumb(day, d) {
  return d.shots.desktop
    ? `<img src="${S.origin}/${d.base || `${day.id}/${d.slug}`}/shots/desktop.jpg" alt="" loading="lazy">`
    : `<div class="ph">${d.status === 'done' ? 'no preview' : esc(d.status)}</div>`;
}

function renderOverview(el) {
  const real = S.days.filter((d) => !d.demo && !d.ask);
  const nDesigns = S.days.reduce((s, d) => s + done(d), 0);
  const cost = S.days.reduce((s, d) => s + (d.costUsd || 0), 0);
  el.innerHTML = `<div class="eyebrow">Overview</div>
    <h1 class="page-title">Five designs a day.</h1>
    <p class="lede">Each morning the bot picks a theme, researches what is current, then researches and builds five different websites for it, one at a time. Everything it makes is kept here by day.</p>
    <div class="stats">
      <div class="stat"><b>${real.length}</b><span>Days</span></div>
      <div class="stat"><b>${nDesigns}</b><span>Designs</span></div>
    </div>
    
    <div class="sec-head"><h2>All days</h2></div>
    ${S.days.length ? S.days.map((d) => `<article class="dayrow">
        <a class="num ${d.demo || d.ask ? 'is-demo' : ''}" href="#/day/${d.id}">${d.ask ? 'Ask' : d.demo ? 'Demo' : pad(d.number, 2)}<small>${fmtDate(d.date)}</small></a>
        <div>
          <h3><a href="#/day/${d.id}">${esc(d.title || d.theme.name)}</a>${statusChip(d)}</h3>
          <p>${esc(d.tagline || d.theme.seed)}</p>
          <div class="strip">${d.designs.slice(0, 5).map((x) => `<a href="#/day/${d.id}/${x.slug}" aria-label="${esc(x.title)}">${thumb(d, x)}</a>`).join('')}</div>
        </div></article>`).join('')
      : `<div class="empty"><h2>Nothing here yet</h2><p>Press “Generate today's ${S.perDay}” in the sidebar, or try a demo to see how it looks.</p></div>`}`;
}

// ---- day ----------------------------------------------------------------------
const ACTIVE = { researching: 'Researching', building: 'Building', shooting: 'Screenshots', reviewing: 'Reviewing' };

function card(day, d) {
  const live = ACTIVE[d.status] && S.run.state === 'running' && S.run.day === day.id;
  const m = d.meta || {};
  const open = d.hasSite && (d.status === 'done' || d.shots.desktop);
  const media = d.shots.desktop
    ? `<img src="${S.origin}/${d.base || `${day.id}/${d.slug}`}/shots/desktop.jpg" alt="Desktop screenshot of ${esc(d.title)}" loading="lazy">`
    : `<div class="state">${live ? `<span><span class="dot run"></span>${ACTIVE[d.status]}…</span>` : d.status === 'failed' ? '<span class="err">Failed</span>' : esc(d.status === 'pending' ? 'Waiting' : d.status)}</div>`;
  const tag = open ? 'a' : 'div';
  return `<article class="card"><${tag} class="media" ${open ? `href="#/day/${day.id}/${d.slug}"` : ''}>${media}${open ? '<span class="open">Open ↗</span>' : ''}</${tag}>
    <div class="card-top"><span class="i">${pad(d.index)}</span><h3>${esc(m.name || d.title)}</h3></div>
    <p>${esc(m.concept || d.angle?.signature || '')}</p>
    ${d.error ? `<div class="err">${esc(d.error)}</div>` : ''}
    <div class="meta">${(m.palette || []).length ? `<span class="sw" aria-label="Palette">${m.palette.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</span>` : ''}${(m.tags || []).slice(0, 4).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div></article>`;
}

function renderDay(el, day) {
  const mins = Object.values(day.designs).reduce((s, d) => s + Object.values(d.timings || {}).reduce((a, b) => a + b, 0), 0);
  el.innerHTML = `<div class="crumbs"><a href="#/">All days</a><span>/</span><span>${dayName(day)}</span></div>
    <div class="eyebrow">${day.ask ? 'From your prompt' : dayName(day)} · ${fmtDate(day.date)} · ${day.ask ? 'Closest theme' : 'Seed'}: ${esc(day.theme.name)}</div>
    <h1 class="page-title">${esc(day.title || day.theme.name)}</h1>
    ${day.tagline ? `<p class="lede">${esc(day.tagline)}</p>` : ''}
    <div class="stats">
      <div class="stat"><b>${done(day)}/${day.designs.length || S.perDay}</b><span>Designs</span></div>
      <div class="stat"><b>${mins ? `${Math.round(mins / 60)} min` : '·'}</b><span>Agent time</span></div>
      <div class="stat"><b>${statusChip(day)}</b><span style="display:block;margin-top:6px">Status</span></div>
    </div>
    ${day.ask ? `<div class="sec-head"><h2>The brief</h2></div><p class="lede" style="margin-top:0;white-space:pre-wrap">${esc(day.ask.prompt)}</p>
      <p class="dim mono" style="margin-top:12px;font-size:12px">Matched from the library: ${day.ask.matched.components} component(s)${day.ask.matched.designs.length ? `, ${esc(day.ask.matched.designs.join(', '))}` : ''}</p>` : ''}
    ${!day.ask && (day.thesis || day.brief) ? `<div class="sec-head"><h2>The day's direction</h2></div>
      ${day.thesis ? `<p class="lede" style="margin-top:0">${esc(day.thesis)}</p>` : ''}
      ${day.brief ? `<details class="brief" style="margin-top:18px"><summary>Scout's research brief</summary><div class="md">${md(day.brief)}</div></details>` : ''}` : ''}
    <div class="sec-head"><h2>Designs</h2></div>
    ${day.designs.length ? `<div class="grid">${day.designs.map((d) => card(day, d)).join('')}</div>` : `<div class="empty"><h2>${S.run.state === 'running' && S.run.day === day.id ? 'The scout is researching' : 'No designs planned'}</h2><p>${S.run.state === 'running' && S.run.day === day.id ? 'The plan for the day appears here as soon as it is written.' : esc(day.error || 'Run the bot to fill this day.')}</p></div>`}`;
}

// ---- viewer -------------------------------------------------------------------
let viewerCleanup = null;

function renderViewer(el, day, d, tab) {
  const idx = day.designs.findIndex((x) => x.slug === d.slug);
  const prev = day.designs[idx - 1], next = day.designs[idx + 1];
  const base = `#/day/${day.id}/${d.slug}`;
  const m = d.meta || {};
  const tabs = [['preview', 'Preview'], ['research', 'Research'], ['review', 'Review'], ['files', 'Files']];
  el.innerHTML = `<div class="crumbs"><a href="#/">All days</a><span>/</span><a href="#/day/${day.id}">${dayName(day)}</a><span>/</span><span>${pad(d.index)}</span></div>
    <div class="vhead">
      <h1><small>${esc(day.title || day.theme.name)} · ${esc(m.client || d.angle?.client || '')}</small>${esc(m.name || d.title)}</h1>
      <div class="seg" role="tablist">${tabs.map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${l}</button>`).join('')}</div>
      <div class="seg">${prev ? `<button data-go="${prev.slug}" aria-label="Previous design">←</button>` : ''}<button disabled>${pad(d.index)} / ${pad(day.designs.length)}</button>${next ? `<button data-go="${next.slug}" aria-label="Next design">→</button>` : ''}</div>
    </div>
    <div id="vbody"></div>`;
  el.onclick = (e) => {
    const t = e.target.closest('[data-tab]');
    if (t) location.hash = `${base}/${t.dataset.tab}`;
    const g = e.target.closest('[data-go]');
    if (g) location.hash = `#/day/${day.id}/${g.dataset.go}/${tab}`;
  };
  const body = $('#vbody', el);
  if (tab === 'preview') return preview(body, day, d);
  if (tab === 'files') return files(body, day, d);
  return doc(body, day, d, tab === 'research' ? 'research.md' : 'review.md');
}

async function doc(body, day, d, name) {
  body.innerHTML = '<div class="pane"><p class="dim" style="padding-top:24px">Loading…</p></div>';
  try {
    const t = await j(`/api/days/${day.id}/${d.slug}/file?name=${name}`);
    body.innerHTML = `<div class="pane">${t ? `<div class="md">${md(t)}</div>` : `<div class="notice" style="margin-top:24px">${name === 'review.md' ? 'This design was not reviewed.' : 'No research file yet.'}</div>`}</div>`;
  } catch (e) { body.innerHTML = `<div class="pane"><p class="err" style="padding-top:24px">${esc(e.message)}</p></div>`; }
}

async function files(body, day, d) {
  const list = await j(`/api/days/${day.id}/${d.slug}/files`);
  const url = (p) => `${S.origin}/${d.base || `${day.id}/${d.slug}`}/${p.split('/').map(encodeURIComponent).join('/')}`;
  body.innerHTML = `<div class="pane"><table class="files"><tbody>${list.map((f) => `<tr><td><a href="${url(f.path)}" target="_blank" rel="noopener">${esc(f.path)}</a></td><td>${f.bytes > 1024 ? `${(f.bytes / 1024).toFixed(1)} KB` : `${f.bytes} B`}</td></tr>`).join('')}</tbody></table>
    <p class="dim mono" style="margin-top:18px;font-size:12px">designs/${esc(day.id)}/${esc(d.slug)}</p></div>`;
}

function preview(body, day, d) {
  if (!d.hasSite) { body.innerHTML = `<div class="notice">${d.status === 'failed' ? esc(d.error || 'This design failed.') : 'This design is not built yet.'}</div>`; return; }
  const url = `${S.origin}/${d.base || `${day.id}/${d.slug}`}/`;
  let device = localStorage.getItem('viewer-device');
  if (!DEVICES[device]) device = 'desktop';
  const narrow = matchMedia('(max-width: 899px)');
  const keys = () => (device === 'split' && !narrow.matches ? ['desktop', 'mobile'] : [device === 'split' ? 'mobile' : device]);
  const PAD = 12;

  body.innerHTML = `<div class="vbar">
      <div class="seg" role="group" aria-label="Device size">${Object.entries(DEVICES).map(([k, v]) => `<button data-device="${k}" aria-pressed="false">${v.label}</button>`).join('')}</div>
      <span class="sp"></span>
      <button class="btn sm" data-reload>Reload</button>
      <a class="btn sm" href="${url}" target="_blank" rel="noopener">Open in new tab ↗</a>
    </div><div class="stage" id="stage"></div>`;
  const stage = $('#stage', body);

  function build() {
    stage.innerHTML = keys().map((k) => {
      const v = DEVICES[k], phone = k === 'mobile';
      return `<div class="vitem"><div class="device ${phone ? 'device--phone' : ''}" data-dev="${k}">
        <div class="device-bar"><span class="device-dots"><i></i><i></i><i></i></span><span class="device-url">${esc(`${day.id}/${d.slug}/`)}</span></div>
        <div class="device-screen"><iframe title="${esc(d.title)} ${v.label.toLowerCase()} preview" src="${url}" width="${v.w}" height="${v.h}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe></div>
      </div><p class="device-label">${v.label} · ${v.w} px</p></div>`;
    }).join('');
    const active = device === 'split' && narrow.matches ? 'mobile' : device;
    $$('[data-device]', body).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.device === active)));
    layout();
  }
  function layout() {
    const cs = getComputedStyle(stage);
    const avail = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const availH = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 34;
    const ks = keys(), gap = 28;
    const fixed = (ks.length - 1) * gap + (ks.includes('mobile') ? PAD * 2 : 0);
    const widthScale = Math.min(1, (avail - fixed) / ks.reduce((s, k) => s + DEVICES[k].w, 0));
    for (const k of ks) {
      const v = DEVICES[k], dev = stage.querySelector(`[data-dev="${k}"]`);
      if (!dev) continue;
      const chrome = k === 'mobile' ? PAD * 2 : 30, tall = k === 'mobile' || k === 'tablet';
      const s = Math.max(0.1, tall ? Math.min(widthScale, (availH - chrome) / v.h) : widthScale);
      const h = tall ? v.h : Math.min(v.h, Math.max(260, (availH - chrome) / s));
      const scr = $('.device-screen', dev), fr = $('iframe', dev);
      scr.style.width = `${v.w * s}px`; scr.style.height = `${h * s}px`;
      fr.height = h; fr.style.transform = `scale(${s})`;
    }
  }
  body.onclick = (e) => {
    const b = e.target.closest('[data-device]');
    if (b && b.dataset.device !== device) { device = b.dataset.device; localStorage.setItem('viewer-device', device); build(); }
    if (e.target.closest('[data-reload]')) $$('iframe', stage).forEach((f) => { f.src = url; });
  };
  const ro = new ResizeObserver(layout); ro.observe(stage);
  const onNarrow = () => build(); narrow.addEventListener('change', onNarrow);
  viewerCleanup = () => { ro.disconnect(); narrow.removeEventListener('change', onNarrow); };
  build();
}


// ---- ask (prompt mode) ----------------------------------------------------------
const matchHtml = (m) => `<div class="match">
  <div class="mrow"><b>Theme</b><span>${m.theme ? esc(m.theme.name) : '<span class="dim">no close house theme, the researcher will choose</span>'}</span></div>
  <div class="mrow"><b>Past designs</b><span>${m.designs.length ? m.designs.map((d) => `<a href="#/day/${esc(d.dayId)}/${esc(d.slug)}">${esc(d.name)}</a>${d.avg ? ` <small>${d.avg}</small>` : ''}`).join(' · ') : '<span class="dim">none yet</span>'}</span></div>
  <div class="mrow"><b>Techniques</b><span>${m.techniques.length ? m.techniques.map((t) => esc(t.name)).join(' · ') : '<span class="dim">none yet</span>'}</span></div>
  <div class="mrow"><b>Fonts</b><span>${m.fontPairs.length ? m.fontPairs.map(esc).join(' · ') : '<span class="dim">none yet</span>'}</span></div>
  <div class="mrow"><b>Palettes</b><span class="pal">${m.palettes.length ? m.palettes.map((p) => `<span class="sw">${p.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</span>`).join('') : '<span class="dim">none yet</span>'}</span></div>
  <div class="mrow"><b>Components</b><span>${m.components.length ? m.components.map((c) => `<span class="chip">${esc(c.kind)} · ${esc(c.name)}</span>`).join('') : '<span class="dim">the library is empty until a design finishes</span>'}</span></div>
</div>`;

function renderAsk(el) {
  el.innerHTML = `<div class="eyebrow">Prompt mode</div>
    <h1 class="page-title">Describe a site.</h1>
    <p class="lede">The bot matches your prompt to its theme list, past designs, techniques, fonts and component library, then researches, builds and reviews one site from that. Matching is free; building uses Claude.</p>
    <div class="askbox">
      <label for="askprompt" class="eyebrow">Your prompt</label>
      <textarea id="askprompt" rows="6" maxlength="2000" placeholder="A booking site for a tiny ceramics studio in Lisbon. Warm, editorial, big type, one live element showing which kiln is firing."></textarea>
      <div class="askbar"><button class="btn" data-act="ask-match">Preview matches</button><span class="sp"></span>
        <button class="linkbtn" data-act="ask-demo" title="Placeholder page, no agents, no cost">Try as demo</button>
        <button class="btn primary" data-act="ask-go">Build it</button></div>
      <p class="err" id="askerr" role="alert"></p>
    </div>
    <div id="askmatch" aria-live="polite"></div>`;
}
const askText = () => ($('#askprompt')?.value || '').trim();
async function previewMatch() {
  const box = $('#askmatch'), err = $('#askerr');
  err.textContent = '';
  try {
    const m = await j(`/api/match?prompt=${encodeURIComponent(askText())}`);
    box.innerHTML = `<div class="sec-head"><h2>Matched from the library</h2></div>${matchHtml(m)}`;
  } catch (e) { err.textContent = e.message; }
}
async function startAsk(demo) {
  const err = $('#askerr');
  err.textContent = '';
  try {
    await j('/api/ask', { method: 'POST', body: JSON.stringify({ prompt: askText(), demo }) });
  } catch (e) { err.textContent = e.message; return; }
  err.textContent = '';
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 500));
    await refresh();
    if (S.run.ask && S.run.day) { location.hash = `#/day/${S.run.day}`; break; }
  }
  await tick();
}

// ---- library ----------------------------------------------------------------------
async function renderLibrary(el) {
  el.innerHTML = '<div class="eyebrow">Component library</div><h1 class="page-title">Parts that worked.</h1><p class="dim" style="margin-top:20px">Loading…</p>';
  let lib;
  try { lib = await j('/api/library'); } catch (e) { el.innerHTML += `<p class="err">${esc(e.message)}</p>`; return; }
  let kind = 'all';
  const kinds = Object.entries(lib.byKind || {}).sort((a, b) => b[1] - a[1]);
  const draw = () => {
    const list = lib.components.filter((c) => kind === 'all' || c.kind === kind).sort((a, b) => (b.score || 0) - (a.score || 0));
    $('#libgrid').innerHTML = list.length ? list.map((c) => `<article class="lcard" data-id="${esc(c.id)}">
        <div class="lprev"><iframe title="${esc(c.name)} preview" sandbox="" loading="lazy" tabindex="-1" aria-hidden="true"></iframe></div>
        <div class="lmeta"><span class="chip">${esc(c.kind)}</span><b>${esc(c.name)}</b>${c.score ? `<small>${c.score}</small>` : ''}</div>
        <p>${esc(c.summary || '')}</p>
        <a class="dim mono" href="#/day/${esc(c.dayId)}/${esc(c.slug)}">${esc(c.designName)} ↗</a></article>`).join('')
      : '<div class="empty"><h2>Nothing here yet</h2><p>Components appear once a real design is finished.</p></div>';
    const io = new IntersectionObserver((entries) => entries.forEach(async (en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const card = en.target, id = card.dataset.id;
      try {
        const s = await j(`/api/library/${encodeURIComponent(id)}`);
        const frame = $('iframe', card);
        const links = (s.fontLinks || []).map((h) => `<link rel="stylesheet" href="${esc(h)}">`).join('');
        frame.srcdoc = `<!doctype html><meta charset="utf-8">${links}<style>*{box-sizing:border-box}body{margin:0;min-height:100vh}${s.css.replace(/<\/style/gi, '')}</style><body>${s.html}</body>`;
      } catch {}
    }), { rootMargin: '200px' });
    $$('.lcard', el).forEach((c) => io.observe(c));
    fit();
  };
  const fit = () => $$('.lprev', el).forEach((p) => { $('iframe', p).style.transform = `scale(${p.clientWidth / 1280})`; });
  const ro = new ResizeObserver(fit);
  ro.observe(el);
  viewerCleanup = () => ro.disconnect();
  el.innerHTML = `<div class="eyebrow">Component library</div><h1 class="page-title">Parts that worked.</h1>
    <p class="lede">Heroes, navs, sections and footers cut out of finished designs, with the CSS that styles them. Prompt mode copies the best matches into a new build as reference.</p>
    <div class="stats"><div class="stat"><b>${lib.total}</b><span>Components</span></div><div class="stat"><b>${kinds.length}</b><span>Kinds</span></div></div>
    <div class="seg chips" role="group" aria-label="Kind" style="margin-top:24px">${[['all', lib.total], ...kinds].map(([k, n]) => `<button data-kind="${esc(k)}" aria-pressed="${k === 'all'}">${esc(k)} ${n}</button>`).join('')}</div>
    <div class="lgrid" id="libgrid"></div>`;
  el.onclick = (e) => {
    const b = e.target.closest('[data-kind]');
    if (!b) return;
    kind = b.dataset.kind;
    $$('[data-kind]', el).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    draw();
  };
  draw();
}

// ---- graph ---------------------------------------------------------------------------
const bar = (v, max = 10) => `<span class="bar"><i style="width:${Math.max(0, Math.min(100, ((v || 0) / max) * 100))}%"></i></span>`;
const scoreTxt = (v) => (typeof v === 'number' ? v.toFixed(1) : '·');

async function renderGraph(el) {
  el.innerHTML = '<div class="eyebrow">Knowledge graph</div><h1 class="page-title">What it has learned.</h1><p class="dim" style="margin-top:20px">Loading…</p>';
  let g;
  try { g = await j('/api/graph/summary'); } catch (e) { el.innerHTML += `<p class="err">${esc(e.message)}</p>`; return; }
  const st = g.stats;
  const empty = !g.designs.length;
  const table = (rows, head) => `<table class="gtable"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
  el.innerHTML = `<div class="eyebrow">Knowledge graph</div>
    <h1 class="page-title">What it has learned.</h1>
    <p class="lede">Every finished design adds its techniques, fonts, palettes, components and the Critic's lessons. Agents read a compact slice of this before they start, so each run begins smarter and cheaper.</p>
    <div class="stats">
      <div class="stat"><b>${st.nodes}</b><span>Nodes</span></div><div class="stat"><b>${st.edges}</b><span>Edges</span></div>
      <div class="stat"><b>${g.designs.length}</b><span>Designs</span></div><div class="stat"><b>${scoreTxt(st.avgScore)}</b><span>Avg score</span></div>
      <div class="stat"><b>${st.byType.component || 0}</b><span>Components</span></div>
    </div>
    ${empty ? '<div class="empty" style="margin-top:32px"><h2>The graph is empty</h2><p>It fills as real designs are reviewed. Run the bot or ask for a site.</p></div>' : `
    <div class="sec-head"><h2>Scores by design</h2></div>
    <div class="trend">${g.designs.map((d) => `<a href="#/day/${esc(d.dayId)}/${esc(d.slug)}" title="${esc(d.name)} · ${scoreTxt(d.avg)}"><i style="height:${Math.max(4, (d.avg || 0) * 10)}%"></i><small>${scoreTxt(d.avg)}</small></a>`).join('')}</div>
    <div class="ggrid">
      <section><div class="sec-head"><h2>Top techniques</h2></div>${table(g.techniques.map((t) => `<tr><td title="${esc(t.detail)}">${esc(t.name)}</td><td>${bar(t.avg)}</td><td class="n">${scoreTxt(t.avg)}</td><td class="n">×${t.count}</td></tr>`), ['Technique', '', 'Avg', 'Used'])}</section>
      <section><div class="sec-head"><h2>Themes</h2></div>${table(g.themes.map((t) => `<tr><td>${esc(t.name)}</td><td>${bar(t.avg)}</td><td class="n">${scoreTxt(t.avg)}</td><td class="n">${t.designs}</td></tr>`), ['Theme', '', 'Avg', 'Designs'])}
        <div class="sec-head"><h2>Fonts</h2></div>${g.fontPairs.length ? table(g.fontPairs.map((f) => `<tr><td>${esc(f.pair)}</td><td class="n">×${f.count}</td></tr>`), ['Pairing', 'Used']) : '<p class="dim">No pairings yet.</p>'}</section>
    </div>
    <div class="sec-head"><h2>Palettes</h2></div>
    <div class="pals">${g.palettes.map((p) => `<div class="pal-card"><span class="sw big">${p.colors.map((c) => `<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')}</span><small>${esc(p.designs.join(', '))}${p.avg ? ` · ${p.avg}` : ''}</small></div>`).join('')}</div>
    <div class="sec-head"><h2>Recurring lessons</h2></div>
    <ul class="lessons">${g.lessons.map((l) => `<li><span class="chip ${esc(l.category)}">${esc(l.category)}</span>${esc(l.text)}${l.count > 1 ? ` <small>×${l.count}</small>` : ''}</li>`).join('')}</ul>
    <div class="sec-head"><h2>Explore nodes</h2></div>
    <div class="explore"><input id="gq" type="search" placeholder="Search techniques, fonts, tags, lessons, components…" aria-label="Search graph nodes"><div id="gres" class="gres"></div></div>`}`;
  if (empty) return;
  let full = null;
  const typeOrder = ['design', 'technique', 'component', 'font', 'palette', 'tag', 'theme', 'day', 'lesson'];
  const nodeLine = (n) => `<button data-node="${esc(n.id)}"><span class="chip">${esc(n.type)}</span>${esc(n.label)}</button>`;
  async function ensure() { if (!full) full = (await j('/api/graph')).graph; return full; }
  function show(graph, id) {
    const n = graph.nodes[id];
    const rel = graph.edges.filter((e) => e.from === id || e.to === id);
    const rows = rel.map((e) => ({ e, other: graph.nodes[e.from === id ? e.to : e.from], dir: e.from === id ? '→' : '←' })).filter((r) => r.other)
      .sort((a, b) => typeOrder.indexOf(a.other.type) - typeOrder.indexOf(b.other.type) || (b.e.weight || 1) - (a.e.weight || 1));
    $('#gres').innerHTML = `<div class="gnode"><button class="linkbtn" data-back>← results</button><h3>${esc(n.label)} <span class="chip">${esc(n.type)}</span></h3>
      ${n.props?.detail || n.props?.concept || n.props?.summary ? `<p class="dim">${esc(n.props.detail || n.props.concept || n.props.summary)}</p>` : ''}
      <ul class="gedges">${rows.slice(0, 60).map((r) => `<li><span class="dim">${r.dir} ${esc(r.e.rel.toLowerCase().replace(/_/g, ' '))}</span> ${nodeLine(r.other)}${r.e.weight > 1 ? ` <small>×${r.e.weight}</small>` : ''}</li>`).join('')}</ul></div>`;
  }
  async function search() {
    const q = $('#gq').value.trim().toLowerCase();
    const graph = await ensure();
    const hits = Object.values(graph.nodes).filter((n) => !q || n.label.toLowerCase().includes(q) || n.type === q).sort((a, b) => typeOrder.indexOf(a.type) - typeOrder.indexOf(b.type)).slice(0, 80);
    $('#gres').innerHTML = hits.length ? `<div class="gresl">${hits.map(nodeLine).join('')}</div>` : '<p class="dim">No nodes match.</p>';
  }
  $('#gq').addEventListener('input', search);
  el.onclick = async (e) => {
    const b = e.target.closest('[data-node]');
    if (b) show(await ensure(), b.dataset.node);
    if (e.target.closest('[data-back]')) search();
  };
  search();
}

// ---- router -------------------------------------------------------------------
function parse() {
  const [, kind, day, slug, tab] = location.hash.replace(/^#/, '').split('/');
  if (kind === 'day') return { day, slug, tab: tab || 'preview' };
  return { day: null, view: ['ask', 'library', 'graph'].includes(kind) ? kind : '' };
}
let lastKey = '';
function render(force) {
  const route = parse();
  renderRail(route);
  const main = $('#main');
  const day = route.day && dayById(route.day);
  const d = day && route.slug && day.designs.find((x) => x.slug === route.slug);
  // The viewer is only rebuilt when the route or the design's own state changes, so a playing preview is never reset by polling.
  // Ask, library and graph hold form state and loaded data, so polling never rebuilds them.
  const key = route.slug ? `${route.day}/${route.slug}/${route.tab}/${d?.status}/${d?.hasSite}` : route.view ? location.hash : `${location.hash}|${lastDays}|${JSON.stringify(S.run)}`;
  if (!force && key === lastKey) return;
  lastKey = key;
  viewerCleanup?.(); viewerCleanup = null;
  main.onclick = null;
  if (route.view === 'ask') renderAsk(main);
  else if (route.view === 'library') renderLibrary(main);
  else if (route.view === 'graph') renderGraph(main);
  else if (!route.day) renderOverview(main);
  else if (!day) main.innerHTML = '<div class="empty"><h2>No such day</h2><p><a href="#/" style="text-decoration:underline">Back to all days</a></p></div>';
  else if (route.slug) {
    if (!d) main.innerHTML = '<div class="empty"><h2>No such design</h2></div>';
    else renderViewer(main, day, d, route.tab);
  } else renderDay(main, day);
  if (force) window.scrollTo(0, 0);
}

// ---- actions ------------------------------------------------------------------
let logTimer = null;
async function pollLog() {
  try { const { lines } = await j('/api/log?lines=200'); const pre = $('#logtext'); const atEnd = pre.scrollTop + pre.clientHeight >= pre.scrollHeight - 30; pre.textContent = lines.join('\n') || 'No log for today yet.'; if (atEnd) pre.scrollTop = pre.scrollHeight; } catch {}
}
document.addEventListener('click', async (e) => {
  const a = e.target.closest('[data-act]')?.dataset.act;
  if (!a) return;
  try {
    if (a === 'run') await j('/api/run', { method: 'POST', body: '{}' });
    if (a === 'demo') await j('/api/run', { method: 'POST', body: JSON.stringify({ demo: true, count: 3 }) });
    if (a === 'ask-go' || a === 'ask-demo') return await startAsk(a === 'ask-demo');
    if (a === 'ask-match') return await previewMatch();
    if (a === 'stop') await j('/api/stop', { method: 'POST', body: '{}' });
    if (a === 'log') {
      const dr = $('#logdrawer'); dr.hidden = !dr.hidden;
      clearInterval(logTimer);
      if (!dr.hidden) { pollLog(); logTimer = setInterval(pollLog, 2000); }
      return;
    }
    await tick();
  } catch (err) { alert(err.message); }
});

async function tick() {
  try { await refresh(); render(false); } catch (e) { console.error(e); }
}
window.addEventListener('hashchange', () => render(true));
await refresh();
render(true);
(function loop() { setTimeout(async () => { await tick(); loop(); }, S.run.state === 'running' ? 800 : 1500); })();
