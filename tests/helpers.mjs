// What the tests share: the site served from this machine, and a phone-sized
// page that can't reach anything else.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { webkit, chromium, devices } from 'playwright';

// SITE points the same tests at another copy of the site.
export const ROOT = process.env.SITE || fileURLToPath(new URL('..', import.meta.url));
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.pdf': 'application/pdf',
};

export async function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(normalize(new URL(req.url, 'http://x').pathname));
    try {
      const body = await readFile(join(ROOT, path === '/' ? 'index.html' : path));
      const head = { 'Content-Type': TYPES[extname(path)] || 'text/html', 'Accept-Ranges': 'bytes' };
      // Safari's engine only plays a video it can ask for in pieces
      const range = /^bytes=(\d+)-(\d*)/.exec(req.headers.range || '');
      if (!range) { res.writeHead(200, head); return res.end(body); }
      const from = +range[1], to = Math.min(range[2] ? +range[2] : Infinity, body.length - 1);
      res.writeHead(206, { ...head, 'Content-Range': `bytes ${from}-${to}/${body.length}` });
      res.end(body.subarray(from, to + 1));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); } };
}

// webkit is Safari's engine; it is not a real iPhone.
export const ENGINES = { webkit, chromium };
const PHONE = { ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 };

// Opens the site on a phone-sized page. Every request that would leave this
// machine, and everything that isn't a plain read, is answered here and listed
// in page.outside. `answer` can supply the reply: it gets the address.
export async function open(browser, url, { answer = () => null, before = null, ...options } = {}) {
  const ctx = await browser.newContext({ ...PHONE, ...options });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10_000);
  page.errors = [];
  page.outside = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
  await ctx.route('**/*', route => {
    const req = route.request();
    if (req.url().startsWith(url) && req.method() === 'GET') return route.fallback();
    page.outside.push(`${req.method()} ${req.url()}`);
    const reply = answer(req.url());
    if (reply) return route.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(reply) });
    const type = { stylesheet: 'text/css', script: 'text/javascript', document: 'text/html' }[req.resourceType()];
    return type ? route.fulfill({ contentType: type, body: '' }) : route.fulfill({ status: 204 });
  });
  if (before) await before(page);
  await page.goto(url);
  return page;
}

// What makes the page wider than the screen, so that it can be dragged
// sideways. Empty when nothing does.
export const sideways = page => page.evaluate(() => {
  const root = document.scrollingElement, width = document.documentElement.clientWidth;
  root.scrollTo({ left: 500, behavior: 'instant' });
  const moved = root.scrollLeft;
  root.scrollTo({ left: 0, behavior: 'instant' });
  if (!moved && root.scrollWidth <= width) return [];
  const wide = [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > width + 0.5);
  return [`${width}px screen, ${root.scrollWidth}px page`, ...wide.map(el => `${el.tagName.toLowerCase()}.${el.getAttribute('class')}`).slice(0, 8)];
});

// The controls a fingertip can miss. A 44px target answers 21px out from its
// middle in every direction, so this presses there and sees what it hits.
export const smallTargets = (page, selector) => page.evaluate(selector => {
  const missed = [];
  for (const el of document.querySelectorAll(selector)) {
    if (!el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') continue;
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const box = el.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const hits = ([dx, dy]) => {
      const at = document.elementFromPoint(x + dx, y + dy);
      return at && el.contains(at);
    };
    if ([[0, 0], [-21, 0], [21, 0], [0, -21], [0, 21]].every(hits)) continue;
    const name = el.getAttribute('aria-label') || el.textContent.trim() || el.className;
    missed.push(`${name} (${Math.round(box.width)}x${Math.round(box.height)})`);
  }
  return missed;
}, selector);

export const shot = (page, name) =>
  process.env.SHOTS ? page.screenshot({ path: join(process.env.SHOTS, name + '.jpg'), type: 'jpeg', quality: 60 }) : null;
