/* Odd Acre: ink density, packet shelf, variety plates, sowing calendar.
   No dependencies. Everything degrades: without JS the shelf and copy still read. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- feature check ---------- */
  var canInk = window.CSS && CSS.supports &&
    CSS.supports('mix-blend-mode', 'multiply') && CSS.supports('filter', 'contrast(2)');
  if (!canInk) root.classList.add('no-ink');

  /* ---------- varieties ---------- */
  var VARIETIES = {
    tomato: {
      name: 'Marglobe Tomato', latin: 'Solanum lycopersicum',
      tag: 'The tomato your grandfather swore by.',
      facts: [['Sow', 'Indoors, 6 to 8 weeks before the last frost'], ['Depth', '6mm'], ['Spacing', '60cm'], ['Days', '80'], ['Seeds per packet', 'About 40']],
      notes: [
        'Marglobe was bred in 1917 to beat wilt, and it still sets fruit in a cold, wet June. Pinch nothing. Stake it and let it sprawl.',
        'Pick when the shoulders are fully red, because the green ring around the stem is flavour you won\u2019t get from a shop tomato. Save seed by scooping a ripe fruit into a jar for three days, rinsing, and drying the seeds on a plate.'
      ],
      says: 'Our Marglobe has been saved in the same three rows since 2011.',
      cal: [0, 1, 3, 3, 1, 0, 0, 0, 0, 0, 0, 0]
    },
    bean: {
      name: 'Cherokee Trail Bean', latin: 'Phaseolus vulgaris',
      tag: 'A climbing bean with a long walk behind it.',
      facts: [['Sow', 'Outdoors, once the soil is warm and frost has passed'], ['Depth', '3cm'], ['Spacing', '15cm at the foot of a pole'], ['Days', '65'], ['Seeds per packet', 'About 30']],
      notes: [
        'Cherokee Trail came west in the 1800s, and its black seeds still crop well in a short summer. Give it a pole at least two metres tall.',
        'Pick pods young and thin for the plate, or leave them on the vine until they rattle and shell the dry beans for winter. Save seed from the first pods that fill, not the last.'
      ],
      says: 'The vines on our fence ran to three metres last August.',
      cal: [0, 0, 0, 0, 2, 3, 1, 0, 0, 0, 0, 0]
    },
    beet: {
      name: 'Bull\u2019s Blood Beet', latin: 'Beta vulgaris',
      tag: 'Dark leaves for the salad, roots for the oven.',
      facts: [['Sow', 'Outdoors, March to July'], ['Depth', '1.5cm'], ['Spacing', '10cm'], ['Days', '55'], ['Seeds per packet', 'About 120']],
      notes: [
        'Each beet seed is a small cork holding several seedlings, so thin early and eat the thinnings. The leaves are deep maroon and sweet when young.',
        'Roots stay tender up to the size of a tennis ball. Water evenly, because a dry spell followed by rain splits the skin.'
      ],
      says: 'Pull a few leaves from each plant and the root still sizes up.',
      cal: [0, 0, 1, 2, 3, 3, 2, 1, 0, 0, 0, 0]
    },
    sunflower: {
      name: 'Mammoth Grey Sunflower', latin: 'Helianthus annuus',
      tag: 'Four metres of grey-striped seed, and the birds know it.',
      facts: [['Sow', 'In pots in April, or outdoors after frost'], ['Depth', '2cm'], ['Spacing', '45cm'], ['Days', '90'], ['Seeds per packet', 'About 25']],
      notes: [
        'Mammoth Grey grows one stem with a head wider than a dinner plate. Stake it early and plant it on the north side of the plot so it does not shade the beds.',
        'Cover ripening heads with a paper bag when the back turns brown. Hang the cut heads in a dry shed for three weeks before rubbing out the seed.'
      ],
      says: 'We leave the last row standing for the goldfinches.',
      cal: [0, 0, 0, 2, 3, 1, 0, 0, 0, 0, 0, 0]
    },
    squash: {
      name: 'Crown Prince Squash', latin: 'Cucurbita maxima',
      tag: 'A blue-grey squash that keeps until March.',
      facts: [['Sow', 'In pots in April, plant out in late May'], ['Depth', '2.5cm'], ['Spacing', '120cm'], ['Days', '110'], ['Seeds per packet', 'About 12']],
      notes: [
        'Crown Prince ripens late, so start it indoors and give it the warmest corner of the plot. One vine carries three or four fruit.',
        'Cure the harvested squash in the sun for ten days, until the skin rings when tapped. Stored cool and dry, the orange flesh sweetens right through winter.'
      ],
      says: 'Cured and tapped, ours were still good at Easter.',
      cal: [0, 0, 0, 3, 3, 1, 0, 0, 0, 0, 0, 0]
    },
    carrot: {
      name: 'Chantenay Red Core Carrot', latin: 'Daucus carota',
      tag: 'Short, stout, and happy in heavy ground.',
      facts: [['Sow', 'Outdoors, March to July'], ['Depth', '1cm'], ['Spacing', '5cm'], ['Days', '70'], ['Seeds per packet', 'About 300']],
      notes: [
        'Chantenay is the carrot for clay and stones, because it stays short and broad instead of forking. Sow thinly in a drill, cover with fine soil and keep it damp until the seedlings show.',
        'Thin on a damp evening to keep carrot fly away. Pull when the shoulders are as wide as a thumb.'
      ],
      says: 'We sow a pinch every three weeks from March.',
      cal: [0, 0, 2, 3, 3, 3, 2, 0, 0, 0, 0, 0]
    },
    kale: {
      name: 'Lacinato Kale', latin: 'Brassica oleracea',
      tag: 'Dark, blistered leaves that get sweeter after frost.',
      facts: [['Sow', 'In modules or outdoors, April to June'], ['Depth', '1cm'], ['Spacing', '45cm'], ['Days', '60'], ['Seeds per packet', 'About 80']],
      notes: [
        'Lacinato, or black Tuscan kale, carries narrow, puckered leaves on a stem that stands upright for two seasons. Pick from the bottom and leave the crown.',
        'Frost turns starch to sugar, so the best leaves come in December. Cover the row with fleece to keep the pigeons off.'
      ],
      says: 'The row by the gate has been picked since October.',
      cal: [0, 0, 0, 1, 3, 3, 2, 0, 0, 0, 0, 0]
    },
    nasturtium: {
      name: 'Tall Nasturtium', latin: 'Tropaeolum majus',
      tag: 'It climbs the fence, feeds the salad and takes the blackfly.',
      facts: [['Sow', 'Outdoors, after the last frost'], ['Depth', '2cm'], ['Spacing', '30cm'], ['Days', '55'], ['Seeds per packet', 'About 25']],
      notes: [
        'Tall Nasturtium scrambles up two metres of netting and flowers until the first hard frost. Poor soil suits it best, because rich ground gives leaves and few flowers.',
        'Eat the petals and the peppery leaves. Soak the seed overnight before sowing, and collect it when the pods turn from green to papery.'
      ],
      says: 'Plant it beside the beans. The blackfly go for it first.',
      cal: [0, 0, 0, 1, 3, 3, 0, 0, 0, 0, 0, 0]
    }
  };
  var ORDER = ['tomato', 'bean', 'beet', 'sunflower', 'squash', 'carrot', 'kale', 'nasturtium'];

  /* ---------- build ink layers from the tone sprite ---------- */
  var LAYERS = [['s', 'var(--spot)', 75], ['g', 'var(--leaf)', 15], ['r', 'var(--tomato)', 45]];
  function buildArt(el, slug, fit) {
    el.innerHTML = LAYERS.map(function (l) {
      return '<div class="ink-layer is-' + l[0] + '" style="--c:' + l[1] + ';--ang:' + l[2] + 'deg">' +
        '<div class="ink"><svg class="tone" viewBox="0 0 240 200" preserveAspectRatio="xMidYMid ' + (fit || 'slice') + '" aria-hidden="true" focusable="false"><use href="#' + slug + '-' + l[0] + '"/></svg></div>' +
        '<i class="tint"></i></div>';
    }).join('');
  }
  $$('[data-art]').forEach(function (el) { buildArt(el, el.getAttribute('data-art'), el.getAttribute('data-fit')); });

  /* ---------- ink density ---------- */
  var gauges = $$('[data-gauge]');
  var density = 34;
  try { var saved = localStorage.getItem('oddacre-density'); if (saved !== null && !isNaN(+saved)) density = Math.max(0, Math.min(100, +saved)); } catch (e) { /* storage off */ }
  var pending = false;

  function describe(v) {
    var cell = 4 + v * 0.18;
    var lpi = Math.round(344 / cell);
    var word = v < 15 ? 'Very fine' : v < 45 ? 'Fine' : v < 70 ? 'Medium' : v < 90 ? 'Coarse' : 'Very coarse';
    return word + ', ' + lpi + ' lpi';
  }
  function paint() {
    pending = false;
    root.style.setProperty('--density', density);
    var text = describe(density);
    gauges.forEach(function (g) {
      var input = $('input', g), out = $('[data-read]', g);
      if (+input.value !== density) input.value = density;
      input.setAttribute('aria-valuetext', text);
      out.textContent = text;
    });
  }
  function setDensity(v) {
    density = +v;
    if (!pending) { pending = true; requestAnimationFrame(paint); }
    try { localStorage.setItem('oddacre-density', String(density)); } catch (e) { /* ignore */ }
  }
  gauges.forEach(function (g) {
    var input = $('input', g);
    if (!canInk) {
      g.setAttribute('aria-disabled', 'true'); input.disabled = true;
      $('.gauge__label', g).textContent = 'Ink density (not available in this browser)';
    }
    input.addEventListener('input', function () { setDensity(input.value); });
  });
  paint();

  /* touch: press and hold fills the picture in (CSS :active covers most, this covers long holds) */
  function pressable(el) {
    el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') el.classList.add('is-pressed'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { el.addEventListener(t, function () { el.classList.remove('is-pressed'); }); });
  }
  $$('.packet').forEach(pressable);
  pressable($('#plate-art'));

  /* ---------- cart ---------- */
  var cart = 0;
  try { cart = +(sessionStorage.getItem('oddacre-cart') || 0) || 0; } catch (e) { /* ignore */ }
  var live = $('#live');
  function paintCart() { $$('[data-cart]').forEach(function (a) { a.textContent = 'Cart (' + cart + ')'; }); }
  function addToCart(label, btn, done) {
    cart += 1; paintCart();
    try { sessionStorage.setItem('oddacre-cart', String(cart)); } catch (e) { /* ignore */ }
    live.textContent = label + ' added. Cart has ' + cart + (cart === 1 ? ' item.' : ' items.');
    var old = btn.textContent; btn.textContent = done;
    setTimeout(function () { btn.textContent = old; }, 2200);
  }
  paintCart();
  $('#start-box').addEventListener('click', function (e) { addToCart('Subscription box', e.currentTarget, 'Box added'); });
  $('#plate-add').addEventListener('click', function (e) { addToCart($('#plate-title').textContent, e.currentTarget, 'Added to your box'); });

  /* ---------- menu dialog ---------- */
  var menu = $('#menu');
  $('#menu-open').addEventListener('click', function () { if (!menu.open) menu.showModal(); });
  $('#menu-close').addEventListener('click', function () { menu.close(); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { menu.close(); }); });
  window.addEventListener('resize', function () { if (menu.open && window.innerWidth > 820) menu.close(); });

  /* ---------- shelf rail ---------- */
  var rail = $('#rail');
  function step(dir) {
    var item = $('.rail__item', rail);
    var w = item ? item.getBoundingClientRect().width : 300;
    rail.scrollBy({ left: dir * w * 2, behavior: reduced.matches ? 'auto' : 'smooth' });
  }
  $('#rail-prev').addEventListener('click', function () { step(-1); });
  $('#rail-next').addEventListener('click', function () { step(1); });

  /* ---------- variety plate ---------- */
  var plate = $('#plate'), plateArt = $('#plate-art');
  var opener = null, pushed = false, current = null;

  function fill(slug) {
    var v = VARIETIES[slug];
    plate.className = 'plate v-' + slug;
    buildArt(plateArt, slug, 'meet');
    plateArt.setAttribute('aria-label', v.name + ', a two-ink halftone plate. Hover, focus or press to fill the dots in.');
    $('#plate-title').textContent = v.name;
    $('#plate-latin').textContent = v.latin;
    $('#plate-tag').textContent = v.tag;
    $('#plate-facts').innerHTML = v.facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('');
    $('#plate-notes').innerHTML = v.notes.map(function (n) { return '<p>' + n + '</p>'; }).join('');
    $('#plate-says').textContent = v.says;
    $('.plate__caption', plate).scrollTop = 0; plate.scrollTop = 0;
    current = slug;
  }

  function openPlate(slug, from) {
    if (!VARIETIES[slug]) return;
    var useVT = !!(document.startViewTransition && from && !reduced.matches);
    var fromArt = from ? $('.packet__art', from) : null;
    var name = 'packet-' + slug;
    var show = function () {
      if (fromArt) fromArt.style.viewTransitionName = '';
      fill(slug);
      if (!plate.open) plate.showModal();
      if (!reduced.matches) {
        plate.classList.add('is-opening');
        setTimeout(function () { plate.classList.remove('is-opening'); }, 800);
      }
      if (useVT) plateArt.style.viewTransitionName = name;
      $('#plate-close').focus({ preventScroll: true });
    };
    if (useVT) {
      fromArt.style.viewTransitionName = name;
      var vt = document.startViewTransition(show);
      vt.finished.then(function () { plateArt.style.viewTransitionName = ''; }, function () { plateArt.style.viewTransitionName = ''; });
    } else {
      show();
    }
  }

  function closePlate() {
    if (!plate.open) return;
    var from = opener && document.body.contains(opener) ? opener : null;
    var fromArt = from ? $('.packet__art', from) : null;
    var name = 'packet-' + current;
    var useVT = !!(document.startViewTransition && fromArt && !reduced.matches);
    var hide = function () {
      plateArt.style.viewTransitionName = '';
      plate.close();
      if (useVT) fromArt.style.viewTransitionName = name;
      if (from) { from.focus({ preventScroll: true }); }
      else { var s = $('#shelf'); if (s) s.focus({ preventScroll: true }); }
    };
    if (useVT) {
      plateArt.style.viewTransitionName = name;
      var vt = document.startViewTransition(hide);
      vt.finished.then(function () { fromArt.style.viewTransitionName = ''; }, function () { fromArt.style.viewTransitionName = ''; });
    } else {
      hide();
    }
    opener = null; current = null; pushed = false;
  }

  function requestClose() {
    if (pushed) { pushed = false; history.back(); }
    else { history.replaceState(null, '', '#shelf'); closePlate(); }
  }

  function route() {
    var m = /^#\/variety\/([a-z]+)$/.exec(location.hash);
    if (m && VARIETIES[m[1]]) { if (!plate.open || current !== m[1]) openPlate(m[1], opener); }
    else if (plate.open) closePlate();
  }

  $$('a.packet').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      opener = a; pushed = true;
      history.pushState(null, '', a.getAttribute('href'));
      openPlate(a.getAttribute('data-variety'), a);
    });
  });
  $('#plate-close').addEventListener('click', requestClose);
  plate.addEventListener('cancel', function (e) { e.preventDefault(); requestClose(); });
  window.addEventListener('popstate', route);
  window.addEventListener('hashchange', route);
  if (/^#\/variety\//.test(location.hash)) route();

  /* ---------- sowing calendar ---------- */
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WORDS = ['Not a sowing month', 'Fair window', 'Good window', 'Best window'];
  var table = $('#cal-table');
  var html = '<caption class="sr-only">Sowing windows by month for each variety. Bigger dots mean a better window.</caption><thead><tr><th scope="col" class="sr-only">Variety</th>' +
    MONTHS.map(function (m) { return '<th scope="col">' + m + '</th>'; }).join('') + '</tr></thead><tbody>';
  ORDER.forEach(function (slug) {
    var v = VARIETIES[slug];
    html += '<tr><th scope="row">' + v.name + '</th>' + v.cal.map(function (q) {
      return '<td><span class="' + (q ? '' : 'is-closed') + '" style="--q:' + (q / 3).toFixed(2) + '"><span class="sr-only">' + WORDS[q] + '</span></span></td>';
    }).join('') + '</tr>';
  });
  table.innerHTML = html + '</tbody>';

  /* ---------- newsletter ---------- */
  var form = $('#news'), email = $('#news-email'), msg = $('#news-msg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = email.value.trim() !== '' && email.checkValidity();
    msg.classList.toggle('is-error', !ok);
    email.setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (!ok) { msg.textContent = 'That email address looks incomplete. Check it and try again.'; email.focus(); return; }
    msg.textContent = 'Done. We will post a card when the frost date moves.';
    form.reset();
  });
})();
