// Mock market data: a fixed set of fictional companies whose prices follow a
// seeded random walk. The same seed always produces the same prices, which
// keeps the tests stable.

export const TICKERS = [
  { symbol: 'ACME', name: 'Acme Rocket Works', price: 142.5 },
  { symbol: 'BLZR', name: 'Blazer Solar Farms', price: 38.2 },
  { symbol: 'CRNC', name: 'Cranberry Cloud Inc.', price: 211.75 },
  { symbol: 'DUNE', name: 'Dune Desert Logistics', price: 17.9 },
  { symbol: 'EMBR', name: 'Ember Coffee Roasters', price: 54.1 },
  { symbol: 'FJRD', name: 'Fjord Shipping Co.', price: 96.3 },
  { symbol: 'GLMR', name: 'Glimmer Optics', price: 7.45 },
  { symbol: 'HOPS', name: 'Hopscotch Toys Ltd.', price: 63.0 },
];

// Mulberry32: a tiny, fast, deterministic pseudo-random number generator.
export function createRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const round2 = (n) => Math.round(n * 100) / 100;

// Creates an independent market. `volatility` is the maximum fractional move
// per tick (0.02 = up to +/-2%).
export function createMarket({ seed = 42, volatility = 0.02 } = {}) {
  const rng = createRng(seed);
  const stocks = new Map(
    TICKERS.map((t) => [t.symbol, { ...t, open: t.price }]),
  );

  function toQuote(stock) {
    const change = round2(stock.price - stock.open);
    return {
      symbol: stock.symbol,
      name: stock.name,
      price: stock.price,
      change,
      changePercent: round2((change / stock.open) * 100),
    };
  }

  return {
    // Advance every price by one random step. Prices never drop below 0.01.
    tick() {
      for (const stock of stocks.values()) {
        const move = (rng() * 2 - 1) * volatility;
        stock.price = Math.max(0.01, round2(stock.price * (1 + move)));
      }
    },

    getQuotes() {
      return [...stocks.values()].map(toQuote);
    },

    // Returns the quote for a symbol (case-insensitive), or null if unknown.
    getQuote(symbol) {
      const stock = stocks.get(String(symbol).toUpperCase());
      return stock ? toQuote(stock) : null;
    },

    has(symbol) {
      return stocks.has(String(symbol).toUpperCase());
    },
  };
}
