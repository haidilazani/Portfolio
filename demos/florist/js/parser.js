/* parser.js — understands a free-text bouquet wish and lays it out */
(function (G) {
  'use strict';
  const FL = G.Flowers;
  const { FLOWERS, ROLE_ORDER, clamp } = FL;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ------------------------------------------------------------ lexicon */
  const FW = {};
  const addF = (type, words) => words.split(' ').forEach(w => (FW[w] = type));
  addF('rose', 'rose roses rosebud rosebuds carnation carnations');
  addF('peony', 'peony peonies camellia camellias ranunculus buttercup buttercups');
  addF('lily', 'lily lilies lilly lillies freesia freesias amaryllis stargazer stargazers');
  addF('tulip', 'tulip tulips daffodil daffodils narcissus crocus');
  addF('sunflower', 'sunflower sunflowers');
  addF('daisy', 'daisy daisies chamomile gerbera gerberas aster asters jasmine marguerite');
  addF('lavender', 'lavender lavenders wisteria delphinium larkspur salvia lupin lupine foxglove snapdragon snapdragons');
  addF('sakura', 'sakura blossom blossoms cherry plum');
  addF('poppy', 'poppy poppies anemone anemones hibiscus cosmos');
  addF('hydrangea', 'hydrangea hydrangeas');
  addF('lotus', 'lotus lotuses waterlily waterlilies magnolia magnolias');
  addF('dahlia', 'dahlia dahlias chrysanthemum chrysanthemums mum mums marigold marigolds zinnia zinnias');
  addF('orchid', 'orchid orchids iris irises');
  addF('babysbreath', 'babysbreath gypsophila');
  addF('eucalyptus', 'eucalyptus');
  addF('fern', 'fern ferns foliage ruscus leaves leaf greens');
  const GREENERY = 'greenery';

  const CW = {};
  const addC = (name, words) => words.split(' ').forEach(w => (CW[w] = name));
  addC('red', 'red scarlet crimson ruby cherryred');
  addC('burgundy', 'burgundy wine maroon');
  addC('pink', 'pink rosy');
  addC('blush', 'blush');
  addC('hotpink', 'hotpink');
  addC('magenta', 'magenta fuchsia');
  addC('coral', 'coral salmon');
  addC('orange', 'orange tangerine');
  addC('peach', 'peach apricot');
  addC('yellow', 'yellow lemon');
  addC('gold', 'gold golden mustard');
  addC('white', 'white snowy');
  addC('cream', 'cream ivory champagne');
  addC('purple', 'purple plum');
  addC('violet', 'violet indigo');
  addC('lilac', 'lilac mauve');
  addC('blue', 'blue navy cobalt');
  addC('skyblue', 'skyblue teal turquoise aqua');
  addC('black', 'black midnight');
  addC('green', 'green');

  const MODS = new Set('light pale pastel soft baby dark deep hot bright vivid sky'.split(' '));
  const MODMAP = {
    'light pink': 'blush', 'pale pink': 'blush', 'pastel pink': 'blush', 'baby pink': 'blush', 'soft pink': 'blush', 'hot pink': 'hotpink', 'bright pink': 'hotpink', 'deep pink': 'magenta', 'dark pink': 'magenta',
    'light blue': 'skyblue', 'pale blue': 'skyblue', 'pastel blue': 'skyblue', 'baby blue': 'skyblue', 'sky blue': 'skyblue', 'dark blue': 'blue', 'deep blue': 'blue',
    'dark red': 'burgundy', 'deep red': 'burgundy', 'bright red': 'red',
    'light purple': 'lilac', 'pale purple': 'lilac', 'pastel purple': 'lilac', 'soft purple': 'lilac', 'dark purple': 'violet', 'deep purple': 'violet',
    'light yellow': 'cream', 'pale yellow': 'cream', 'pastel yellow': 'cream', 'soft yellow': 'cream', 'bright yellow': 'yellow',
    'light orange': 'peach', 'pastel orange': 'peach', 'pale orange': 'peach', 'dark orange': 'orange',
    'pastel white': 'white', 'soft white': 'white',
  };
  const PALETTES = {
    pastel: ['blush', 'peach', 'lilac', 'skyblue', 'cream'], pastels: ['blush', 'peach', 'lilac', 'skyblue', 'cream'],
    rainbow: ['red', 'orange', 'yellow', 'pink', 'purple', 'blue', 'white'], colorful: ['red', 'orange', 'yellow', 'pink', 'purple', 'blue', 'white'], colourful: ['red', 'orange', 'yellow', 'pink', 'purple', 'blue', 'white'],
    multicolor: ['red', 'orange', 'yellow', 'pink', 'purple', 'blue', 'white'], multicolored: ['red', 'orange', 'yellow', 'pink', 'purple', 'blue', 'white'], multicoloured: ['red', 'orange', 'yellow', 'pink', 'purple', 'blue', 'white'], vibrant: ['red', 'orange', 'yellow', 'hotpink', 'purple', 'blue'], mixed: ['red', 'orange', 'yellow', 'pink', 'purple', 'white'],
    warm: ['red', 'orange', 'yellow', 'coral', 'peach'], cool: ['blue', 'purple', 'lilac', 'white', 'skyblue'], neon: ['hotpink', 'yellow', 'skyblue', 'magenta'], monochrome: ['white'],
  };

  const NUMS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, couple: 2, pair: 2, few: 3, several: 5, handful: 5, many: 8, bunch: 8, tons: 12, loads: 12 };
  const SIZES = { tiny: 5, mini: 5, small: 7, petite: 6, medium: 11, big: 16, large: 16, lush: 16, full: 16, abundant: 17, grand: 18, overflowing: 20, huge: 22, giant: 22, massive: 22, enormous: 24 };

  const VASE_SHAPES = { bottle: 'bottle', tall: 'bottle', slim: 'bottle', jar: 'jar', mason: 'jar', urn: 'urn', greek: 'urn', antique: 'urn', cylinder: 'cylinder', straight: 'cylinder', round: 'bulb', bulb: 'bulb', flask: 'bulb', wrapped: 'wrap', wrap: 'wrap', handtied: 'wrap', paper: 'wrap', kraft: 'wrap', cone: 'wrap' };
  const VASE_MATS = { glass: 'glass', crystal: 'glass', transparent: 'glass', clear: 'glass', terracotta: 'terracotta', clay: 'terracotta', ceramic: 'ivory', porcelain: 'ivory', stone: 'sage' };
  const COLOR_VASE = { white: 'ivory', cream: 'ivory', red: 'terracotta', orange: 'terracotta', brown: 'terracotta', green: 'sage', sage: 'sage', blue: 'indigo', navy: 'indigo', pink: 'rose', blush: 'rose', black: 'onyx', gold: 'gold', golden: 'gold', yellow: 'gold' };

  /* moods: [type, colours, weight] */
  const PRESETS = {
    romantic:  { items: [['rose', ['red', 'pink'], 4], ['peony', ['pink', 'blush'], 2], ['babysbreath', ['white'], 2]] },
    wedding:   { items: [['rose', ['white', 'blush'], 3], ['peony', ['blush', 'white'], 3], ['babysbreath', ['white'], 2], ['eucalyptus', [], 1]] },
    spring:    { items: [['tulip', ['pink', 'yellow', 'white'], 4], ['sakura', ['blush', 'pink'], 3], ['daisy', ['white'], 2]] },
    summer:    { items: [['sunflower', ['yellow'], 4], ['daisy', ['white'], 2], ['poppy', ['red'], 2], ['lavender', ['purple'], 2]] },
    autumn:    { items: [['sunflower', ['gold', 'orange'], 3], ['dahlia', ['orange', 'burgundy', 'red'], 4], ['rose', ['orange', 'peach'], 2]] },
    wild:      { items: [['daisy', ['white', 'yellow'], 3], ['poppy', ['red', 'orange'], 3], ['lavender', ['purple'], 3], ['babysbreath', ['white'], 2]] },
    zen:       { items: [['lotus', ['pink', 'white'], 4], ['orchid', ['white'], 2], ['sakura', ['blush'], 2]] },
    tropical:  { items: [['orchid', ['magenta', 'purple', 'white'], 3], ['lily', ['orange', 'coral'], 3], ['dahlia', ['coral', 'yellow'], 2]] },
    elegant:   { items: [['orchid', ['white'], 3], ['rose', ['white', 'blush'], 3], ['peony', ['blush'], 2]] },
    japan:     { items: [['sakura', ['blush', 'pink', 'white'], 7], ['lotus', ['pink'], 1]] },
    night:     { items: [['dahlia', ['black', 'violet', 'burgundy'], 4], ['orchid', ['purple'], 2], ['lavender', ['violet'], 2], ['rose', ['black'], 2]] },
    sunset:    { items: [['dahlia', ['orange', 'red'], 3], ['rose', ['coral', 'peach'], 3], ['sunflower', ['gold'], 2], ['lily', ['orange'], 2], ['poppy', ['red'], 2]] },
    ocean:     { items: [['hydrangea', ['blue', 'skyblue'], 4], ['daisy', ['white'], 2], ['lavender', ['lilac'], 2]] },
    party:     { items: [['rose', [], 2], ['tulip', [], 2], ['daisy', [], 2], ['lily', [], 2], ['dahlia', [], 2], ['sunflower', [], 1]], palette: 'rainbow' },
    mother:    { items: [['peony', ['pink', 'blush'], 3], ['rose', ['pink', 'peach'], 3], ['tulip', ['pink', 'white'], 2], ['lily', ['blush'], 2]] },
  };
  const MOODWORDS = {
    romantic: 'romantic romance love valentine valentines anniversary passion date', wedding: 'wedding bridal bride bridesmaid ceremony', spring: 'spring easter fresh pastel springtime',
    summer: 'summer sunny sunshine happy cheerful joyful joy hot', autumn: 'autumn fall harvest cozy thanksgiving rustic', wild: 'wild wildflower meadow field cottage garden countryside prairie',
    zen: 'zen calm peaceful serene spa pond tranquil meditation relaxing relax', tropical: 'tropical exotic jungle hawaii hawaiian', elegant: 'elegant luxury luxurious classy chic sophisticated fancy minimalist',
    japan: 'japan japanese kyoto tokyo hanami', night: 'night midnight moon moonlit mystic mystical witchy gothic magical dark enchanted fairy', sunset: 'sunset sunrise fire fiery',
    ocean: 'ocean sea beach winter frost icy ice', party: 'birthday party celebration carnival festival', mother: 'mother mothers mom mum grandma gratitude thanks thank',
  };
  const MOODMAP = {};
  Object.entries(MOODWORDS).forEach(([m, ws]) => ws.split(' ').forEach(w => (MOODMAP[w] = m)));

  const WEIGHT = { focal: 3, mid: 2.2, spike: 1.6, filler: 1.8, foliage: 1 };

  /* ------------------------------------------------------------- parsing */
  function normalize(s) {
    s = s.toLowerCase().replace(/['’`]/g, '');
    s = s.replace(/baby ?s? ?-?breath/g, ' babysbreath ').replace(/cherry[ -]?blossoms?/g, ' sakura ').replace(/water[ -]?lil(y|ies)/g, ' waterlily ')
      .replace(/sun[ -]?flowers?/g, ' sunflower ').replace(/wild[ -]?flowers?/g, ' wildflower ').replace(/hand[ -]?tied/g, ' handtied ')
      .replace(/(no|without)( a)? vase/g, ' handtied ').replace(/(no|without) green(ery|s)?/g, ' nogreen ').replace(/hot[ -]?pink/g, ' hotpink ')
      .replace(/sky[ -]?blue/g, ' skyblue ').replace(/mothers? day/g, ' mother ').replace(/valentines? day/g, ' valentine ').replace(/&/g, ' and ');
    return s.replace(/,/g, ' , ').replace(/[^a-z0-9 ,]/g, ' ').split(/\s+/).filter(Boolean);
  }

  function parse(text) {
    const toks = normalize(text);
    const info = toks.map(t => ({ t, f: FW[t] || (t === GREENERY ? 'greenery' : null), c: CW[t] || null, n: /^\d+$/.test(t) ? parseInt(t, 10) : NUMS[t] || null, used: false, skip: false }));
    const spec = { items: [], global: [], size: null, vase: {}, noGreen: false, moods: [], matched: false };

    // modifiers + colours ("light pink", "deep red")
    for (let i = 0; i < info.length; i++) {
      if (MODS.has(info[i].t) && info[i + 1] && info[i + 1].c) {
        const nm = MODMAP[info[i].t + ' ' + info[i + 1].t];
        if (nm) info[i + 1].c = nm;
        info[i].skip = true;
      }
      if (info[i].t === 'nogreen') spec.noGreen = true;
    }
    // vase shape / material words
    const COLOR_VASE_BY_NAME = { white: 'ivory', cream: 'ivory', red: 'terracotta', orange: 'terracotta', green: 'sage', blue: 'indigo', skyblue: 'indigo', pink: 'rose', blush: 'rose', black: 'onyx', gold: 'gold', yellow: 'gold' };
    const isVaseWord = t => /^(vase|jar|bottle|urn|pot)$/.test(t || '');
    for (let i = 0; i < info.length; i++) {
      const t = info[i].t, n1 = (info[i + 1] || {}).t, n2 = (info[i + 2] || {}).t;
      if (['bottle', 'jar', 'mason', 'urn', 'cylinder', 'flask', 'bulb', 'wrapped', 'wrap', 'handtied', 'kraft', 'cone', 'greek', 'antique'].includes(t)) spec.vase.shape = VASE_SHAPES[t];
      if (['tall', 'slim'].includes(t) && (isVaseWord(n1) || isVaseWord(n2))) spec.vase.shape = 'bottle';
      if (['round', 'straight'].includes(t) && isVaseWord(n1)) spec.vase.shape = VASE_SHAPES[t];
      if (VASE_MATS[t] && t !== 'clear') spec.vase.mat = VASE_MATS[t];
      if (isVaseWord(n1) && info[i].c && COLOR_VASE_BY_NAME[info[i].c]) { spec.vase.mat = COLOR_VASE_BY_NAME[info[i].c]; info[i].used = true; }
    }
    // sizes
    info.forEach((x, i) => { if (SIZES[x.t] && !x.f) spec.size = SIZES[x.t]; });
    info.forEach((x, i) => {
      if (x.n && info[i + 1] && /^(flowers|blooms|stems|blossoms|florals)$/.test(info[i + 1].t)) { spec.size = clamp(x.n, 2, 30); x.used = true; }
    });
    // flowers with their colours and counts
    for (let fi = 0; fi < info.length; fi++) {
      const x = info[fi];
      if (!x.f) continue;
      const types = x.f === 'greenery' ? ['eucalyptus', 'fern'] : [x.f];
      let j = fi - 1; const colors = [];
      while (j >= 0 && fi - j <= 8) {
        const k = info[j];
        if (k.skip) { j--; continue; }
        if (k.c && !k.used) { colors.unshift(k.c); k.used = true; j--; continue; }
        if (k.t === 'and' || k.t === ',') {
          let m = j - 1;
          while (m >= 0 && (info[m].t === 'and' || info[m].t === ',' || info[m].skip)) m--;
          if (m >= 0 && info[m].c && !info[m].used) { j--; continue; }
        }
        break;
      }
      while (j >= 0 && (info[j].skip || info[j].t === 'of')) j--;
      let count = null;
      if (j >= 0 && info[j].n && !info[j].used) { count = info[j].n; info[j].used = true; }
      types.forEach(type => spec.items.push({ type, colors: colors.slice(), count: types.length > 1 ? null : count, explicit: true }));
    }
    // leftover colours / palette words → global
    info.forEach(x => { if (x.c && !x.used) spec.global.push(x.c); });
    info.forEach(x => { if (PALETTES[x.t] && !spec.global.length) spec.global.push(...PALETTES[x.t]); });
    info.forEach(x => { const m = MOODMAP[x.t]; if (m && !spec.moods.includes(m)) spec.moods.push(m); });
    if (info.some(x => x.t === 'wildflower')) spec.moods.includes('wild') || spec.moods.push('wild');
    spec.matched = spec.items.length > 0 || spec.moods.length > 0;
    spec.text = text;
    return spec;
  }

  /* ---------------------------------------------------------- expansion */
  function surpriseItems() {
    const key = pick(Object.keys(PRESETS));
    return { key, items: PRESETS[key].items.map(([type, colors, w]) => ({ type, colors: colors.slice(), count: null, w })) };
  }

  function expand(spec) {
    let items = spec.items.map(i => ({ ...i, w: WEIGHT[FLOWERS[i.type].role] }));
    let surprise = false, palette = null;
    if (!items.some(i => FLOWERS[i.type].role !== 'foliage')) {
      const fromMood = [];
      spec.moods.forEach(m => PRESETS[m].items.forEach(([type, colors, w]) => fromMood.push({ type, colors: colors.slice(), count: null, w, mood: true })));
      spec.moods.forEach(m => { if (PRESETS[m].palette) palette = PRESETS[m].palette; });
      if (fromMood.length) items = items.concat(fromMood);
      else { const s = surpriseItems(); items = items.concat(s.items.map(i => ({ ...i, mood: true }))); surprise = true; }
    }
    const globalColors = spec.global.length ? spec.global : palette ? PALETTES[palette] : [];
    const blooms = items.filter(i => FLOWERS[i.type].role !== 'foliage');
    const greens = items.filter(i => FLOWERS[i.type].role === 'foliage');

    // counts
    const explicitSum = blooms.reduce((s, i) => s + (i.count || 0), 0);
    const free = blooms.filter(i => !i.count);
    let N = spec.size || (free.length ? 11 : explicitSum);
    N = clamp(Math.max(N, explicitSum + free.length), 1, 30);
    if (surprise || (free.length && !spec.size && blooms.length === 1)) N = spec.size || 9;
    let remaining = N - explicitSum;
    if (free.length) {
      const tw = free.reduce((s, i) => s + (i.w || 2), 0);
      free.forEach(i => { i.count = Math.max(1, Math.floor((remaining * (i.w || 2)) / tw)); });
      let used = free.reduce((s, i) => s + i.count, 0);
      const order = free.slice().sort((a, b) => (b.w || 0) - (a.w || 0));
      let g = 0;
      while (used < remaining && g++ < 100) { order[g % order.length].count++; used++; }
      while (used > remaining && g++ < 200) { const t = order[g % order.length]; if (t.count > 1) { t.count--; used--; } }
    }
    // colours per bloom
    const list = [];
    blooms.forEach(i => {
      const def = FLOWERS[i.type];
      let cols = i.colors.length ? i.colors : [];
      if (!cols.length && globalColors.length && def.role !== 'filler') cols = globalColors;
      if (!cols.length) cols = shuffle(def.colors.slice()).slice(0, Math.min(def.colors.length, i.type === 'sunflower' ? 2 : 3));
      const start = Math.floor(Math.random() * cols.length);
      for (let n = 0; n < i.count; n++) list.push({ type: i.type, color: cols[(start + n) % cols.length] });
    });
    // greenery
    const nb = list.length;
    if (greens.length) {
      greens.forEach(g => {
        const n = g.count || 2, cols = g.colors.length ? g.colors : FLOWERS[g.type].colors;
        for (let k = 0; k < n; k++) list.push({ type: g.type, color: cols[k % cols.length] });
      });
    } else if (!spec.noGreen) {
      const ne = Math.max(1, Math.round(nb / 5)), nf = nb >= 9 ? 2 : 1;
      for (let k = 0; k < ne; k++) list.push({ type: 'eucalyptus', color: pick(['sage', 'sage', 'green']) });
      for (let k = 0; k < nf; k++) list.push({ type: 'fern', color: pick(['green', 'olive']) });
    }
    return { list, surprise, moods: spec.moods };
  }

  function summarize(list) {
    const map = new Map();
    list.forEach(s => { const k = s.type + '|' + s.color; map.set(k, (map.get(k) || 0) + 1); });
    return [...map.entries()].map(([k, n]) => { const [type, color] = k.split('|'); return { type, color, n }; })
      .sort((a, b) => ROLE_ORDER[FLOWERS[b.type].role] - ROLE_ORDER[FLOWERS[a.type].role] || b.n - a.n);
  }

  /* ------------------------------------------------------------- layout */
  function bounds(V) { return { top: 60, bottom: V.mouthY - 64 }; }

  function layout(list, V) {
    const nb = list.filter(i => FLOWERS[i.type].role !== 'foliage').length;
    const baseScale = clamp(1.36 - nb * 0.03, 0.66, 1.22);
    const { top, bottom } = bounds(V);
    const rho = clamp(0.5 + nb * 0.05, 0.62, 1);
    const rx = 395 * rho, ry = (bottom - top) * 0.5 * rho;
    const cx = 500, cy = bottom - ry * 0.86;
    const blooms = list.filter(i => FLOWERS[i.type].role !== 'foliage').map(i => ({ ...i }));
    const greens = list.filter(i => FLOWERS[i.type].role === 'foliage').map(i => ({ ...i }));
    shuffle(blooms);
    blooms.sort((a, b) => ROLE_ORDER[FLOWERS[b.type].role] - ROLE_ORDER[FLOWERS[a.type].role]); // focal first (inner)
    const pts = [];
    for (let i = 0; i < blooms.length; i++) {
      const rr = Math.sqrt((i + 0.5) / blooms.length), th = i * 2.39996 + 0.5;
      pts.push({ x: cx + rx * rr * Math.cos(th), y: Math.min(bottom, cy + ry * rr * Math.sin(th)), d: rr });
    }
    pts.sort((a, b) => a.d - b.d);
    const stems = blooms.map((b, i) => {
      const def = FLOWERS[b.type];
      const scale = baseScale * (0.88 + Math.random() * 0.24);
      return { type: b.type, color: b.color, x: pts[i].x, y: pts[i].y, scale, R: def.r * scale * (def.role === 'spike' ? 1.4 : def.role === 'filler' ? 0.8 : 1) };
    });
    for (let it = 0; it < 90; it++) {
      for (let i = 0; i < stems.length; i++) for (let j = i + 1; j < stems.length; j++) {
        const a = stems[i], b = stems[j];
        let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        const min = (a.R + b.R) * 0.8;
        if (d < min) {
          if (d < 0.01) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d = Math.hypot(dx, dy); }
          const p = (min - d) / 2; dx /= d; dy /= d;
          a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p;
        }
      }
      stems.forEach(s => {
        s.x += (cx - s.x) * 0.002; s.y += (cy - s.y) * 0.002;
        const m = s.R * 0.6 + 30;
        s.x = clamp(s.x, m, 1000 - m); s.y = clamp(s.y, top + s.R * 0.4, bottom - s.R * 0.25);
      });
    }
    greens.forEach((g, i) => {
      const def = FLOWERS[g.type], side = i % 2 ? 1 : -1, scale = baseScale * (0.95 + Math.random() * 0.25);
      stems.push({ type: g.type, color: g.color, scale, R: def.r * scale,
        x: cx + side * (rx * (0.5 + Math.random() * 0.3)), y: bottom - 70 - Math.random() * ry * 0.9 });
    });
    stems.forEach(s => { s.seed = Math.random(); });
    // draw order: foliage → fillers → spikes → mid → focal
    stems.sort((a, b) => ROLE_ORDER[FLOWERS[a.type].role] - ROLE_ORDER[FLOWERS[b.type].role] || Math.random() - 0.5);
    stems.forEach((s, i) => { s.t0 = 0.1 + i * 0.16 + Math.random() * 0.08; delete s.R; });
    return stems;
  }

  /* best free spot for a quick-added flower */
  function bestSpot(def, scale, existing, V) {
    const { top, bottom } = bounds(V);
    const R = def.r * scale;
    let best = null, bd = -1;
    for (let k = 0; k < 70; k++) {
      const x = 500 + (Math.random() - 0.5) * 560, y = top + R * 0.5 + Math.random() * (bottom - top - R);
      let md = 1e9;
      existing.forEach(s => { const d = Math.hypot((s._hx != null ? s._hx : s.x) - x, (s._hy != null ? s._hy : s.y) - y) - (s._hr || 60) * 0.5; if (d < md) md = d; });
      md -= Math.hypot(x - 500, (y - (top + bottom) / 2) * 0.8) * 0.12;
      if (md > bd) { bd = md; best = { x, y }; }
    }
    return best;
  }

  const EXAMPLES = [
    'a lush bouquet of red roses and white lilies with baby\'s breath',
    'spring tulips in pastel pink and yellow with cherry blossoms',
    'nine lilies in pink, red, white, orange and purple',
    'wild meadow flowers with daisies, poppies and lavender',
    'big sunflower bouquet in a terracotta vase',
    'moonlit purple orchids and lavender',
    'rainbow birthday bouquet',
    'elegant white peonies and eucalyptus, hand-tied',
    'a dozen blush roses in a tall glass bottle',
    'japanese zen lotus and cherry blossom',
    'blue hydrangeas with white daisies',
    'sunset dahlias, coral roses and golden sunflowers',
  ];

  G.Bloomer = { parse, expand, summarize, layout, bestSpot, EXAMPLES, surpriseItems, bounds, normalize };
})(window);
