// Stands in for Design Bot's local server. It serves the bot's real output from files and
// replays a run on a timer: nothing is generated here and nothing leaves the browser.
(() => {
  const real = window.fetch.bind(window);
  const cache = {};
  const load = (f) => (cache[f] ||= real(f).then((r) => r.json()));
  const STEP = 1400; // ms per pipeline stage
  const STAGES = [['researcher', 'researching'], ['builder', 'building'], ['screenshots', 'shooting'], ['critic', 'reviewing']];
  let run = null, log = [];

  const todayFor = (days) => {
    const last = days.map((d) => d.date).sort().pop();
    const next = new Date(`${last}T12:00:00`); next.setDate(next.getDate() + 1);
    const now = new Date().toISOString().slice(0, 10);
    return now > last ? now : next.toISOString().slice(0, 10);
  };

  // where the replay has got to, worked out from the clock
  function snapshot() {
    if (!run) return { run: { state: 'idle' }, day: null };
    const t = (run.stoppedAt || Date.now()) - run.start;
    const scoutMs = run.ask ? 0 : STEP * 2;
    const k = Math.floor((t - scoutMs) / STEP); // stages finished so far
    const total = run.source.length * STAGES.length;
    const finished = k >= total;
    const designs = t < scoutMs ? [] : run.source.map(({ design, base }, i) => {
      const step = k - i * STAGES.length;
      const status = step >= STAGES.length ? 'done' : step < 0 ? 'pending' : STAGES[step][1];
      const built = step >= 2;
      return { ...design, base, index: i + 1, status, hasSite: built, shots: { desktop: step >= 3 && design.shots.desktop, mobile: false }, meta: built ? design.meta : {} };
    });
    const i = Math.min(run.source.length - 1, Math.max(0, Math.floor(k / STAGES.length)));
    const stage = t < scoutMs ? 'scout' : finished ? 'idle' : STAGES[((k % STAGES.length) + STAGES.length) % STAGES.length][0];
    const state = run.stoppedAt ? 'stopped' : finished ? 'finished' : 'running';
    const message = run.stoppedAt ? 'Stopped from the dashboard' : stage === 'scout' ? 'looking at what is current' : run.source[i].design.title;
    const line = `${stage}: ${message}`;
    if (state === 'running' && !log.some((l) => l.endsWith(line))) log.push(`${new Date().toTimeString().slice(0, 8)}  ${line}`);
    const day = { ...run.day, designs, status: finished ? 'done' : run.stoppedAt ? 'stopped' : designs.length ? 'building' : 'planning' };
    return { run: { state, stage, message, count: run.source.length, designIndex: designs.length ? i + 1 : 0, day: day.id, demo: true, ask: run.ask }, day };
  }

  const words = (s) => new Set(String(s || '').toLowerCase().match(/[a-z]{4,}/g) || []);
  function closest(days, prompt) {
    const want = words(prompt);
    return days.flatMap((day) => day.designs.map((design) => {
      const have = words([design.title, design.meta.name, design.meta.client, design.meta.concept, (design.meta.tags || []).join(' '), day.theme.name].join(' '));
      return { day, design, score: [...want].filter((w) => have.has(w)).length };
    })).sort((a, b) => b.score - a.score);
  }
  function match(data, prompt) {
    const hits = closest(data.days, prompt).filter((h) => h.score > 0).slice(0, 3);
    const uniq = (a) => [...new Map(a.map((x) => [JSON.stringify(x), x])).values()];
    return {
      prompt,
      theme: hits[0]?.day.theme || null,
      designs: hits.map((h) => ({ dayId: h.day.id, slug: h.design.slug, name: h.design.meta.name || h.design.title })),
      techniques: uniq(hits.flatMap((h) => h.design.meta.techniques || [])).slice(0, 5).map((t) => ({ name: typeof t === 'string' ? t : t.name })),
      fontPairs: uniq(hits.map((h) => (h.design.meta.fonts ? Object.values(h.design.meta.fonts).map((f) => (typeof f === 'string' ? f : f.family || f.name)).filter(Boolean).join(' + ') : '')).filter(Boolean)),
      palettes: hits.map((h) => h.design.meta.palette).filter(Boolean),
      components: data.library.components.filter((c) => hits.some((h) => h.day.id === c.dayId && h.design.slug === c.slug)).slice(0, 6),
    };
  }

  function start(data, { count, ask }) {
    log = [];
    const today = todayFor(data.days);
    if (ask) {
      const best = closest(data.days, ask)[0];
      run = { start: Date.now(), ask: true, source: [{ design: best.design, base: `${best.day.id}/${best.design.slug}` }],
        day: { id: 'ask-replay', date: today, title: ask.slice(0, 40), theme: best.day.theme, ask: { prompt: ask, matched: { components: match(data, ask).components.length, designs: [] } } } };
      return;
    }
    const from = [...data.days].reverse().find((d) => d.number && d.designs.length >= count) || data.days[0];
    const number = Math.max(...data.days.map((d) => d.number || 0)) + 1;
    run = { start: Date.now(), ask: false, source: from.designs.slice(0, count).map((design) => ({ design, base: `${from.id}/${design.slug}` })),
      day: { id: `day-${String(number).padStart(3, '0')}_replay`, number, date: today, title: from.title, tagline: from.tagline, theme: from.theme, thesis: from.thesis, brief: from.brief } };
  }

  async function api(url, opt = {}) {
    const u = new URL(url, 'http://demo'), p = u.pathname, post = opt.method === 'POST';
    const data = await load('data.json');
    const snap = snapshot();
    const days = snap.day ? [...data.days, snap.day] : data.days;
    let m;
    if (p === '/api/run' && !post) return { run: snap.run, perDay: 5, today: todayFor(data.days), designsOrigin: 'designs' };
    if (p === '/api/run') { const body = JSON.parse(opt.body || '{}'); start(data, { count: body.count || 5 }); return { ok: true }; }
    if (p === '/api/ask') {
      const { prompt } = JSON.parse(opt.body || '{}');
      if (!prompt) throw new Error('Write a prompt first.');
      start(data, { ask: prompt }); return { ok: true };
    }
    if (p === '/api/stop') { if (run && snap.run.state === 'running') run.stoppedAt = Date.now(); return { ok: true }; }
    if (p === '/api/days') return days;
    if ((m = p.match(/^\/api\/days\/([\w.-]+)\/([\w.-]+)\/(file|files)$/))) {
      const design = days.find((d) => d.id === m[1])?.designs.find((x) => x.slug === m[2]);
      if (!design) throw new Error('No such design');
      if (m[3] === 'files') return design.files;
      const r = await real(`designs/${design.base || `${m[1]}/${m[2]}`}/${u.searchParams.get('name')}`);
      return r.ok ? r.text() : '';
    }
    if ((m = p.match(/^\/api\/days\/([\w.-]+)$/))) return days.find((d) => d.id === m[1]);
    if (p === '/api/match') return match(data, u.searchParams.get('prompt'));
    if (p === '/api/log') return { lines: log };
    if (p === '/api/library') return data.library;
    if ((m = p.match(/^\/api\/library\/(.+)$/))) return (await load('snippets.json'))[decodeURIComponent(m[1])];
    if (p === '/api/graph') return load('graph.json');
    if (p === '/api/graph/summary') return data.summary;
    throw new Error('Not part of the demo');
  }

  window.fetch = async (url, opt) => {
    if (typeof url !== 'string' || !url.startsWith('/api/')) return real(url, opt);
    try {
      const out = await api(url, opt);
      return new Response(typeof out === 'string' ? out : JSON.stringify(out), { status: 200 });
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), { status: 400 });
    }
  };
})();
