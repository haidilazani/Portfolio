// Every project on the site. Client work is anonymised: real client names never appear,
// the screenshots were captured with each brand swapped for an invented one (and logos,
// signage and addresses removed or blurred), and the URL bars show placeholder domains.
//
// featured:  1, 2 or 3 puts a project in that slot of "Selected work" on the home page.
// view.kind: "desktop" – a browser window you scroll inside
//            "phone"   – a phone you scroll inside
//            "still"   – a single image that fits the window
// view.pages: one or more screens; more than one shows tabs above the viewer.

const S = "assets/shots/", P = "assets/projects/";

export const FILTERS = [
  { id: "all", label: "All" },
  { id: "web", label: "Websites" },
  { id: "product", label: "Products" },
  { id: "lab", label: "Experiments" },
];

export const projects = [
  {
    id: "cycles", type: "web",
    title: "Bicycle atelier",
    sector: "Custom bicycle shop", context: "Internship", year: "2026",
    role: "Design and front-end",
    summary: "A redesign that lets the workshop's photography carry the brand: builder directory, a frame configurator you can play with, a members' club and a shop that reads like a magazine.",
    tags: ["HTML", "CSS", "JavaScript"],
    view: { kind: "desktop", url: "atelier-cycles.example", pages: [{ src: S + "bicycle.webp", alt: "Full home page of the bicycle shop: hero quote over a shopfront, three ways into the shop, a directory of frame builders, a frame configurator, new arrivals, workshop services and the members' club", h: 6580 }] },
  },
  {
    id: "relay", type: "product", featured: 2,
    title: "Agent relay console",
    sector: "AI messaging platform", context: "Internship", year: "2026",
    role: "Full-stack and interface design",
    summary: "An operator console for a platform where AI agents hand work to each other. One rail surfaces what will not fix itself: dead deliveries, failing webhooks, idle agents, overdue plans.",
    tags: ["Laravel", "Stripe", "Tailwind", "MCP"],
    view: { kind: "desktop", url: "console.relay.example", pages: [{ src: S + "relay.webp", alt: "Operator overview with counters, a deliveries chart and a needs-attention list; the message bus with its dead-letter queue; and a dark account list", h: 2379 }] },
  },
  {
    id: "bakery", type: "web",
    title: "Bakery & patisserie",
    sector: "French-Japanese bakery café", context: "Internship", year: "2026",
    role: "Design and front-end",
    summary: "A colonial bungalow, a stone oven and fifteen kinds of bread. Oversized type over the house, a filterable bake list and a warm, slow scroll.",
    tags: ["HTML", "CSS", "JavaScript"],
    view: { kind: "desktop", url: "maison-levee.example", pages: [{ src: S + "bakery.webp", alt: "Full home page of the bakery: a giant wordmark over the bungalow, freshly baked pastries, breads and cakes sections in burgundy, a filterable bake list and a visit section", h: 5682 }] },
  },
  {
    id: "bar", type: "web", featured: 1,
    title: "Cocktail bar & kitchen",
    sector: "Peruvian-Spanish bar", context: "Internship", year: "2026",
    role: "Design and front-end",
    summary: "Dinner that turns into a dance floor. A live 'this week' programme, private-event enquiries and a menu you can read in a dark room.",
    tags: ["HTML", "CSS", "JavaScript"],
    view: { kind: "desktop", url: "bar-altiplano.example", pages: [{ src: S + "bar.webp", alt: "Full home page of the bar: a crowd under the headline 'Good food. Great drinks. Late nights.', a weekly programme of events, menus and private events", h: 5482 }] },
  },
  {
    id: "cafe", type: "web", featured: 3,
    title: "Japandi café",
    sector: "Specialty coffee", context: "Internship", year: "2026",
    role: "Design and front-end",
    summary: "Warm Japandi in a luxury register: quiet serif type, slow photography and a menu that works on a phone.",
    tags: ["React", "Vite", "Tailwind"],
    view: { kind: "desktop", url: "hearth-cafe.example", pages: [{ src: S + "cafe.webp", alt: "Full home page of the café: latte art beside the headline 'Warmth in every sip', a dark menu section, the room, a gallery and opening hours", h: 4642 }] },
  },
  {
    id: "tapas", type: "web",
    title: "Tapas bar",
    sector: "Spanish restaurant", context: "Internship", year: "2026",
    role: "Design and front-end",
    summary: "The hour before dinner, made into a website: house signatures, a vermouth list and reviews, in candlelit browns and an engraved serif.",
    tags: ["HTML", "CSS", "JavaScript"],
    view: { kind: "desktop", url: "casa-tapas.example", pages: [{ src: S + "tapas.webp", alt: "Full home page of the tapas bar: a leafy courtyard hero, the story, house signatures, the drinks list, reviews and a reservation call", h: 4352 }] },
  },
  {
    id: "grill", type: "web",
    title: "Heritage steakhouse",
    sector: "Restaurant group, since the 1980s", context: "Internship", year: "2026",
    role: "Design and front-end",
    summary: "Three generations of regulars and a railway theme. A ticket-style table finder, signature dishes and a celebration planner in navy and red.",
    tags: ["HTML", "CSS", "JavaScript"],
    view: { kind: "desktop", url: "heritage-grill.example", pages: [{ src: S + "steakhouse.webp", alt: "Full home page of the steakhouse: 'Some journeys are worth savouring' beside an arched photo of steak, a station finder, three classic dishes and a family-story banner", h: 2314 }] },
  },
  {
    id: "attendance", type: "product",
    title: "Site attendance",
    sector: "Construction contractor", context: "Internship", year: "2026",
    role: "Mobile and backend",
    summary: "Drop a flag on a map, set a radius, and Clock in only unlocks when a worker's position overlaps it. GPS accuracy is counted in, so a weak signal indoors isn't punished.",
    tags: ["Expo", "React Native", "Express", "Leaflet"],
    view: { kind: "phone", pages: [
      { label: "Dashboard", src: P + "attendance/dashboard.webp", alt: "Boss dashboard: 10 of 14 workers on site, with clock-in times and distance from the flag", h: 3348 },
      { label: "Drop a flag", src: P + "attendance/flag.webp", alt: "Dropping a site flag on a street map with its radius circle", h: 3348 },
      { label: "Clock in", src: P + "attendance/in-range.webp", alt: "Worker page showing they are inside the flag's circle with Clock in unlocked", h: 3348 },
    ] },
  },
  {
    id: "dispatch", type: "product",
    title: "Dispatch",
    sector: "Home-services company", context: "Freelance", year: "2026",
    role: "Sole designer and developer",
    summary: "Like ride-hailing, for a company that drives its staff between client homes: the driver's route, the worker's 'I'm ready' button and the office's live board.",
    tags: ["Node.js", "PostgreSQL", "Geocoding"],
    view: { kind: "still", url: "dispatch.example", pages: [{ src: P + "dispatch/devices.webp", alt: "Driver route on a phone, office live board on a laptop, and a worker's ride status on a second phone", h: 818 }] },
  },
  {
    id: "designbot", type: "lab",
    title: "Design Bot",
    sector: "Self-initiated", context: "Personal", year: "2026",
    role: "Pipeline, prompts, curation",
    summary: "An agent pipeline that researches, builds and critiques five website concepts a day. The brands are fictional; these are a few I kept.",
    tags: ["Agents", "Headless Chrome", "Node.js"],
    view: { kind: "desktop", url: "concepts.example", pages: [
      { label: "Glass studio", src: S + "soffiato.webp", alt: "Glassblowing studio concept: a cobalt carafe over an oversized serif wordmark", h: 2148 },
      { label: "Seaweed farm", src: S + "kelp.webp", alt: "Seaweed farm concept in deep green with a large serif headline", h: 6875 },
      { label: "Photo archive", src: S + "lights.webp", alt: "Photography archive concept: night-time photographs in monochrome", h: 6875 },
      { label: "Daylight data", src: S + "ledger.webp", alt: "A data-led concept charting daylight hours", h: 6875 },
      { label: "Seed packets", src: S + "seeds.webp", alt: "A seed shop concept laid out like printed seed packets", h: 6528 },
    ] },
  },
  {
    id: "studio", type: "lab",
    title: "Studio HQ",
    sector: "Self-initiated", context: "Personal", year: "2026",
    role: "Everything",
    summary: "My workspace kept as a pixel-art room: every project a card with a live thumbnail, every running coding agent an owl, a focus timer that lights the windows.",
    tags: ["Canvas", "Node.js", "Pixel art"],
    view: { kind: "still", url: "localhost:4000", pages: [{ src: P + "studio-hq/room.webp", alt: "Pixel-art studio room with a whiteboard greeting, project monitor, red telephone, clock, aquarium and a cat on a rug", h: 944 }] },
  },
  {
    id: "florist", type: "lab",
    title: "ASCII Florist",
    sector: "Self-initiated", context: "Personal", year: "2026",
    role: "Everything",
    summary: "Describe a bouquet in plain words and it grows out of coloured characters, swaying in a wind you can turn up.",
    tags: ["Canvas 2D", "Vanilla JS"],
    view: { kind: "still", url: "florist.example", pages: [{ src: P + "ascii/florist.webp", alt: "A bouquet of lilies drawn in glowing coloured ASCII characters inside a vase", h: 1000 }] },
  },
];
