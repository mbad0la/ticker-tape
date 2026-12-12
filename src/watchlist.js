// Watchlist: an ordered set of symbols the user wants to keep an eye on.

import { badRequest, notFound } from './errors.js';

export function createWatchlist(initial = []) {
  const symbols = new Set(initial);

  return {
    list() {
      return [...symbols];
    },

    add(symbol) {
      if (symbols.has(symbol)) {
        throw badRequest(`${symbol} is already on the watchlist`);
      }
      symbols.add(symbol);
    },

    remove(symbol) {
      if (!symbols.delete(symbol)) {
        throw notFound(`${symbol} is not on the watchlist`);
      }
    },
  };
}
