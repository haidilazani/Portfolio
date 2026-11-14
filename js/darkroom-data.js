/* ---------------------------------------------------------------------------
 * js/darkroom-data.js
 * The hand-written concept graph behind draft-darkroom.html.
 *
 *   concepts  every idea a visitor might type, with the words that point at it
 *   edges     how concepts relate (undirected, weight 0..1)
 *   items     the 20 frames on the contact sheet, each linked to concepts
 *
 * There is no model and no network call. Search is spreading activation over
 * this graph, the same family of technique GeoTour runs on its category
 * ontology. Every fact in `items` is copied from work.html, about.html,
 * blog.html or the photo captions in images/optimized/build.mjs.
 * ------------------------------------------------------------------------- */
window.DARKROOM = (function () {
  'use strict';

  var concepts = [
    { id: 'night', label: 'night', words: ['night', 'dark', 'dusk', 'midnight', 'evening', 'nocturnal', 'malam', 'after dark', 'moonlit'] },
    { id: 'stars', label: 'stars', words: ['star', 'sky', 'galaxy', 'milky way', 'constellation', 'bintang', 'langit', 'astro', 'cosmos'] },
    { id: 'sunrise', label: 'sunrise', words: ['sunrise', 'dawn', 'morning', 'golden hour', 'first light', 'pagi', 'sunset', 'daybreak'] },
    { id: 'mountain', label: 'mountain', words: ['mountain', 'peak', 'hill', 'summit', 'hike', 'hiking', 'trek', 'gunung', 'bukit', 'altitude', 'climb', 'high'] },
    { id: 'clouds', label: 'clouds', words: ['cloud', 'mist', 'fog', 'haze', 'above', 'foggy', 'awan', 'valley'] },
    { id: 'nature', label: 'nature', words: ['nature', 'outdoor', 'forest', 'tree', 'wild', 'landscape', 'alam', 'green', 'scenery'] },
    { id: 'calm', label: 'calm', words: ['calm', 'quiet', 'peace', 'peaceful', 'still', 'serene', 'slow', 'silent', 'tenang', 'sunyi', 'solitude', 'lonely', 'alone', 'gentle', 'soft', 'meditative'] },
    { id: 'city', label: 'city', words: ['city', 'urban', 'street', 'downtown', 'bandar', 'skyline', 'metropolis', 'town'] },
    { id: 'architecture', label: 'architecture', words: ['architecture', 'building', 'tower', 'skyscraper', 'structure', 'facade', 'bangunan', 'tall', 'height', 'twin', 'steel', 'glass'] },
    { id: 'malaysia', label: 'malaysia', words: ['malaysia', 'malaysian', 'kl', 'kuala lumpur', 'kuala', 'lumpur', 'selangor', 'local', 'tempatan', 'shah alam', 'home'] },
    { id: 'market', label: 'market', words: ['market', 'pasar', 'stall', 'shop', 'shophouse', 'vendor'] },
    { id: 'animal', label: 'animals', words: ['animal', 'tapir', 'wildlife', 'creature', 'haiwan', 'beast'] },
    { id: 'humour', label: 'humour', words: ['funny', 'humour', 'humor', 'quirky', 'weird', 'sign', 'warning', 'lucu', 'joke', 'silly', 'fun', 'playful', 'ridiculous'] },
    { id: 'music', label: 'live music', words: ['music', 'concert', 'gig', 'band', 'live', 'song', 'guitar', 'bass', 'vocal', 'singer', 'mic', 'microphone', 'stage', 'muzik', 'konsert', 'festival', 'musician', 'solo'] },
    { id: 'red', label: 'red', words: ['red', 'crimson', 'scarlet', 'merah', 'warm', 'blood', 'safelight', 'ember', 'burning'] },
    { id: 'light', label: 'light', words: ['light', 'lighting', 'glow', 'lamp', 'bright', 'shine', 'illumination', 'cahaya', 'neon', 'spotlight', 'luminous', 'shadow'] },
    { id: 'loud', label: 'energy', words: ['loud', 'energy', 'crowd', 'noise', 'intense', 'rock', 'hype', 'electric', 'powerful', 'raw'] },
    { id: 'people', label: 'people', words: ['people', 'friend', 'student', 'group', 'human', 'orang', 'kawan', 'classmate', 'together', 'team', 'faces'] },
    { id: 'portrait', label: 'portraits', words: ['portrait', 'face', 'headshot', 'self', 'person', 'wajah'] },
    { id: 'campus', label: 'campus', words: ['campus', 'university', 'uitm', 'college', 'degree', 'graduation', 'convocation', 'study', 'kampus', 'universiti', 'school', 'academic', 'student life'] },
    { id: 'celebration', label: 'celebration', words: ['celebration', 'celebrate', 'graduate', 'joy', 'happy', 'smile', 'grin', 'laugh', 'laughter', 'thumb', 'cheer', 'proud', 'relief', 'milestone'] },
    { id: 'photography', label: 'photography', words: ['photo', 'photograph', 'photography', 'camera', 'picture', 'shot', 'frame', 'image', 'gambar', 'foto', 'lens', 'snap', 'photographer', 'gallery', 'visual'] },
    { id: 'film', label: 'darkroom', words: ['film', 'analog', 'analogue', 'darkroom', 'negative', 'contact sheet', 'grain', 'develop', 'developing', 'exposure', 'print'] },
    { id: 'code', label: 'code', words: ['code', 'coding', 'program', 'programming', 'programmer', 'software', 'dev', 'developer', 'engineer', 'engineering', 'kod', 'script', 'computer', 'tech', 'technical', 'skills', 'skill', 'stack', 'tools'] },
    { id: 'frontend', label: 'frontend', words: ['frontend', 'front end', 'web', 'website', 'ui', 'interface', 'css', 'html', 'javascript', 'js', 'page', 'layout', 'browser', 'responsive', 'interactive'] },
    { id: 'backend', label: 'backend', words: ['backend', 'back end', 'server', 'flask', 'python', 'api', 'database', 'sql', 'sqlalchemy', 'sqlite', 'postgres', 'postgresql', 'jinja'] },
    { id: 'ml', label: 'machine learning', words: ['ai', 'ml', 'machine learning', 'model', 'bert', 'embedding', 'nlp', 'neural', 'transformer', 'semantic', 'data science', 'intelligence', 'smart', 'meaning', 'pandas', 'numpy', 'vector', 'understand'] },
    { id: 'search', label: 'search', words: ['search', 'find', 'recommend', 'recommendation', 'retrieval', 'rank', 'query', 'discover', 'lookup'] },
    { id: 'graph', label: 'graphs', words: ['graph', 'ontology', 'network', 'node', 'networkx', 'knowledge', 'relationship', 'connected', 'activation', 'spreading'] },
    { id: 'travel', label: 'travel', words: ['travel', 'tourism', 'trip', 'destination', 'journey', 'tourist', 'unesco', 'explore', 'place', 'pelancongan', 'wander', 'adventure', 'vacation', 'holiday'] },
    { id: 'heritage', label: 'heritage', words: ['heritage', 'history', 'ancient', 'monument', 'culture', 'historic', 'sejarah', 'world heritage', 'temple', 'old'] },
    { id: 'ruins', label: 'ruins', words: ['ruin', 'ruins', 'archaeology', 'forgotten', 'lost'] },
    { id: 'graphics', label: 'graphics', words: ['graphics', 'shader', 'webgl', 'glsl', '3d', 'render', 'generative', 'animation', 'motion', 'fbm', 'noise', 'liquid', 'gpu', 'fragment'] },
    { id: 'canvas', label: 'canvas and ASCII', words: ['canvas', 'ascii', 'terrain', 'procedural', 'creative coding', 'draw', 'drawing', 'paint', 'character', 'topographic', 'contour', 'map', 'art'] },
    { id: 'handmade', label: 'handmade', words: ['handmade', 'hand', 'handwritten', 'vanilla', 'scratch', 'framework', 'dependency', 'zero', 'minimal', 'lightweight', 'fast', 'performance', 'craft', 'ship', 'shipped', 'built', 'made', 'make', 'raw', 'small', 'bundler'] },
    { id: 'accessibility', label: 'accessibility', words: ['accessibility', 'a11y', 'inclusive', 'aria', 'reduced motion', 'accessible', 'keyboard', 'screen reader'] },
    { id: 'design', label: 'design', words: ['design', 'typography', 'type', 'aesthetic', 'ux', 'figma', 'taste', 'style', 'beautiful', 'polish', 'brand', 'spacing'] },
    { id: 'learning', label: 'learning', words: ['learn', 'learning', 'research', 'education', 'curious', 'curiosity', 'lesson', 'growth', 'study', 'teach'] },
    { id: 'professional', label: 'work experience', words: ['work', 'job', 'professional', 'experience', 'employ', 'employer', 'career', 'freelance', 'hire', 'hiring', 'internship', 'intern', 'available', 'contract', 'role', 'resume', 'cv', 'recruit', 'recruiter', 'employment', 'history'] },
    { id: 'client', label: 'client work', words: ['client', 'business', 'cms', 'landing', 'agency', 'brief', 'revision', 'customer', 'commercial', 'company'] },
    { id: 'wordpress', label: 'WordPress', words: ['wordpress', 'elementor', 'page builder', 'theme', 'wp'] },
    { id: 'writing', label: 'writing', words: ['write', 'writing', 'blog', 'essay', 'post', 'article', 'story', 'poem', 'poetry', 'words', 'remembrance', 'nulis', 'read', 'reading', 'notes'] },
    { id: 'contact', label: 'contact', words: ['contact', 'hire', 'hiring', 'internship', 'intern', 'available', 'recruiter', 'resume', 'cv', 'email', 'reach', 'message', 'talk', 'mail', 'hello', 'hi', 'connect', 'chat', 'touch'] },
    { id: 'github', label: 'open source', words: ['github', 'repo', 'repository', 'source', 'open source', 'git', 'commit', 'readable'] }
  ];

  /* [a, b, weight] */
  var edges = [
    ['night', 'stars', 0.9], ['night', 'city', 0.5], ['night', 'light', 0.5], ['night', 'calm', 0.4],
    ['stars', 'nature', 0.5], ['stars', 'mountain', 0.4],
    ['sunrise', 'mountain', 0.6], ['sunrise', 'clouds', 0.7], ['sunrise', 'calm', 0.6], ['sunrise', 'light', 0.6],
    ['mountain', 'nature', 0.8], ['mountain', 'clouds', 0.7], ['mountain', 'calm', 0.5], ['nature', 'calm', 0.6],
    ['clouds', 'calm', 0.5], ['nature', 'animal', 0.5],
    ['city', 'architecture', 0.8], ['city', 'malaysia', 0.6], ['architecture', 'light', 0.4],
    ['malaysia', 'market', 0.5], ['market', 'humour', 0.4], ['market', 'city', 0.4],
    ['humour', 'animal', 0.8], ['humour', 'celebration', 0.4],
    ['music', 'red', 0.6], ['music', 'light', 0.6], ['music', 'loud', 0.8], ['music', 'people', 0.5],
    ['red', 'light', 0.5], ['loud', 'people', 0.4],
    ['people', 'portrait', 0.8], ['people', 'campus', 0.6], ['people', 'celebration', 0.6],
    ['campus', 'celebration', 0.8], ['campus', 'learning', 0.6], ['campus', 'malaysia', 0.4],
    ['photography', 'film', 0.7], ['photography', 'light', 0.7], ['photography', 'people', 0.3],
    ['photography', 'nature', 0.3], ['photography', 'architecture', 0.3], ['photography', 'design', 0.4],
    ['photography', 'travel', 0.3], ['film', 'red', 0.4],
    ['code', 'frontend', 0.9], ['code', 'backend', 0.8], ['code', 'graphics', 0.6], ['code', 'ml', 0.5],
    ['code', 'handmade', 0.5], ['code', 'learning', 0.4], ['code', 'github', 0.6], ['code', 'professional', 0.3],
    ['frontend', 'design', 0.7], ['frontend', 'canvas', 0.6], ['frontend', 'handmade', 0.6],
    ['frontend', 'accessibility', 0.5], ['frontend', 'client', 0.5], ['frontend', 'wordpress', 0.5],
    ['graphics', 'canvas', 0.8], ['graphics', 'light', 0.3], ['graphics', 'design', 0.4],
    ['canvas', 'handmade', 0.6],
    ['backend', 'ml', 0.4], ['ml', 'search', 0.8], ['ml', 'learning', 0.4], ['search', 'graph', 0.7],
    ['search', 'travel', 0.6], ['graph', 'ml', 0.4],
    ['travel', 'heritage', 0.8], ['travel', 'malaysia', 0.3], ['travel', 'nature', 0.3],
    ['heritage', 'ruins', 0.8], ['ruins', 'mountain', 0.3],
    ['professional', 'client', 0.7], ['professional', 'contact', 0.7], ['client', 'wordpress', 0.8],
    ['github', 'handmade', 0.4], ['writing', 'learning', 0.3], ['writing', 'code', 0.3],
    ['writing', 'photography', 0.3], ['accessibility', 'design', 0.4], ['contact', 'github', 0.3]
  ];

  var ASCII_PORTFOLIO = ' .:-=+*#%@';
  var ASCII_GEOTOUR = ' .:oO8@';
  var ASCII_BUTTERMAX = '  .,;ox%#@';

  /* Order here is the order frames sit on the sheet, left to right, strip by
   * strip. `slug` ties a photo frame to window.PHOTOS. `fit` is the CSS
   * object-position used when the photograph is cropped to a 4:5 frame.
   * `words` are name aliases: typing one of them goes straight to the frame. */
  var items = [
    {
      id: 'geotour', kind: 'project', name: 'GeoTour', words: ['geotour', 'geo', 'fyp', 'final year project'],
      label: 'Final-year project, 2026', blurb: 'Semantic tourism search over 1,155 UNESCO World Heritage sites.',
      ascii: { seed: 7, ramp: ASCII_GEOTOUR },
      concepts: { search: 1, ml: 1, travel: 0.9, heritage: 0.8, graph: 0.8, backend: 0.8, code: 0.5, learning: 0.4, ruins: 0.6, calm: 0.3, mountain: 0.3, campus: 0.3 },
      detail: {
        title: 'GeoTour, a semantic tourism recommendation system',
        lede: 'A travel search engine that understands “quiet mountain ruins” instead of matching keywords: BERT embeddings over a 1,155-site UNESCO World Heritage dataset, plus an ontology graph you can explore.',
        blocks: [
          ['Problem', 'Keyword search fails travellers who describe the feeling of a place rather than its name, and destination datasets carry rich category metadata that plain text matching throws away.'],
          ['Approach', 'A Flask + SQLAlchemy app encodes each point of interest as a rich document (name, ontology categories, description) with the all-MiniLM-L6-v2 sentence transformer, ranks queries by cosine similarity, filters by country names detected in the query, and ships a second Flask app that renders the category ontology as an interactive graph with a spreading-activation search (0.5 decay, up to 6 hops).']
        ],
        stack: ['Python', 'Flask', 'SQLAlchemy', 'sentence-transformers', 'NetworkX', 'pandas', 'NumPy', 'SQLite / PostgreSQL', 'Jinja', 'JavaScript'],
        links: [['Read the source', 'https://github.com/haidilazani/FYP-1']],
        note: 'There is no measured outcome yet, so none is claimed.'
      }
    },
    { id: 'petronas', kind: 'photo', slug: 'petronas-towers', name: 'Petronas Towers', words: ['petronas', 'klcc'], fit: '50% 45%',
      concepts: { architecture: 1, city: 1, night: 1, malaysia: 0.9, light: 0.6, photography: 0.8 } },
    { id: 'portrait', kind: 'photo', slug: 'about', name: 'Portrait', words: ['aidil', 'azani', 'me', 'myself'], fit: '50% 20%',
      concepts: { portrait: 1, people: 0.8, red: 1, light: 0.6, photography: 0.4, design: 0.2 },
      bio: 'I’m Aidil, a computer science student at UiTM Shah Alam. I chose this path not knowing it would burn my brain and soul, yet I’m still standing here, and somewhere along the way it became mine.' },
    { id: 'jerai', kind: 'photo', slug: 'mount-jerai-sky', name: 'Mount Jerai', words: ['jerai', 'kedah'], fit: '50% 50%',
      concepts: { stars: 1, night: 1, mountain: 0.9, nature: 0.9, calm: 0.8, photography: 0.8, malaysia: 0.5 } },

    { id: 'clouds', kind: 'photo', slug: 'above-the-clouds', name: 'Above the clouds', words: ['cloud line'], fit: '50% 62%',
      concepts: { sunrise: 1, clouds: 1, mountain: 0.9, calm: 1, nature: 0.8, people: 0.3, photography: 0.8, light: 0.5 } },
    {
      id: 'portfolio', kind: 'project', name: 'This portfolio', words: ['portfolio', 'site', 'terrain'],
      label: 'Personal site, 2026', blurb: 'Hand-written HTML, CSS and JavaScript. No framework, no dependencies.',
      ascii: { seed: 21, ramp: ASCII_PORTFOLIO },
      concepts: { frontend: 1, handmade: 1, canvas: 0.9, design: 0.7, accessibility: 0.6, code: 0.6, github: 0.5, graphics: 0.4 },
      detail: {
        title: 'This portfolio',
        lede: 'Six pages, 9,950 lines, 103 KB gzipped of hand-written HTML, CSS and JavaScript: no framework, no bundler, no dependencies, including an ASCII terrain background drawn character by character on a 2D canvas.',
        blocks: [
          ['Problem', 'I wanted a portfolio I fully understood: no framework whose behaviour I couldn’t explain in an interview, and nothing a recruiter’s phone would have to download a megabyte of JavaScript to read.'],
          ['Approach', 'Everything is written by hand: a theme toggle that sets data-theme before first paint to avoid a flash, a liquid nav indicator, scroll-reveal, a command palette and page transitions in one dependency-free script, and a canvas background that generates two value-noise fields, cross-fades them to make the terrain breathe, and draws the result as ASCII characters chosen by elevation. Taps still ripple on touch; anyone who prefers reduced motion gets a single static render.'],
          ['Outcome', 'Live on GitHub Pages with zero dependencies and zero build step; total HTML+CSS+JS payload is 393 KB uncompressed, 103 KB gzipped, across 16 files.']
        ],
        stack: ['HTML', 'CSS (custom properties)', 'JavaScript (ES6)', 'Canvas 2D', 'GitHub Pages'],
        links: [['Open the live site', 'https://haidilazani.github.io/Portfolio/'], ['Read the source', 'https://github.com/haidilazani/Portfolio']]
      }
    },
    { id: 'feast', kind: 'photo', slug: 'feast-concert', name: '.Feast', words: ['feast', 'dotfeast'], fit: '50% 40%',
      concepts: { music: 1, red: 1, light: 0.7, loud: 0.8, people: 0.4, photography: 0.7, night: 0.4 } },
    { id: 'merdeka', kind: 'photo', slug: 'merdeka-118', name: 'Merdeka 118', words: ['merdeka', '118'], fit: '50% 30%',
      concepts: { architecture: 1, city: 1, malaysia: 0.9, photography: 0.8, market: 0.2 } },

    {
      id: 'buttermax', kind: 'project', name: 'Buttermax', words: ['buttermax', 'butter', 'awwwards'],
      label: 'Front-end study, 2026', blurb: 'A raw WebGL study of an award-winning studio site.',
      ascii: { seed: 43, ramp: ASCII_BUTTERMAX },
      concepts: { graphics: 1, code: 0.7, frontend: 0.8, canvas: 0.5, handmade: 0.8, learning: 0.8, design: 0.6, github: 0.4, light: 0.3 },
      detail: {
        title: 'Buttermax, a WebGL design study',
        lede: 'A four-page, dependency-free reinterpretation of an Awwwards-winning studio site, including a hand-written fragment shader with fbm domain warping and a Lenis-style inertia scroller, built to learn how that class of site is made.',
        blocks: [
          ['Problem', 'Award-winning WebGL sites hide how they work behind minified bundles and proprietary engines, so the only way to learn the interaction language is to rebuild it.'],
          ['Approach', 'Rebuilt the architecture and interaction vocabulary from scratch in plain HTML, CSS and JS: a raw-WebGL liquid shader with no Three.js, a custom smooth scroller that preserves the native scrollbar and accessibility, a custom cursor, preloader, scroll reveals, velocity-reactive marquees and cursor-following project previews, with no CDN calls, so it runs fully offline.'],
          ['Outcome', 'Live on GitHub Pages, four pages, about 76 KB of HTML/CSS/JS, and a README that states plainly that it is an unaffiliated study with placeholder assets, not a copy.']
        ],
        stack: ['JavaScript', 'WebGL / GLSL', 'HTML', 'CSS', 'GitHub Pages'],
        links: [['Open the live site', 'https://haidilazani.github.io/Assignment/'], ['Read the source', 'https://github.com/haidilazani/Assignment']]
      }
    },
    { id: 'baskara', kind: 'photo', slug: 'baskara-on-the-mic', name: 'Baskara on the mic', words: ['baskara', 'putra', 'hindia'], fit: '50% 22%',
      concepts: { music: 1, loud: 0.6, light: 0.6, people: 0.5, photography: 0.7, night: 0.4 } },
    { id: 'diki', kind: 'photo', slug: 'diki-renada-solo', name: 'Diki Renada', words: ['diki', 'renada'], fit: '50% 35%',
      concepts: { music: 1, red: 0.9, loud: 0.9, light: 0.7, photography: 0.7 } },
    {
      id: 'uitm', kind: 'job', name: 'UiTM Shah Alam', words: ['uitm'],
      label: 'Present', blurb: 'Computer Science student',
      concepts: { campus: 1, learning: 0.9, ml: 0.6, code: 0.4, professional: 0.3, malaysia: 0.5 },
      detail: {
        title: 'UiTM Shah Alam, Computer Science student',
        lede: 'Degree coursework spanning data science, machine learning and software engineering. Final-year project: GeoTour, a semantic tourism recommendation system built in Flask with BERT sentence embeddings and an ontology graph.',
        blocks: [], stack: [], links: []
      }
    },

    { id: 'tapir', kind: 'photo', slug: 'tapir-crossing', name: 'Tapir crossing', words: ['tapir', 'awas'], fit: '50% 55%',
      concepts: { animal: 1, humour: 1, market: 0.9, malaysia: 0.9, photography: 0.7, city: 0.4 } },
    {
      id: 'justsimple', kind: 'job', name: 'JustSimple', words: ['justsimple', 'simple'],
      label: '2023-2024', blurb: 'Frontend Developer',
      concepts: { professional: 1, client: 1, wordpress: 1, frontend: 0.9, design: 0.4, code: 0.5, malaysia: 0.2 },
      detail: {
        title: 'JustSimple Sdn. Bhd., Frontend Developer',
        lede: 'Built and maintained client websites: turning briefs and mockups into responsive pages in WordPress and Elementor, and writing the custom CSS for everything the page builder couldn’t do.',
        blocks: [], stack: ['WordPress', 'Elementor', 'CSS'], links: []
      }
    },
    { id: 'convocation', kind: 'photo', slug: 'convocation-steps', name: 'Convocation steps', words: ['convocation'], fit: '50% 50%',
      concepts: { campus: 1, celebration: 1, people: 1, humour: 0.4, malaysia: 0.3, photography: 0.7 } },
    {
      id: 'freelance', kind: 'job', name: 'Freelance', words: ['freelance', 'freelancer'],
      label: '2022-2023', blurb: 'Junior Developer',
      concepts: { professional: 0.9, client: 0.9, frontend: 0.6, learning: 0.3 },
      detail: {
        title: 'Freelance, Junior Developer',
        lede: 'Small client projects: business sites and landing pages. First lessons in scope, revisions, and how shipped code differs from classroom code.',
        blocks: [], stack: [], links: []
      }
    },

    { id: 'post', kind: 'photo', slug: 'post-presentation', name: 'After the presentation', words: ['presentation', 'exhausted'], fit: '50% 50%',
      concepts: { campus: 1, people: 1, celebration: 0.7, humour: 0.6, learning: 0.4, photography: 0.7 } },
    {
      id: 'writing', kind: 'writing', name: 'Writing', words: ['writing', 'blog', 'essays'],
      label: 'Six essays planned', blurb: 'None published yet, so none of them is a link.',
      concepts: { writing: 1, learning: 0.4, code: 0.3, photography: 0.3, handmade: 0.3 },
      detail: {
        title: 'Writing',
        lede: 'Six posts in the queue and none of them published yet. This is the order I plan to write them in.',
        blocks: [],
        list: [
          'Drawing an interactive ASCII terrain in vanilla JS',
          'Building this portfolio with only HTML, CSS & JS',
          'Teaching a search box what “quiet mountain ruins” means',
          'What a year of client work taught a CS student',
          'Photography made me a better designer',
          'A remembrance of who I was'
        ],
        stack: [], links: [['See the plan', 'blog.html']]
      }
    },
    { id: 'amer', kind: 'photo', slug: 'amers-smile', name: 'Amer', words: ['amer'], fit: '50% 40%',
      concepts: { people: 1, portrait: 0.8, campus: 0.8, celebration: 0.8, photography: 0.7 } },
    {
      id: 'contact', kind: 'contact', name: 'Say hello', words: ['hello'],
      label: 'Malaysia or remote', blurb: 'Open to internships and freelance.',
      concepts: { contact: 1, professional: 0.8, malaysia: 0.3, github: 0.4 },
      detail: {
        title: 'Open to internships and freelance',
        lede: 'Malaysia or remote. I am based in Shah Alam, Selangor.',
        blocks: [], stack: [],
        links: [
          ['Email me', 'mailto:haidilazani@gmail.com'],
          ['GitHub', 'https://github.com/haidilazani'],
          ['LinkedIn', 'https://linkedin.com/in/azuhaidilazani'],
          ['Instagram', 'https://instagram.com/aidilazani']
        ]
      }
    }
  ];

  var stop = ('a an the of and or for in on at to with from by about into over under that this these those is are was were be ' +
    'show me i want like something anything some any looking look find give see need get my your you it its yang dan di ke untuk ' +
    'saya nak ada ini itu what which where how do does please can could would should let lets').split(' ');

  var examples = [
    'quiet mountain ruins',
    'red stage light',
    'tall buildings at night',
    'code that draws',
    'who ships by hand',
    'something funny',
    'malam yang sunyi'
  ];

  return { concepts: concepts, edges: edges, items: items, stop: stop, examples: examples };
})();
