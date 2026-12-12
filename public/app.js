// Ticker Tape front end: fetches from the JSON API and renders three tables.

const REFRESH_MS = 3000;
const $ = (id) => document.getElementById(id);

const money = (n) => n.toFixed(2);
const signed = (n) => (n > 0 ? '+' : '') + n.toFixed(2);
const trend = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : '');

async function api(method, path, body) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

// Creates a table cell holding text or a DOM node, with an optional class.
function cell(content, className = '') {
  const td = document.createElement('td');
  td.append(content);
  td.className = className;
  return td;
}

function row(...cells) {
  const tr = document.createElement('tr');
  tr.append(...cells);
  return tr;
}

function showMessage(text, isError = false) {
  $('message').textContent = text;
  $('message').className = isError ? 'error' : '';
}

function renderQuotes(quotes) {
  $('quotes').replaceChildren(...quotes.map((q) => {
    const watch = document.createElement('button');
    watch.textContent = 'Watch';
    watch.onclick = () => addToWatchlist(q.symbol);
    return row(
      cell(q.symbol),
      cell(q.name),
      cell(money(q.price), 'num'),
      cell(signed(q.change), `num ${trend(q.change)}`),
      cell(`${signed(q.changePercent)}%`, `num ${trend(q.change)}`),
      cell(watch, 'num'),
    );
  }));

  // Fill the trade dropdown once, keeping the user's selection afterwards.
  const select = $('trade-symbol');
  if (select.options.length === 0) {
    for (const q of quotes) select.add(new Option(q.symbol, q.symbol));
  }
}

function renderPortfolio({ holdings, totalValue, totalPL }) {
  $('portfolio').replaceChildren(...holdings.map((h) => row(
    cell(h.symbol),
    cell(String(h.quantity), 'num'),
    cell(money(h.averageCost), 'num'),
    cell(money(h.price), 'num'),
    cell(money(h.currentValue), 'num'),
    cell(signed(h.unrealisedPL), `num ${trend(h.unrealisedPL)}`),
  )));
  $('total-value').textContent = money(totalValue);
  $('total-pl').textContent = signed(totalPL);
  $('total-pl').className = `num ${trend(totalPL)}`;
}

function renderWatchlist(symbols, quotes) {
  $('watchlist').replaceChildren(...symbols.map((symbol) => {
    const quote = quotes.find((q) => q.symbol === symbol);
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = `${symbol}  ${money(quote.price)}`;
    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.onclick = () => removeFromWatchlist(symbol);
    li.append(label, remove);
    return li;
  }));
}

async function refresh() {
  try {
    const [quotes, portfolio, watchlist] = await Promise.all([
      api('GET', '/api/quotes'),
      api('GET', '/api/portfolio'),
      api('GET', '/api/watchlist'),
    ]);
    renderQuotes(quotes);
    renderPortfolio(portfolio);
    renderWatchlist(watchlist, quotes);
  } catch (err) {
    showMessage(`Could not refresh: ${err.message}`, true);
  }
}

async function addToWatchlist(symbol) {
  try {
    await api('POST', '/api/watchlist', { symbol });
    showMessage(`Added ${symbol} to the watchlist.`);
    refresh();
  } catch (err) {
    showMessage(err.message, true);
  }
}

async function removeFromWatchlist(symbol) {
  try {
    await api('DELETE', `/api/watchlist/${encodeURIComponent(symbol)}`);
    refresh();
  } catch (err) {
    showMessage(err.message, true);
  }
}

$('trade-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const action = event.submitter.dataset.action; // "buy" or "sell"
  const symbol = $('trade-symbol').value;
  const quantity = Number($('trade-quantity').value);
  try {
    await api('POST', `/api/portfolio/${action}`, { symbol, quantity });
    showMessage(`${action === 'buy' ? 'Bought' : 'Sold'} ${quantity} ${symbol}.`);
    refresh();
  } catch (err) {
    showMessage(err.message, true);
  }
});

refresh();
setInterval(refresh, REFRESH_MS);

// Dark mode toggle. The theme is applied early in index.html; this keeps the button in sync
// and remembers the choice in localStorage.
function syncThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('theme-toggle').textContent = dark ? 'Light mode' : 'Dark mode';
}

$('theme-toggle').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('theme', next);
  syncThemeButton();
});

syncThemeButton();
