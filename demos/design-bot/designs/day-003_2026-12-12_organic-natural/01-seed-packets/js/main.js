/* Hollin Lane Seed Library
   Menu tray, packet filter, the packet unfold, and the planting sheet whose ink drawing
   is drawn by scroll position (--p on the track, 0 to 1). Plain JavaScript, no libraries. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var motion = !reduce;

  /* ---------- plant content ---------- */
  var STAGES = ['Seed', 'Sprout', 'Seedling', 'Flower and fruit', 'Seed saved'];

  var PLANTS = {
    tomato: {
      arch: 'tomato', title: 'Hollin Red. A tomato that forgives you.',
      lede: `Saved on Hollin Lane since 1961 by a retired signalman who didn't believe in feeding them. Fat, ribbed, a little lopsided, and sweeter than anything in a shop.`,
      when: ['0', '8', '28', '70-85', '95'], days: [0, 8, 28, 78, 95],
      tips: [
        'Sow 5 mm deep in a pot of seed compost. Keep it at 18-21 °C. Label it, because you will forget.',
        `Two seed leaves, a pale root. Don't water from above. Let the tray drink from below.`,
        'First true leaves, which smell like tomatoes. Pot on, burying the stem to the first leaf.',
        'Pinch the side shoots. Yellow flowers on the truss, then green fruit, then red. Harvest when it gives under your thumb.',
        `Scoop the seed from your best fruit. Ferment three days in a jar, rinse, dry on a plate, and write the name on the envelope. That's the return.`
      ],
      facts: [['Sow depth', '5 mm'], ['Spacing', '45 cm'], ['Height', '1.6 m'], ['Sun', 'Full']],
      holds: 'About 30 seeds', by: 'A retired signalman, 1961'
    },
    runner: {
      arch: 'climber', seed: ['kidney', 17, 10], dep: '4 cm', rootDepth: 130, tall: 130,
      title: 'Ash Lane. A bean that climbs anything.',
      lede: 'Saved along the allotment fence since the 1970s. Scarlet flowers, long rough pods, and a heavy crop if you keep picking.',
      when: ['0', '10', '30', '55-70', '100'], days: [0, 10, 30, 65, 100],
      tips: [
        'Sow 4 cm deep, one seed to a pot, after the last frost. Slugs love the seedlings, so keep them under cover.',
        `A hooked stem pushes up first, then the seed leaves. Don't move the pot into full sun yet.`,
        'Twining shoots find a cane within a day. Set 2 m canes in a wigwam and tie the first stem in.',
        'Scarlet flowers, then pods. Pick them at pencil width and the plant keeps going.',
        'Leave the last pods to go papery on the vine. Shell the beans, dry them a fortnight, and write the name on the envelope.'
      ],
      facts: [['Sow depth', '4 cm'], ['Spacing', '20 cm'], ['Height', '2.5 m'], ['Sun', 'Full']],
      holds: '12 beans', by: 'The allotment society, 1970s'
    },
    calendula: {
      arch: 'flower', seed: ['oval', 9, 14], dep: '1 cm', rootDepth: 110, tall: 190,
      head: { n: 14, r0: 14, L: 34, w: 9 },
      title: 'Marrow Cottage. A calendula that sows itself.',
      lede: 'Grown by the cottage door since 1984. Orange daisies from June until frost, and every spent head is a ring of curled seeds.',
      when: ['0', '7', '21', '55', '90'], days: [0, 7, 21, 55, 90],
      tips: [
        'Sow 1 cm deep in the border or in pots on a windowsill. Seeds need darkness to germinate.',
        `Seed leaves are long and spoon-shaped. Thin to the strongest, one every hand's width.`,
        'Sticky, slightly scented true leaves. Pinch out the tip to make it branch.',
        'Deadhead and it flowers harder. Pick the petals for salads if you like.',
        'Let a few heads brown and curl. Rub out the seeds, dry them on paper for a week, and label them.'
      ],
      facts: [['Sow depth', '1 cm'], ['Spacing', '25 cm'], ['Height', '60 cm'], ['Sun', 'Full or part']],
      holds: 'About 40 seeds', by: 'The Marrow Cottage garden, 1984'
    },
    beetroot: {
      arch: 'root', seed: ['round', 9, 9], dep: '2 cm', rootDepth: 120, leafL: 120, leafW: 22,
      bulb: { bw: 46, len: 130, cls: 'fruit' },
      title: 'Dunmore. A beetroot with a round, dark shoulder.',
      lede: 'A deep red globe that keeps well in a box of sand. It is biennial, so saving seed takes a second year and some patience.',
      when: ['0', '10', '30', '70', '430'], days: [0, 10, 30, 70, 430],
      tips: [
        'Sow 2 cm deep where it will grow. Each seed is really a cluster, so expect two or three seedlings.',
        'Red-veined seed leaves. Thin to one per spot, and eat the thinnings.',
        `A rosette of glossy leaves. Water steadily so the roots don't split.`,
        'Roots swell to the size of a tennis ball. Lift at golf ball to cricket ball size, twisting off the leaves.',
        'Replant your best roots in spring. They send up a tall stalk, and the seed clusters rub off in autumn.'
      ],
      facts: [['Sow depth', '2 cm'], ['Spacing', '10 cm'], ['Height', '40 cm'], ['Sun', 'Full or part']],
      holds: 'About 50 clusters', by: 'A Dunmore smallholder, 1990'
    },
    lettuce: {
      arch: 'rosette', seed: ['oval', 6, 11], dep: '5 mm', rootDepth: 100, leafL: 90, leafW: 40,
      title: 'Old Pond. A lettuce that waits for you.',
      lede: 'A loose, frilly leaf lettuce first saved from the pond-side plots. It bolts slowly, so you get a few extra weeks of cutting.',
      when: ['0', '5', '21', '50', '100'], days: [0, 5, 21, 50, 100],
      tips: [
        'Sow thinly and barely cover, about 5 mm. Light helps germination.',
        'Two oval seed leaves. Keep the compost damp, not wet.',
        'True leaves are frilled. Thin to 20 cm apart and cut the outer leaves first.',
        'Cut outer leaves for weeks. When the centre rises into a stalk, let your best plant go.',
        'Fluffy white seed heads, like small dandelion clocks. Shake them into a paper bag and dry for a week.'
      ],
      facts: [['Sow depth', '5 mm'], ['Spacing', '20 cm'], ['Height', '30 cm'], ['Sun', 'Part']],
      holds: 'About 200 seeds', by: 'The pond-side plots, 1998'
    },
    sweetpea: {
      arch: 'climber', seed: ['round', 10, 10], dep: '1 cm', rootDepth: 110, tall: 150,
      title: 'Penny Bridge. A sweet pea that smells of June.',
      lede: 'Maroon and violet, with a scent that fills a room from one jam jar. Picked often, it flowers for months.',
      when: ['0', '12', '35', '90-110', '150'], days: [0, 12, 35, 100, 150],
      tips: [
        'Soak the seed overnight. Sow 1 cm deep, two to a deep pot, and keep it cool.',
        'A pale shoot, then a pair of tiny leaves. Pinch out the tip at two pairs to make it bush.',
        'Tendrils start reaching. Give it twiggy sticks or string to climb.',
        'Pick every few days. A flower left to set seed tells the plant it is finished.',
        'Let the last pods turn brown and rattle. Shell into an envelope, dry for a week, and write the colour on it.'
      ],
      facts: [['Sow depth', '1 cm'], ['Spacing', '15 cm'], ['Height', '1.8 m'], ['Sun', 'Full']],
      holds: 'About 20 seeds', by: 'The Penny Bridge toll cottage'
    },
    kale: {
      arch: 'rosette', seed: ['round', 9, 9], dep: '1 cm', rootDepth: 120, leafL: 135, leafW: 34,
      title: 'Kettle Green. A kale that survives the winter.',
      lede: 'Dark, crinkled leaves that sweeten after frost. Cut from the bottom and the plant keeps producing until spring.',
      when: ['0', '6', '25', '75', '300'], days: [0, 6, 25, 75, 300],
      tips: [
        'Sow 1 cm deep in modules. Plant out when the roots hold the compost together.',
        'Fat seed leaves on a short stem. Keep slugs and pigeons off.',
        'Plant 45 cm apart and firm the soil. Kale likes a tight root.',
        'Pick leaves from the bottom up. In its second spring it sends up yellow flowers.',
        'Let the pods dry brown on the stalk. Shake them into a bag, sift, and label it.'
      ],
      facts: [['Sow depth', '1 cm'], ['Spacing', '45 cm'], ['Height', '80 cm'], ['Sun', 'Full or part']],
      holds: 'About 60 seeds', by: 'The kettle works canteen garden'
    },
    carrot: {
      arch: 'root', seed: ['oval', 6, 11], dep: '1 cm', rootDepth: 150, leafL: 110, leafW: 14,
      bulb: { bw: 24, len: 215, cls: 'fruit root' },
      title: 'Orchard Gate. A carrot that likes a sandy row.',
      lede: 'Short, sweet and a little crooked. Sow thinly in loose soil and it forgives a dry week better than most.',
      when: ['0', '14', '40', '90', '400'], days: [0, 14, 40, 90, 400],
      tips: [
        'Sow thinly, 1 cm deep, in a drill. Water the drill first, then sow.',
        'Thread-thin shoots. Thin to 5 cm only on a still evening, so the scent does not draw carrot fly.',
        'Feathery leaves. Keep weeds out and the soil from drying hard.',
        'Pull when the shoulder is a finger wide. Leave your best roots in the ground.',
        'In the second year they flower in white lacy heads. Cut when the seed turns brown and dry them upside down in a bag.'
      ],
      facts: [['Sow depth', '1 cm'], ['Spacing', '5 cm'], ['Height', '30 cm'], ['Sun', 'Full']],
      holds: 'About 300 seeds', by: 'The Orchard Gate smallholding'
    },
    pea: {
      arch: 'climber', seed: ['round', 11, 11], dep: '4 cm', rootDepth: 110, tall: 170,
      title: 'Blackthorn Gate. A pea you eat standing up.',
      lede: `Tall, with pale flowers and pods that rarely make it to the kitchen. A few left on the vine make next year's seed.`,
      when: ['0', '10', '28', '55', '95'], days: [0, 10, 28, 55, 95],
      tips: [
        'Sow 4 cm deep along a drill, 5 cm apart. Mice like them, so cover the row.',
        'Curled shoots push up. Push in twiggy sticks now, before they flop.',
        'Tendrils grab the sticks. Water at the roots, never over the flowers.',
        'Pale flowers, then pods. Pick young and eat raw. Leave a few for seed.',
        'Leave the last pods until they rattle. Shell, dry on a tray for two weeks, and write the name.'
      ],
      facts: [['Sow depth', '4 cm'], ['Spacing', '5 cm'], ['Height', '1.5 m'], ['Sun', 'Full']],
      holds: 'About 40 peas', by: 'The Blackthorn Gate allotments'
    },
    sunflower: {
      arch: 'flower', seed: ['oval', 10, 17], dep: '2 cm', rootDepth: 140, tall: 110,
      head: { n: 18, r0: 32, L: 52, w: 12 },
      title: 'Sunday Market. A sunflower taller than the shed.',
      lede: 'A single huge head on a thick stem, with grey-striped seed. Birds will find it first unless you cover the head with a paper bag.',
      when: ['0', '7', '30', '75-90', '130'], days: [0, 7, 30, 85, 130],
      tips: [
        'Sow 2 cm deep, one seed to a pot, indoors in April.',
        'A thick pale stem and two broad seed leaves. Harden off before planting out.',
        'It grows a hand a week. Stake it early with a cane and soft string.',
        'One huge head, then a ring of yellow rays. Bees work it all day.',
        'When the back of the head turns brown, cut it with a long stem and hang it up. Rub out the seed by hand.'
      ],
      facts: [['Sow depth', '2 cm'], ['Spacing', '45 cm'], ['Height', '2.4 m'], ['Sun', 'Full']],
      holds: 'About 15 seeds', by: 'The Sunday market stallholders'
    },
    borage: {
      arch: 'flower', seed: ['oval', 9, 12], dep: '1 cm', rootDepth: 110, tall: 180,
      head: { n: 5, r0: 8, L: 32, w: 11 },
      title: 'Tallow. A borage the bees queue for.',
      lede: 'Star-shaped blue flowers, bristly leaves that taste of cucumber, and seed that scatters itself if you let it.',
      when: ['0', '8', '25', '55', '85'], days: [0, 8, 25, 55, 85],
      tips: [
        'Sow 1 cm deep where it will grow. It hates being moved.',
        'Hairy seed leaves, oval and rough. Thin to one plant every 40 cm.',
        'Bristly leaves that taste of cucumber. Wear gloves if the hairs bother you.',
        'Blue stars hang their heads. The bees will find them in minutes.',
        'Black seed drops from the dry flower. Catch it in a paper cup held underneath, and write the name.'
      ],
      facts: [['Sow depth', '1 cm'], ['Spacing', '40 cm'], ['Height', '80 cm'], ['Sun', 'Full']],
      holds: 'About 30 seeds', by: 'A Tallow Lane beekeeper'
    },
    parsnip: {
      arch: 'root', seed: ['oval', 7, 12], dep: '1.5 cm', rootDepth: 150, leafL: 130, leafW: 20,
      bulb: { bw: 30, len: 210, cls: 'fruit root' },
      title: 'Millstone. A parsnip that sweetens after frost.',
      lede: 'Long, pale and slow. Sow fresh seed every year, because parsnip seed does not keep.',
      when: ['0', '21', '50', '120', '420'], days: [0, 21, 50, 120, 420],
      tips: [
        'Sow fresh seed 1.5 cm deep in a drill, three seeds to a station. Be patient.',
        'Germination takes three weeks. Mark the row so you do not hoe it away.',
        'Fern-like leaves. Thin to the strongest and keep the soil moist.',
        'Sweetest after the first frost. Lift with a fork and leave the best in place.',
        'In the second summer it flowers in yellow umbels. Cut when the seed is straw brown and dry the heads in a bag.'
      ],
      facts: [['Sow depth', '1.5 cm'], ['Spacing', '15 cm'], ['Height', '1.5 m'], ['Sun', 'Full']],
      holds: 'About 80 seeds', by: 'The old millstone cottages'
    }
  };

  /* ---------- drawing generator (every plant except the hand-drawn tomato) ---------- */
  function mul(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function f(v) { return Math.round(v * 10) / 10; }
  function pt(x, y) { return f(x) + ' ' + f(y); }
  function bez(a, b, c, d, t) {
    var u = 1 - t;
    return [
      u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
      u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]
    ];
  }
  function leaf(x, y, a, L, w) {
    var c = Math.cos(a), s = Math.sin(a);
    function q(u, v) { return pt(x + u * c - v * s, y + u * s + v * c); }
    return 'M' + pt(x, y) + 'C' + q(L * .25, -w) + ' ' + q(L * .7, -w * 1.1) + ' ' + q(L, 0) +
      'C' + q(L * .7, w * 1.1) + ' ' + q(L * .25, w) + ' ' + pt(x, y) +
      'M' + pt(x, y) + 'L' + q(L * .92, 0);
  }
  function circle(x, y, r) {
    return 'M' + pt(x - r, y) + 'a' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(2 * r) + ' 0a' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(-2 * r) + ' 0z';
  }
  function seg(xAt, y0, y1) {
    var k = y1 - y0;
    return 'M' + pt(xAt(y0), y0) + 'C' + pt(xAt(y0 + k * .33), y0 + k * .33) + ' ' + pt(xAt(y0 + k * .66), y0 + k * .66) + ' ' + pt(xAt(y1), y1);
  }
  function tendril(x, y, side) {
    var d = side ? 1 : -1;
    return 'M' + pt(x, y) + 'c' + pt(d * 14, -8) + ' ' + pt(d * 30, 2) + ' ' + pt(d * 22, 14) + 'c' + pt(-d * 6, 8) + ' ' + pt(-d * 18, 2) + ' ' + pt(-d * 12, -6);
  }
  function roots(R, depth, n, spread, y0) {
    var a = [290, y0], b = [282 + R() * 16, y0 + depth * .3], c = [298 - R() * 16, y0 + depth * .65], d = [286 + R() * 10, y0 + depth];
    var out = ['M' + pt(a[0], a[1]) + 'C' + pt(b[0], b[1]) + ' ' + pt(c[0], c[1]) + ' ' + pt(d[0], d[1])];
    for (var i = 0; i < n; i++) {
      var t = .18 + .7 * (i + .5) / n, p = bez(a, b, c, d, t), dir = i % 2 ? 1 : -1, L = spread * (.55 + R() * .45);
      out.push('M' + pt(p[0], p[1]) + 'C' + pt(p[0] + dir * L * .35, p[1] + 4) + ' ' + pt(p[0] + dir * L * .8, p[1] + L * .2) + ' ' + pt(p[0] + dir * L, p[1] + L * .6));
    }
    return out;
  }
  var FLOWER = 'M0 0C-7 -5 -6 -12 0 -15C6 -12 7 -5 0 0M0 0C2.6 -8.2 9.6 -9.4 14.3 -4.6C13.3 2 6.9 5.1 0 0M0 0C8.6 -.1 11.9 6.2 8.8 12.1C2.2 13.2 -2.7 8.2 0 0M0 0C-8.6 -.1 -11.9 6.2 -8.8 12.1C-2.2 13.2 2.7 8.2 0 0M0 0C-2.6 -8.2 -9.6 -9.4 -14.3 -4.6C-13.3 2 -6.9 5.1 0 0';

  function build(key) {
    var p = PLANTS[key], R = mul(hash(key)), A = p.arch;
    var sway = A === 'climber' ? 15 : 6, ph = A === 'climber' ? 0 : 1.2;
    function xAt(y) { return 290 + sway * Math.sin((548 - y) / 65 + ph); }
    var S = [[], [], [], [], []];
    function path(d, c) { return '<path class="dr' + (c ? ' ' + c : '') + '" pathLength="1" d="' + d + '"/>'; }
    function text(s, x, y, a) { return '<text class="dr fade lab" x="' + x + '" y="' + y + '"' + (a ? ' text-anchor="' + a + '"' : '') + '>' + s + '</text>'; }
    function flowerG(x, y) { return '<g transform="translate(' + f(x) + ' ' + f(y) + ')">' + path(FLOWER) + '</g>'; }
    function podD(x, y) {
      return 'M' + pt(x, y) + 'C' + pt(x + 10, y + 30) + ' ' + pt(x + 14, y + 62) + ' ' + pt(x + 8, y + 96) +
        'C' + pt(x - 6, y + 62) + ' ' + pt(x - 8, y + 30) + ' ' + pt(x, y);
    }
    var cx = 290, cy = 548, sk = p.seed[0], rx = p.seed[1], ry = p.seed[2], top = cy - ry, i, y, a;

    /* stage 1: seed in soil */
    var sd;
    if (sk === 'kidney') {
      sd = 'M' + pt(cx - rx, cy) + 'C' + pt(cx - rx, cy - ry * 1.5) + ' ' + pt(cx + rx, cy - ry * 1.5) + ' ' + pt(cx + rx, cy) +
        'C' + pt(cx + rx * .55, cy + ry * 1.1) + ' ' + pt(cx - rx * .55, cy + ry * 1.1) + ' ' + pt(cx - rx, cy) + 'Z';
    } else {
      sd = 'M' + pt(cx - rx, cy) + 'C' + pt(cx - rx, cy - ry * 1.35) + ' ' + pt(cx + rx, cy - ry * 1.35) + ' ' + pt(cx + rx, cy) +
        'C' + pt(cx + rx, cy + ry * 1.35) + ' ' + pt(cx - rx, cy + ry * 1.35) + ' ' + pt(cx - rx, cy) + 'Z';
    }
    S[0].push(path('M60 470C140 466 210 474 290 470S460 466 540 471'));
    S[0].push('<path class="dr fade" d="M84 488h.1M118 494h.1M152 486h.1M192 493h.1M232 487h.1M344 492h.1M384 486h.1M424 494h.1M466 488h.1M508 492h.1"/>');
    S[0].push(path(sd));
    S[0].push(path('M' + pt(cx - rx * .4, cy - ry * .5) + 'q' + pt(rx * .25, ry * .6) + ' ' + pt(rx * .8, ry * .5)));
    S[0].push(path('M392 470V' + f(top) + 'M384 470h16M384 ' + f(top) + 'h16'));
    S[0].push(text(p.dep, 406, f((470 + top) / 2 + 5)));

    /* stage 2: root, stem, seed leaves */
    var t2 = A === 'rosette' ? 455 : (A === 'root' ? 432 : 410);
    roots(R, p.rootDepth, 4, 58, cy + ry).forEach(function (d) { S[1].push(path(d)); });
    S[1].push(path(seg(xAt, top, t2)));
    var tx = xAt(t2);
    S[1].push(path(leaf(tx, t2, -.32, 76, 13) + leaf(tx, t2, Math.PI + .32, 76, 13)));

    /* stage 3: true leaves */
    if (A === 'climber' || A === 'flower') {
      S[2].push(path(seg(xAt, t2, 320)));
      [[388, 0], [356, 1], [326, 0]].forEach(function (n, k) {
        var ang = n[1] ? -.5 : Math.PI + .5;
        S[2].push(path(leaf(xAt(n[0]), n[0], ang, 64 + R() * 14, 19 + R() * 4)));
        if (A === 'climber' && k === 1) S[2].push(path(tendril(xAt(n[0]), n[0], 1)));
      });
    } else if (A === 'root') {
      for (i = 0; i < 6; i++) S[2].push(path(leaf(290 + (i - 2.5) * 3, 470, -2.45 + i * .35, p.leafL + R() * 24, p.leafW)));
    } else {
      for (i = 0; i < 7; i++) S[2].push(path(leaf(290 + (i - 3) * 3, 462, -2.9 + i * .44, p.leafL + R() * 20, p.leafW)));
    }

    /* stage 4: flower and fruit */
    if (A === 'climber') {
      S[3].push(path(seg(xAt, 320, p.tall)));
      [300, 268, 236, 204].forEach(function (yy, k) {
        if (yy < p.tall + 24) return;
        S[3].push(path(leaf(xAt(yy), yy, k % 2 ? -.5 : Math.PI + .5, 74, 21)));
        if (k === 2) S[3].push(path(tendril(xAt(yy), yy, 0)));
      });
      [p.tall + 12, p.tall + 52, p.tall + 92].forEach(function (yy, k) {
        var side = k % 2 ? -1 : 1, fx = xAt(yy) + side * 34;
        S[3].push(path('M' + pt(xAt(yy), yy) + 'L' + pt(fx, yy - 8)));
        S[3].push(flowerG(fx, yy - 20));
      });
      [[300, 1], [268, -1]].forEach(function (n) {
        var px = xAt(n[0]) + n[1] * 30;
        S[3].push(path('M' + pt(xAt(n[0]), n[0]) + 'L' + pt(px, n[0])));
        S[3].push(path(podD(px, n[0]), 'fruit pod'));
      });
    } else if (A === 'flower') {
      S[3].push(path(seg(xAt, 320, p.tall)));
      [300, 262, 226].forEach(function (yy, k) {
        if (yy < p.tall + 30) return;
        S[3].push(path(leaf(xAt(yy), yy, k % 2 ? -.5 : Math.PI + .5, 68, 19)));
      });
      var h = p.head, hx = xAt(p.tall), pd = '';
      for (i = 0; i < h.n; i++) {
        a = i / h.n * Math.PI * 2;
        pd += leaf(hx + Math.cos(a) * h.r0, p.tall + Math.sin(a) * h.r0, a, h.L, h.w);
      }
      S[3].push(path(pd));
      S[3].push(path(circle(hx, p.tall, h.r0), 'fruit'));
    } else if (A === 'root') {
      for (i = 0; i < 5; i++) S[3].push(path(leaf(290 + (i - 2) * 4, 470, -2.2 + i * .33, p.leafL * 1.15, p.leafW * 1.1)));
      var b = p.bulb, bt = 478 + b.len;
      S[3].push(path('M' + pt(290 - b.bw, 486) + 'C' + pt(290 - b.bw, 470) + ' ' + pt(290 + b.bw, 470) + ' ' + pt(290 + b.bw, 486) +
        'C' + pt(290 + b.bw, 478 + b.len * .5) + ' ' + pt(293, 478 + b.len * .8) + ' ' + pt(290, bt) +
        'C' + pt(287, 478 + b.len * .8) + ' ' + pt(290 - b.bw, 478 + b.len * .5) + ' ' + pt(290 - b.bw, 486) + 'Z', b.cls));
      S[3].push(path('M' + pt(290 - b.bw * .6, 500) + 'C' + pt(290 - b.bw * .3, 510) + ' ' + pt(290 + b.bw * .3, 510) + ' ' + pt(290 + b.bw * .6, 500)));
    } else {
      for (i = 0; i < 5; i++) S[3].push(path(leaf(290 + (i - 2) * 3, 466, -2.35 + i * .45, p.leafL * .7, p.leafW * .8)));
    }

    /* stage 5: seed saved */
    var sx = 435, sy = 585, seeds = '', k2;
    if (A === 'climber') {
      S[4].push(path('M372 585C402 556 468 556 498 585C468 614 402 614 372 585Z', 'fruit pod'));
      S[4].push(path('M376 585C406 578 466 578 494 585'));
      for (i = 0; i < 5; i++) seeds += 'M' + pt(392 + i * 20 - 8, 592) + 'a8 6 0 1 0 16 0a8 6 0 1 0 -16 0z';
      S[4].push(path(seeds));
    } else if (A === 'flower') {
      S[4].push(path(circle(sx, sy, 50)));
      for (i = 0; i < 14; i++) {
        a = i / 14 * Math.PI * 2;
        seeds += 'M' + pt(sx + Math.cos(a) * 24, sy + Math.sin(a) * 24) + 'q' + pt(-Math.sin(a) * 5, Math.cos(a) * 5) + ' ' + pt(Math.cos(a) * 14, Math.sin(a) * 14);
      }
      S[4].push(path(seeds));
      S[4].push(path(circle(sx, sy, 12)));
    } else {
      S[4].push(path('M435 650L435 600'));
      for (i = 0; i < 9; i++) {
        a = -2.62 + i * (2.1 / 8);
        var ex = sx + Math.cos(a) * 52, ey = 600 + Math.sin(a) * 52;
        seeds += 'M435 600L' + pt(ex, ey) + circle(ex, ey, 4);
      }
      S[4].push(path(seeds));
    }
    S[4].push(path('M380 672H580V740H380Z', 'sheetline'));
    seeds = '';
    for (k2 = 0; k2 < 10; k2++) seeds += 'M' + pt(396 + k2 * 18, 706) + 'c2 -5 8 -5 10 0c-2 5 -8 5 -10 0z';
    S[4].push(path(seeds));
    S[4].push(text('counted and dried', 480, 662, 'middle'));
    S[4].push(path('M30 650H182V736H30ZM30 650L106 700L182 650M30 736L80 696M182 736L132 696'));
    S[4].push(text(p.brandName || key, 106, 726, 'middle'));
    S[4].push(path('M376 730C340 754 238 754 196 724M196 724l10 0M196 724l3 9'));

    return S.map(function (arr, n) { return '<g class="st" data-st="' + (n + 1) + '">' + arr.join('') + '</g>'; }).join('');
  }

  /* ---------- scroll schedule: each stroke gets its slice of its stage's range ---------- */
  var RANGES = [[0, .14], [.14, .34], [.34, .56], [.56, .82], [.82, 1]];
  var TH = [0, .14, .34, .56, .82];
  function schedule(svg) {
    $$('g.st', svg).forEach(function (g, i) {
      var els = $$('.dr', g);
      var w = els.map(function (e) { return 24 + (e.getAttribute('d') || '').length * .6; });
      var tot = w.reduce(function (s, v) { return s + v; }, 0);
      var a = RANGES[i][0], span = (RANGES[i][1] - a) * .92, acc = 0;
      els.forEach(function (e, k) {
        var s = a + span * acc / tot;
        acc += w[k];
        var en = a + span * acc / tot;
        e.style.setProperty('--s', s.toFixed(4));
        e.style.setProperty('--e', en.toFixed(4));
      });
    });
  }
  function dayAt(p, d) {
    for (var i = TH.length - 1; i >= 0; i--) {
      if (p >= TH[i]) {
        if (i === 4) return d[4];
        return Math.round(d[i] + (d[i + 1] - d[i]) * (p - TH[i]) / (TH[i + 1] - TH[i]));
      }
    }
    return d[0];
  }

  /* ---------- today's date on the live line ---------- */
  var timeEl = $('.live time');
  if (timeEl) {
    var now = new Date();
    timeEl.textContent = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
    timeEl.setAttribute('datetime', now.toISOString().slice(0, 10));
  }

  /* ---------- menu tray ---------- */
  var nav = $('.nav');
  var menu = $('#menu');
  var menuBtn = $('.menu-btn');
  if (menu && menuBtn) {
    menuBtn.addEventListener('click', function () {
      if (typeof menu.showModal === 'function') menu.showModal(); else menu.setAttribute('open', '');
      menuBtn.setAttribute('aria-expanded', 'true');
    });
    menu.addEventListener('close', function () {
      menuBtn.setAttribute('aria-expanded', 'false');
    });
    menu.addEventListener('click', function (e) {
      if (e.target === menu || e.target.closest('a') || e.target.closest('[data-close]')) {
        if (typeof menu.close === 'function') menu.close(); else menu.removeAttribute('open');
      }
    });
    window.matchMedia('(min-width: 861px)').addEventListener('change', function (e) {
      if (e.matches && menu.open) menu.close();
    });
  }

  /* ---------- filter ---------- */
  var pks = $$('.pk');
  var filterBtns = $$('.filter');
  var countEl = $('.cat__count');
  function setFilter(fl) {
    var shown = 0;
    filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === fl)); });
    pks.forEach(function (pk) {
      var tags = (pk.getAttribute('data-tags') || '').split(' ');
      var ok = fl === 'all' || tags.indexOf(fl) > -1;
      clearTimeout(pk._t);
      if (ok) {
        shown++;
        if (pk.hidden) { pk.hidden = false; pk.classList.add('is-fading'); void pk.offsetWidth; }
        pk.classList.remove('is-fading');
      } else if (!pk.hidden) {
        pk.classList.add('is-fading');
        pk._t = setTimeout(function () { pk.hidden = true; }, reduce ? 0 : 500);
      }
    });
    if (countEl) countEl.textContent = shown + ' of ' + pks.length + ' packets';
  }
  filterBtns.forEach(function (b) { b.addEventListener('click', function () { setFilter(b.getAttribute('data-filter')); }); });
  $$('a[data-filter]').forEach(function (a) { a.addEventListener('click', function () { setFilter(a.getAttribute('data-filter')); }); });

  /* ---------- packets: add the four flaps ---------- */
  function flap(n, extra) {
    return '<span class="flap flap-' + n + '"><span class="face face-front">' + (extra || '') + '</span><span class="face face-back"></span></span>';
  }
  var info = {};
  pks.forEach(function (pk) {
    var env = $('.env', pk);
    var first = $('.sticker', env);
    if (first) first.insertAdjacentHTML('beforebegin', flap('left') + flap('right') + flap('bottom') + flap('top', '<span class="lot">LOT ' + pk.getAttribute('data-lot') + '</span>'));
    var key = pk.getAttribute('data-plant');
    info[key] = {
      pk: pk,
      brand: $('.brand-n', pk).textContent,
      crop: $('.crop', pk).textContent,
      chip: $('.chip', pk).textContent
    };
    if (PLANTS[key]) PLANTS[key].brandName = info[key].brand;
  });

  /* ---------- planting sheet ---------- */
  var catalogue = $('#catalogue');
  var foldIn = $('.cat__fold-in');
  var sheet = $('#sheet');
  var titleEl = $('[data-title]', sheet);
  var ledeEl = $('[data-lede]', sheet);
  var factsEl = $('[data-facts]', sheet);
  var dayEl = $('[data-day]', sheet);
  var rulerEl = $('[data-ruler]', sheet);
  var cardsEl = $('[data-cards]', sheet);
  var svg = $('[data-plant-svg]', sheet);
  var track = $('[data-track]', sheet);
  var stick = $('[data-stick]', sheet);
  var trayEl = $('[data-tray]', sheet);
  var loanEl = $('[data-loan]', sheet);
  var growField = $('#f-grow');
  var tomatoMarkup = svg.innerHTML;
  var current = 'tomato';
  var isOpen = false;
  var busy = false;
  var openPk = null;
  var stageI = -1;
  var lastP = '';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  function renderPlant(key) {
    var p = PLANTS[key], inf = info[key];
    current = key;
    titleEl.textContent = p.title;
    ledeEl.textContent = p.lede;
    factsEl.innerHTML = p.facts.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('');
    cardsEl.innerHTML = p.tips.map(function (t, i) {
      return '<li class="card" data-i="' + i + '"><p class="card__k">Day ' + esc(p.when[i]) + '</p><h3>' + STAGES[i] + '</h3><p>' + esc(t) + '</p></li>';
    }).join('');
    loanEl.innerHTML =
      '<div><dt>Packet holds</dt><dd>' + esc(p.holds) + '</dd></div>' +
      '<div><dt>Return by</dt><dd>31 October</dd></div>' +
      '<div><dt>Loan status</dt><dd>' + esc(inf.chip) + '</dd></div>' +
      '<div><dt>Saved first by</dt><dd>' + esc(p.by) + '</dd></div>';
    svg.innerHTML = key === 'tomato' ? tomatoMarkup : build(key);
    svg.setAttribute('aria-label', 'Ink drawing of a ' + inf.brand + ' ' + inf.crop.toLowerCase() + ' plant in five stages: seed, sprout, seedling, flower and fruit, and the seed saved onto a drying sheet and into an envelope.');
    if (motion) schedule(svg);
    $$('.tray__btn', trayEl).forEach(function (b) {
      if (b.getAttribute('data-key') === key) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    stageI = -1; lastP = '';
    setStage(0);
    dayEl.textContent = String(p.days[0]);
    if (growField) growField.setAttribute('data-plant', inf.brand + ' ' + inf.crop.toLowerCase());
    update();
  }

  function setStage(i) {
    if (i === stageI) return;
    stageI = i;
    $$('.card', cardsEl).forEach(function (c, k) { c.classList.toggle('is-on', k === i); });
    $$('li', rulerEl).forEach(function (li, k) { li.classList.toggle('is-on', k === i); });
  }

  var queued = false;
  function update() {
    queued = false;
    if (!motion || !sheet.classList.contains('is-open')) return;
    var r = track.getBoundingClientRect();
    var dist = r.height - stick.offsetHeight;
    if (dist <= 0) return;
    var p = clamp((nav.offsetHeight - r.top) / dist, 0, 1);
    var ps = p.toFixed(4);
    if (ps === lastP) return;
    lastP = ps;
    track.style.setProperty('--p', ps);
    var st = 0;
    TH.forEach(function (t, i) { if (p >= t) st = i; });
    setStage(st);
    dayEl.textContent = String(dayAt(p, PLANTS[current].days));
  }
  function onScroll() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { lastP = ''; onScroll(); });

  function toSheetTop(behavior) {
    var y = sheet.getBoundingClientRect().top + window.pageYOffset - nav.offsetHeight;
    window.scrollTo({ top: Math.max(0, y), behavior: behavior || 'auto' });
  }

  /* tray of mini packets inside the sheet */
  pks.forEach(function (pk, i) {
    var key = pk.getAttribute('data-plant');
    var b = doc.createElement('button');
    b.type = 'button';
    b.className = 'tray__btn';
    b.setAttribute('data-key', key);
    b.setAttribute('aria-label', info[key].brand + ' ' + info[key].crop.toLowerCase());
    b.style.setProperty('--tr', ((i % 5) - 2) * .7 + 'deg');
    b.textContent = info[key].brand;
    b.addEventListener('click', function () { switchPlant(key); });
    trayEl.appendChild(b);
  });
  $$('.tray__btn', trayEl)[0].setAttribute('aria-current', 'true');

  function switchPlant(key) {
    if (key === current) return;
    sheet.classList.add('is-swap');
    setTimeout(function () {
      renderPlant(key);
      toSheetTop('auto');
      sheet.classList.remove('is-swap');
      if (isOpen && history.replaceState) history.replaceState({ plant: key }, '', '#' + key);
    }, reduce ? 0 : 250);
  }

  function openFrom(pk) {
    var key = pk.getAttribute('data-plant');
    var hit = $('.pk-hit', pk);
    if (busy || isOpen) return;
    if (!motion) {
      renderPlant(key);
      toSheetTop('auto');
      titleEl.focus({ preventScroll: true });
      return;
    }
    busy = true;
    openPk = pk;
    pk.setAttribute('data-open', 'true');
    hit.setAttribute('aria-expanded', 'true');
    setTimeout(function () {
      renderPlant(key);
      sheet.classList.add('is-open');
      catalogue.classList.add('is-collapsed');
      foldIn.inert = true;
      requestAnimationFrame(function () { requestAnimationFrame(function () { sheet.classList.add('is-in'); }); });
      isOpen = true;
      if (history.pushState) history.pushState({ plant: key }, '', '#' + key);
      setTimeout(function () {
        toSheetTop('smooth');
        titleEl.focus({ preventScroll: true });
        busy = false;
        lastP = '';
        update();
      }, 680);
    }, 850);
  }

  function doClose() {
    if (!isOpen || busy) return;
    busy = true;
    isOpen = false;
    sheet.classList.remove('is-in');
    setTimeout(function () {
      sheet.classList.remove('is-open');
      catalogue.classList.remove('is-collapsed');
      foldIn.inert = false;
      pks.forEach(function (pk) {
        if (pk.getAttribute('data-open') === 'true') {
          pk.removeAttribute('data-open');
          $('.pk-hit', pk).setAttribute('aria-expanded', 'false');
        }
      });
      var target = info[current] ? $('.pk-hit', info[current].pk) : null;
      catalogue.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (target) target.focus({ preventScroll: true });
      busy = false;
      openPk = null;
    }, 520);
  }
  function requestClose() {
    if (!isOpen) return;
    if (history.state && history.state.plant) history.back(); else doClose();
  }

  pks.forEach(function (pk) {
    $('.pk-hit', pk).addEventListener('click', function () { openFrom(pk); });
  });
  var backLink = $('[data-back]', sheet);
  backLink.addEventListener('click', function (e) {
    if (!motion) return;
    e.preventDefault();
    requestClose();
  });
  window.addEventListener('popstate', function () { if (isOpen) doClose(); });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen && !(menu && menu.open)) requestClose();
  });

  /* borrow link fills the join form */
  var borrowLink = $('[data-borrow]');
  if (borrowLink && growField) {
    borrowLink.addEventListener('click', function () {
      growField.value = info[current].brand + ' ' + info[current].crop.toLowerCase();
    });
  }

  /* initial state of the static tomato sheet */
  if (motion) { schedule(svg); track.style.setProperty('--p', '0'); }
  setStage(0);

  /* ---------- reveal on enter ---------- */
  var revealEls = $$('.row, .step, .foot__seeds');
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: .3, rootMargin: '0px 0px -5% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- join form ---------- */
  var form = $('#join');
  if (form) {
    var statusEl = $('[data-status]', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      [['f-name', 'Please add your name so we can write your card.'], ['f-email', 'Please use an email address we can reach you on.']].forEach(function (pair) {
        var input = $('#' + pair[0]), err = $('#' + pair[0] + '-err');
        if (!input.checkValidity() || !input.value.trim()) {
          ok = false;
          err.textContent = pair[1];
          input.setAttribute('aria-invalid', 'true');
        } else {
          err.textContent = '';
          input.removeAttribute('aria-invalid');
        }
      });
      if (!ok) { statusEl.textContent = ''; var bad = $('[aria-invalid="true"]', form); if (bad) bad.focus(); return; }
      statusEl.textContent = 'Card signed. We will email you before the next open day.';
      form.reset();
    });
  }
})();
