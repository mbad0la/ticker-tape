import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMarket, createRng, TICKERS } from '../src/market.js';

test('the same seed produces the same random sequence', () => {
  const a = createRng(7);
  const b = createRng(7);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});

test('different seeds produce different sequences', () => {
  assert.notEqual(createRng(1)(), createRng(2)());
});

test('markets with the same seed move identically', () => {
  const a = createMarket({ seed: 123 });
  const b = createMarket({ seed: 123 });
  for (let i = 0; i < 20; i++) {
    a.tick();
    b.tick();
  }
  assert.deepEqual(a.getQuotes(), b.getQuotes());
});

test('quotes start at the opening price with zero change', () => {
  const quotes = createMarket().getQuotes();
  assert.equal(quotes.length, TICKERS.length);
  for (const q of quotes) {
    assert.equal(q.change, 0);
    assert.equal(q.changePercent, 0);
  }
});

test('ticking moves prices, stays positive and reports change from open', () => {
  const market = createMarket({ seed: 99 });
  market.tick();
  const quote = market.getQuote('ACME');
  assert.notEqual(quote.price, 142.5);
  assert.ok(quote.price > 0);
  assert.equal(quote.change, Math.round((quote.price - 142.5) * 100) / 100);
});

test('getQuote is case-insensitive and returns null for unknown symbols', () => {
  const market = createMarket();
  assert.equal(market.getQuote('acme').symbol, 'ACME');
  assert.equal(market.getQuote('NOPE'), null);
});
