# Ticker Tape

A tiny mock stock market app. Eight fictional companies, prices that wander
around on a seeded random walk, a portfolio you can buy into and sell out of,
and a watchlist. Everything lives in memory and resets when the server
restarts.

There is no real market data, no network calls and no API keys. There are no
dependencies either: just Node.js and its built-in modules.

## Requirements

Node.js 20 or newer (developed on Node 26).

## Run it

```sh
npm start            # http://localhost:3000
PORT=8080 npm start  # pick another port
```

Prices move every 2 seconds and the page refreshes every 3 seconds.

## Test it

```sh
npm test
```

Tests use the built-in `node:test` runner. The pure modules are tested
directly; `test/server.test.js` starts the server on a random port and calls
the API over HTTP.

## Project layout

```
src/
  market.js     fictional tickers + seeded random-walk prices
  portfolio.js  buy/sell rules and profit/loss maths
  watchlist.js  add/remove symbols
  errors.js     errors that carry an HTTP status
  router.js     API routes -> handlers
  server.js     HTTP server, JSON bodies, static files
  index.js      entry point for `npm start`
public/
  index.html    the single page
  styles.css
  app.js        vanilla JS that calls the API
test/           node:test suites
```

## API

All responses are JSON. Errors look like `{ "error": "message" }`.
Symbols are case-insensitive.

| Method | Path | Body | Returns |
| ------ | ---- | ---- | ------- |
| GET | `/api/quotes` | | All quotes: `symbol`, `name`, `price`, `change`, `changePercent` |
| GET | `/api/quotes/:symbol` | | One quote, or 404 for an unknown symbol |
| GET | `/api/portfolio` | | `{ holdings, totalValue, totalPL }`; each holding has `quantity`, `averageCost`, `price`, `currentValue`, `unrealisedPL` |
| POST | `/api/portfolio/buy` | `{ "symbol": "ACME", "quantity": 5 }` | Updated portfolio; 400 for an unknown symbol or a quantity that is not a positive whole number |
| POST | `/api/portfolio/sell` | `{ "symbol": "ACME", "quantity": 2 }` | Updated portfolio; 400 for bad input or selling more than you hold |
| GET | `/api/watchlist` | | Array of symbols |
| POST | `/api/watchlist` | `{ "symbol": "DUNE" }` | Updated watchlist; 400 if unknown or already watched |
| DELETE | `/api/watchlist/:symbol` | | Updated watchlist; 404 if not on the list |

Example:

```sh
curl -s localhost:3000/api/quotes/acme
curl -s -X POST localhost:3000/api/portfolio/buy \
  -H 'Content-Type: application/json' -d '{"symbol":"ACME","quantity":3}'
```

## Ideas for small changes

Each of these is independent and small enough for a single branch:

1. **Sort the quotes table**: click a column header to sort by symbol, price or % change.
2. **Daily high/low column**: track each ticker's highest and lowest price since open and show them in the quotes table and API.
3. **Price alerts**: let the user set a target price on a watchlist item and highlight it when the price crosses the target.
4. **Dark mode toggle**: a button that switches the page to a dark colour scheme and remembers the choice in `localStorage`.
5. **CSV export of the portfolio**: a `GET /api/portfolio.csv` endpoint plus a "Download CSV" button.
6. **Allocation per holding**: show what percentage of the total portfolio value each holding represents.
7. **Cash balance**: start with a fixed amount of cash, reduce it on buys, increase it on sells, and reject buys you cannot afford.
8. **Trade history**: record each buy and sell with a timestamp and show the last ten trades on the page.

## License

MIT, see [LICENSE](LICENSE).
