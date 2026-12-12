// Entry point for `npm start`: starts the server and moves prices every tick.

import { createServer } from './server.js';

const PORT = Number(process.env.PORT) || 3000;
const TICK_MS = 2000;

const { server, market } = createServer();
const ticker = setInterval(() => market.tick(), TICK_MS);

server.listen(PORT, () => {
  console.log(`Ticker Tape running at http://localhost:${PORT}`);
});

// Shut down cleanly on Ctrl+C or a kill signal.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    clearInterval(ticker);
    server.closeAllConnections();
    server.close(() => process.exit(0));
  });
}
