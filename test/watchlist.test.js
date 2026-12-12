import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWatchlist } from '../src/watchlist.js';

test('starts with the initial symbols', () => {
  assert.deepEqual(createWatchlist(['ACME']).list(), ['ACME']);
  assert.deepEqual(createWatchlist().list(), []);
});

test('add appends symbols in order', () => {
  const w = createWatchlist();
  w.add('ACME');
  w.add('DUNE');
  assert.deepEqual(w.list(), ['ACME', 'DUNE']);
});

test('adding a duplicate is rejected with a 400', () => {
  const w = createWatchlist(['ACME']);
  assert.throws(() => w.add('ACME'), { status: 400, message: /already/ });
  assert.deepEqual(w.list(), ['ACME']);
});

test('remove deletes a symbol', () => {
  const w = createWatchlist(['ACME', 'DUNE']);
  w.remove('ACME');
  assert.deepEqual(w.list(), ['DUNE']);
});

test('removing a symbol that is not there is a 404', () => {
  const w = createWatchlist();
  assert.throws(() => w.remove('ACME'), { status: 404 });
});
