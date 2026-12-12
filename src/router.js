// Maps HTTP method + path to a handler. Handlers receive { params, body } and
// return a plain object, which is sent back as JSON.

import { badRequest, notFound } from './errors.js';

function safeDecode(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    throw badRequest('malformed URL');
  }
}

export function createRouter({ market, portfolio, watchlist }) {
  // Reads a symbol from user input and checks that the market knows it.
  function knownSymbol(value) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw badRequest('symbol is required');
    }
    const symbol = value.trim().toUpperCase();
    if (!market.has(symbol)) throw badRequest(`unknown symbol: ${symbol}`);
    return symbol;
  }

  const portfolioView = () =>
    portfolio.summary((symbol) => market.getQuote(symbol).price);

  const routes = [
    ['GET', '/api/quotes', () => market.getQuotes()],

    ['GET', '/api/quotes/:symbol', ({ params }) => {
      const quote = market.getQuote(params.symbol);
      if (!quote) throw notFound(`unknown symbol: ${params.symbol.toUpperCase()}`);
      return quote;
    }],

    ['GET', '/api/portfolio', portfolioView],

    ['POST', '/api/portfolio/buy', ({ body }) => {
      const symbol = knownSymbol(body.symbol);
      portfolio.buy(symbol, body.quantity, market.getQuote(symbol).price);
      return portfolioView();
    }],

    ['POST', '/api/portfolio/sell', ({ body }) => {
      const symbol = knownSymbol(body.symbol);
      portfolio.sell(symbol, body.quantity);
      return portfolioView();
    }],

    ['GET', '/api/watchlist', () => watchlist.list()],

    ['POST', '/api/watchlist', ({ body }) => {
      watchlist.add(knownSymbol(body.symbol));
      return watchlist.list();
    }],

    ['DELETE', '/api/watchlist/:symbol', ({ params }) => {
      watchlist.remove(params.symbol.toUpperCase());
      return watchlist.list();
    }],
  ];

  // Returns { handler, params } for a request, or null if nothing matches.
  return function match(method, pathname) {
    const parts = pathname.split('/').filter(Boolean);
    for (const [routeMethod, pattern, handler] of routes) {
      if (routeMethod !== method) continue;
      const patternParts = pattern.split('/').filter(Boolean);
      if (patternParts.length !== parts.length) continue;
      const params = {};
      const ok = patternParts.every((p, i) => {
        if (p.startsWith(':')) {
          params[p.slice(1)] = safeDecode(parts[i]);
          return true;
        }
        return p === parts[i];
      });
      if (ok) return { handler, params };
    }
    return null;
  };
}
