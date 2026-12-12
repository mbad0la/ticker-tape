import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';

let server;
let baseUrl;

before(async () => {
  ({ server } = createServer());
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

async function call(method, path, body) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

test('GET /api/quotes lists every ticker', async () => {
  const { status, data } = await call('GET', '/api/quotes');
  assert.equal(status, 200);
  assert.equal(data.length, 8);
  assert.deepEqual(Object.keys(data[0]), ['symbol', 'name', 'price', 'change', 'changePercent']);
});

test('GET /api/quotes/:symbol returns one quote or 404', async () => {
  assert.equal((await call('GET', '/api/quotes/dune')).data.symbol, 'DUNE');
  const missing = await call('GET', '/api/quotes/ZZZZ');
  assert.equal(missing.status, 404);
  assert.match(missing.data.error, /unknown symbol/);
});

test('buy then sell through the API, with validation', async () => {
  const bought = await call('POST', '/api/portfolio/buy', { symbol: 'hops', quantity: 4 });
  assert.equal(bought.status, 200);
  assert.equal(bought.data.holdings[0].quantity, 4);

  const oversell = await call('POST', '/api/portfolio/sell', { symbol: 'HOPS', quantity: 5 });
  assert.equal(oversell.status, 400);
  assert.match(oversell.data.error, /only 4 held/);

  const badQty = await call('POST', '/api/portfolio/buy', { symbol: 'HOPS', quantity: -2 });
  assert.equal(badQty.status, 400);

  const badSymbol = await call('POST', '/api/portfolio/buy', { symbol: 'NOPE', quantity: 1 });
  assert.equal(badSymbol.status, 400);

  const sold = await call('POST', '/api/portfolio/sell', { symbol: 'HOPS', quantity: 4 });
  assert.deepEqual(sold.data.holdings, []);
});

test('watchlist add, duplicate and remove', async () => {
  assert.deepEqual((await call('POST', '/api/watchlist', { symbol: 'fjrd' })).data, ['ACME', 'GLMR', 'FJRD']);
  assert.equal((await call('POST', '/api/watchlist', { symbol: 'FJRD' })).status, 400);
  assert.deepEqual((await call('DELETE', '/api/watchlist/FJRD')).data, ['ACME', 'GLMR']);
  assert.equal((await call('DELETE', '/api/watchlist/FJRD')).status, 404);
});

test('serves the static page at /', async () => {
  const res = await fetch(baseUrl + '/');
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<title>Ticker Tape<\/title>/);
});
