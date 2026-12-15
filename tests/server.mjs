// Tiny static server for the smoke tests. Mirrors GitHub Pages for this repo:
// the site lives under /Portfolio/, and unknown paths get 404.html with a 404 status.
// Usage: node tests/server.mjs [port]   (default 4173, or $PORT)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BASE = "/Portfolio/";
const PORT = Number(process.argv[2] || process.env.PORT || 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".webp": "image/webp", ".webmanifest": "application/manifest+json",
  ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
};
const BLOCKED = /(^|[\\/])(tests|node_modules|test-results|playwright-report)([\\/]|$)|(^|[\\/])\./;

async function file(path) {
  try {
    const s = await stat(path);
    if (s.isDirectory()) return file(join(path, "index.html"));
    return { path, body: await readFile(path) };
  } catch { return null; }
}

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/" || url.pathname === "/Portfolio") {
    res.writeHead(301, { Location: BASE }).end();
    return;
  }
  let found = null;
  if (url.pathname.startsWith(BASE)) {
    const rel = normalize(decodeURIComponent(url.pathname.slice(BASE.length)));
    if (!rel.startsWith("..") && !BLOCKED.test(rel)) found = await file(join(ROOT, rel));
  }
  const status = found ? 200 : 404;
  if (!found) found = await file(join(ROOT, "404.html"));
  res.writeHead(status, {
    "Content-Type": TYPES[extname(found.path)] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  res.end(req.method === "HEAD" ? undefined : found.body);
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Serving ${ROOT.replace(new RegExp(`\\${sep}$`), "")} at http://127.0.0.1:${PORT}${BASE}`);
});
