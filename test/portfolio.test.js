import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPortfolio } from '../src/portfolio.js';

const prices = { ACME: 120, GLMR: 5 };
const priceOf = (symbol) => prices[symbol];

test('buying adds shares and tracks average cost', () => {
  const p = createPortfolio();
  p.buy('ACME', 10, 100);
  p.buy('ACME', 10, 110);
  const [holding] = p.summary(priceOf).holdings;
  assert.equal(holding.quantity, 20);
  assert.equal(holding.averageCost, 105);
});

test('unrealised P/L is current value minus cost basis', () => {
  const p = createPortfolio();
  p.buy('ACME', 10, 100); // cost 1000, worth 1200
  p.buy('GLMR', 100, 6); // cost 600, worth 500
  const summary = p.summary(priceOf);
  const acme = summary.holdings.find((h) => h.symbol === 'ACME');
  const glmr = summary.holdings.find((h) => h.symbol === 'GLMR');
  assert.equal(acme.currentValue, 1200);
  assert.equal(acme.unrealisedPL, 200);
  assert.equal(glmr.currentValue, 500);
  assert.equal(glmr.unrealisedPL, -100);
  assert.equal(summary.totalValue, 1700);
  assert.equal(summary.totalPL, 100);
});

test('selling reduces quantity but keeps the average cost', () => {
  const p = createPortfolio();
  p.buy('ACME', 10, 100);
  p.buy('ACME', 10, 110);
  p.sell('ACME', 5);
  const [holding] = p.summary(priceOf).holdings;
  assert.equal(holding.quantity, 15);
  assert.equal(holding.averageCost, 105);
});

test('selling everything removes the holding', () => {
  const p = createPortfolio();
  p.buy('ACME', 3, 100);
  p.sell('ACME', 3);
  assert.deepEqual(p.summary(priceOf).holdings, []);
  assert.equal(p.quantityOf('ACME'), 0);
});

test('overselling is rejected with a 400 and changes nothing', () => {
  const p = createPortfolio();
  p.buy('ACME', 2, 100);
  assert.throws(() => p.sell('ACME', 3), { status: 400, message: /only 2 held/ });
  assert.throws(() => p.sell('GLMR', 1), { status: 400, message: /only 0 held/ });
  assert.equal(p.quantityOf('ACME'), 2);
});

test('invalid quantities are rejected', () => {
  const p = createPortfolio();
  for (const bad of [0, -1, 1.5, '3', null, undefined, NaN]) {
    assert.throws(() => p.buy('ACME', bad, 100), { status: 400 }, `buy ${bad}`);
    assert.throws(() => p.sell('ACME', bad), { status: 400 }, `sell ${bad}`);
  }
});
