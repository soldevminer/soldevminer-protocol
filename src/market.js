// Live board. The trending rows follow REG.market only; the CA record affects row #1 alone.
import { roll, reduced, spring } from './motion.js';

const REG = window.REG;
const CA = REG.ca.state === 'stated' && REG.ca.value ? REG.ca.value : null;
const LOGO = 'brand/logo.png';
const $ = (id) => document.getElementById(id);
const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const money = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });
const usd = (n) => `$${money.format(n)}`;
const price = (n) => (n >= 1 ? `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}` : `$${n.toLocaleString('en-US', { maximumSignificantDigits: 4, maximumFractionDigits: 12 })}`);
const pct = (n) => `${n > 0 ? '+' : ''}${n.toFixed(2)}%`;
// Third-party names may carry years or dates; the page shows none.
const clean = (s) => String(s ?? '').replace(/\b\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}\b|\b(19|20)\d{2}\b/g, '').trim();

async function getJSON(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

const bestPair = (pairs, address) => (pairs ?? [])
  .filter((p) => p?.chainId === 'solana' && (!address || p.baseToken?.address === address))
  .sort((a, b) => (b.volume?.h24 ?? 0) - (a.volume?.h24 ?? 0))[0];

const fields = (pair) => ({
  symbol: clean(pair?.baseToken?.symbol) || null,
  name: clean(pair?.baseToken?.name) || null,
  price: num(pair?.priceUsd),
  change: num(pair?.priceChange?.h24),
  volume: num(pair?.volume?.h24),
  liquidity: num(pair?.liquidity?.usd),
  image: pair?.info?.imageUrl || null,
});

let trending = null;
const own = { dex: null, pump: null };

function tile(symbol) {
  const s = document.createElement('span');
  s.className = 'face';
  s.textContent = (symbol || '?').charAt(0).toUpperCase();
  return s;
}
/** Tries each source in turn, then the letter tile. */
function face(sources, symbol) {
  const list = sources.filter(Boolean);
  if (!list.length) return tile(symbol);
  const img = new Image();
  img.className = 'face';
  img.alt = '';
  img.referrerPolicy = 'no-referrer';
  let i = 0;
  img.onerror = () => { i += 1; if (i < list.length) img.src = list[i]; else img.replaceWith(tile(symbol)); };
  img.src = list[0];
  return img;
}

const nodes = new Map();
function rowFor(key, sources, symbol) {
  let li = nodes.get(key);
  if (!li) {
    li = document.createElement('li');
    li.dataset.key = key;
    li.innerHTML = '<span></span><div class="coin"><i></i><div><b></b><small></small></div></div><span></span><span></span><span></span><span></span>';
    nodes.set(key, li);
  }
  const sig = sources.filter(Boolean).join('|') || `tile:${symbol}`;
  if (li.dataset.face !== sig) {
    li.dataset.face = sig;
    li.querySelector('.coin').firstElementChild.replaceWith(face(sources, symbol));
  }
  return li;
}
function put(el, value, show) {
  if (value === null || value === undefined) { el._to = undefined; el.textContent = '–'; el.classList.remove('up', 'down'); return; }
  roll(el, value, show);
}
function fill(li, rank, d) {
  const [r, coin, p, c, v, l] = li.children;
  r.textContent = rank;
  coin.querySelector('b').textContent = d.symbol || '–';
  coin.querySelector('small').textContent = d.name || '–';
  put(p, d.price, price);
  put(c, d.change, pct);
  c.classList.toggle('up', d.change > 0);
  c.classList.toggle('down', d.change < 0);
  put(v, d.volume, usd);
  put(l, d.liquidity, usd);
}

function ownRow() {
  const li = rowFor('own', CA ? [own.pump?.image_uri, own.dex?.image, LOGO] : [LOGO], CA ? own.dex?.symbol : 'S');
  li.classList.add('own', 'spot');
  if (!CA) {
    li.setAttribute('aria-disabled', 'true');
    li.children[0].textContent = '1';
    li.querySelector('.coin b').textContent = '· · · · ·';
    li.querySelector('.coin small').textContent = 'Own token slot';
    [...li.children].slice(2).forEach((el) => { el.textContent = '· · · · ·'; });
    return li;
  }
  const d = own.dex ?? fields(null);
  fill(li, '1', { ...d, symbol: d.symbol || clean(own.pump?.symbol), name: d.name || clean(own.pump?.name) });
  [['mPrice', d.price, price], ['mChange', d.change, pct], ['mVol', d.volume, usd], ['mLiq', d.liquidity, usd]].forEach(([id, v, f]) => put($(id), v, f));
  return li;
}

function cascade(list) {
  if (reduced()) return;
  const { values, duration } = spring(190, 20);
  const frames = values.map((x) => ({ opacity: Math.min(1, Math.max(0, x)), transform: `translateY(${((1 - x) * 18).toFixed(2)}px)` }));
  list.forEach((el, i) => el.animate(frames, { duration, delay: i * 60, fill: 'backwards' }));
}

let shownReal = false;
function draw() {
  const board = $('board');
  const first = ownRow();
  let rest;
  if (trending === null) {
    rest = Array.from({ length: 9 }, () => {
      const li = document.createElement('li');
      li.className = 'skeleton';
      li.innerHTML = '<span><span class="sk"></span></span>'.concat('<div class="coin"><span class="sk"></span></div>', '<span><span class="sk"></span></span>'.repeat(4));
      return li;
    });
  } else {
    rest = trending.filter((t) => t.address !== CA).slice(0, 9).map((t, i) => {
      const li = rowFor(t.address, [t.image], t.symbol);
      fill(li, String(i + 2), t);
      return li;
    });
  }
  const want = [first, ...rest];
  // Move only what changed so running animations are not restarted each refresh.
  want.forEach((li, i) => { if (board.children[i] !== li) board.insertBefore(li, board.children[i] ?? null); });
  while (board.children.length > want.length) board.lastChild.remove();
  if (trending && !shownReal) { shownReal = true; cascade(rest); }
}

function ticker() {
  if (!trending?.length) return;
  const ul = $('ticker');
  const make = (t) => {
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = t.symbol || '–';
    const p = document.createElement('span');
    p.textContent = t.price === null ? '–' : price(t.price);
    const c = document.createElement('span');
    c.textContent = t.change === null ? '–' : pct(t.change);
    c.className = t.change > 0 ? 'up' : t.change < 0 ? 'down' : '';
    li.append(face([t.image], t.symbol), b, p, c);
    return li;
  };
  const twice = !reduced();
  const items = trending.map(make);
  if (twice) items.push(...trending.map(make).map((li) => { li.setAttribute('aria-hidden', 'true'); return li; }));
  ul.replaceChildren(...items);
  ul.classList.toggle('run', twice);
}

async function loadTrending() {
  const list = await getJSON(REG.market.boosts);
  const seen = new Set();
  const top = (Array.isArray(list) ? list : [])
    .filter((t) => t.chainId === 'solana' && t.tokenAddress && !seen.has(t.tokenAddress) && seen.add(t.tokenAddress))
    .sort((a, b) => (b.totalAmount ?? 0) - (a.totalAmount ?? 0))
    .slice(0, 10);
  if (!top.length) throw new Error('empty list');
  const before = new Map((trending ?? []).map((t) => [t.address, t]));
  let failed = 0;
  const next = await Promise.all(top.map(async (t) => {
    const address = t.tokenAddress;
    try {
      const pair = bestPair(await getJSON(REG.market.token + address), address);
      if (!pair) throw new Error('no pair');
      const row = fields(pair);
      return { address, ...row, symbol: row.symbol ?? address.slice(0, 4) };
    } catch {
      failed += 1;
      return before.get(address) ?? { address, ...fields(null), symbol: address.slice(0, 4) };
    }
  }));
  if (failed === top.length) throw new Error('every lookup failed');
  trending = next;
  draw();
  ticker();
}

async function loadOwn() {
  if (!CA) return;
  // Independent requests: each paints as soon as it lands, neither waits for the other.
  const dex = getJSON(REG.market.own + CA).then((j) => {
    const pair = bestPair(j?.pairs, CA);
    if (!pair) throw new Error('no pair');
    own.dex = fields(pair);
    draw();
  });
  const pump = getJSON(REG.market.pump + CA).then((j) => { own.pump = j; draw(); });
  const [d] = await Promise.allSettled([dex, pump]);
  if (d.status === 'rejected') throw d.reason;
}

/** Each source polls on its own: 60s when healthy, backoff 5/10/20/40/60s after failures. */
function poller(run, label) {
  let timer = null, fails = 0, busy = false;
  const cycle = async () => {
    clearTimeout(timer);
    if (document.hidden || busy) return;
    busy = true;
    try { await run(); fails = 0; note(label, null); }
    catch { fails += 1; note(label, `${label} unreachable –`); }
    busy = false;
    if (!document.hidden) timer = setTimeout(cycle, fails ? Math.min(60000, 5000 * 2 ** (fails - 1)) : 60000);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else cycle(); });
  cycle();
}

const problems = new Map();
function note(label, text) {
  if (text) problems.set(label, text); else problems.delete(label);
  $('marketNote').textContent = [...problems.values()].join(' · ');
  if (text && label === 'Trending feed' && trending === null) {
    // No good data yet: replace skeletons with dashes.
    document.querySelectorAll('#board .skeleton .sk').forEach((s) => s.replaceWith('–'));
    $('ticker').replaceChildren(Object.assign(document.createElement('li'), { textContent: '–' }));
  }
}

export function startMarket() {
  draw();
  if (REG.market.state !== 'stated') return;
  poller(loadTrending, 'Trending feed');
  if (CA) poller(loadOwn, 'Own token feed');
}
