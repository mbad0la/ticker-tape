// HTTP plumbing: JSON API via the router, plus static files from public/.

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpError, badRequest, notFound } from './errors.js';
import { createMarket } from './market.js';
import { createPortfolio } from './portfolio.js';
import { createRouter } from './router.js';
import { createWatchlist } from './watchlist.js';

const PUBLIC_DIR = fileURLToPath(new URL('../public/', import.meta.url));
const MAX_BODY_BYTES = 10_000;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY_BYTES) throw badRequest('request body too large');
  }
  if (raw === '') return {};
  try {
    const body = JSON.parse(raw);
    if (body === null || typeof body !== 'object') throw new Error();
    return body;
  } catch {
    throw badRequest('request body must be a JSON object');
  }
}

async function serveStatic(res, pathname) {
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  const fullPath = normalize(join(PUBLIC_DIR, file));
  if (!fullPath.startsWith(PUBLIC_DIR)) throw notFound('not found');
  try {
    const content = await readFile(fullPath);
    const type = CONTENT_TYPES[extname(fullPath)] ?? 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    res.end(content);
  } catch {
    throw notFound('not found');
  }
}

// Builds an http.Server with fresh in-memory state. Pass your own market,
// portfolio or watchlist (e.g. in tests) to control the data.
export function createServer({
  market = createMarket(),
  portfolio = createPortfolio(),
  watchlist = createWatchlist(['ACME', 'GLMR']),
} = {}) {
  const match = createRouter({ market, portfolio, watchlist });

  const server = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    try {
      if (!pathname.startsWith('/api/')) {
        if (req.method !== 'GET') throw notFound('not found');
        return await serveStatic(res, pathname);
      }
      const route = match(req.method, pathname);
      if (!route) throw notFound(`no route for ${req.method} ${pathname}`);
      const body = req.method === 'POST' ? await readJsonBody(req) : {};
      sendJson(res, 200, await route.handler({ params: route.params, body }));
    } catch (err) {
      if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message });
      console.error(err);
      sendJson(res, 500, { error: 'internal server error' });
    }
  });

  return { server, market, portfolio, watchlist };
}
