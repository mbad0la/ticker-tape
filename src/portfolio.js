// Portfolio logic: buying, selling and profit/loss maths. Pure and in-memory;
// prices are passed in so this module never talks to the market directly.

import { badRequest } from './errors.js';
import { round2 } from './market.js';

// Throws a 400 error unless `quantity` is a positive whole number.
export function validateQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw badRequest('quantity must be a positive whole number');
  }
}

export function createPortfolio() {
  // symbol -> { quantity, totalCost }
  const holdings = new Map();

  return {
    buy(symbol, quantity, price) {
      validateQuantity(quantity);
      const holding = holdings.get(symbol) ?? { quantity: 0, totalCost: 0 };
      holding.quantity += quantity;
      holding.totalCost += quantity * price;
      holdings.set(symbol, holding);
    },

    sell(symbol, quantity) {
      validateQuantity(quantity);
      const holding = holdings.get(symbol);
      const owned = holding?.quantity ?? 0;
      if (quantity > owned) {
        throw badRequest(`cannot sell ${quantity} ${symbol}: only ${owned} held`);
      }
      // Selling keeps the average cost of the remaining shares unchanged.
      const averageCost = holding.totalCost / holding.quantity;
      holding.quantity -= quantity;
      holding.totalCost = holding.quantity * averageCost;
      if (holding.quantity === 0) holdings.delete(symbol);
    },

    quantityOf(symbol) {
      return holdings.get(symbol)?.quantity ?? 0;
    },

    // Values every holding using `priceOf(symbol)` and adds up the totals.
    summary(priceOf) {
      const rows = [...holdings].map(([symbol, h]) => {
        const price = priceOf(symbol);
        const currentValue = round2(h.quantity * price);
        const costBasis = round2(h.totalCost);
        return {
          symbol,
          quantity: h.quantity,
          averageCost: round2(h.totalCost / h.quantity),
          price,
          currentValue,
          unrealisedPL: round2(currentValue - costBasis),
        };
      });
      const totalValue = round2(rows.reduce((sum, r) => sum + r.currentValue, 0));
      const totalPL = round2(rows.reduce((sum, r) => sum + r.unrealisedPL, 0));
      return { holdings: rows, totalValue, totalPL };
    },
  };
}
