import { reveal, scrollAndParallax, roll, fan } from './motion.js';
import { startMarket } from './market.js';

const REG = window.REG;
const $ = (id) => document.getElementById(id);
const whole = (n) => Math.round(n).toLocaleString('en-US');

// ---- hash routes, one document
const PAGES = ['home', 'account', 'nfts', 'market', 'transfer', 'burn', 'rewards', 'stats', 'guide'];
function route() {
  const at = PAGES.includes(location.hash.slice(2)) ? location.hash.slice(2) : 'home';
  document.documentElement.dataset.at = at;
  const tab = at === 'market' || at === 'transfer' ? 'nfts' : at;
  document.querySelectorAll('header nav a, #toAccount').forEach((a) => {
    const on = (a.getAttribute('href').slice(2) || 'home') === tab;
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  scrollTo({ top: 0, behavior: 'instant' });
}
addEventListener('hashchange', route);

// ---- contract address copy (only exists when stated)
const ca = $('ca');
if (ca.dataset.ca) {
  ca.addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(ca.dataset.ca); }
    catch {
      const box = document.createElement('textarea');
      box.value = ca.dataset.ca;
      document.body.append(box);
      box.select();
      ok = document.execCommand('copy');
      box.remove();
    }
    $('caSay').textContent = ok ? 'Copied ✓' : 'Copy blocked, select it by hand';
    setTimeout(() => { $('caSay').textContent = ''; }, 2000);
  });
}

// ---- boosters: a popover that also closes on an outside press or Escape
function openBoost(b) {
  document.querySelectorAll('[data-boost]').forEach((o) => o.setAttribute('aria-expanded', String(o === b)));
  $('boostMore').hidden = !b;
  if (!b) return;
  $('boostMore').textContent = `${b.dataset.boost} booster: not switched on. Today it counts as 1×.`;
  $('boostMore').scrollIntoView({ block: 'nearest' });
}
document.querySelectorAll('[data-boost]').forEach((b) => b.addEventListener('click', () => openBoost(b.getAttribute('aria-expanded') === 'true' ? null : b)));
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.count')) openBoost(null); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openBoost(null); });

// ---- practice rig
const rig = { workers: [], threads: 1, tries: 0, proofs: 0, batches: 0, mark: 0, markTries: 0, timer: 0, lit: 0, history: [] };
const maxThreads = Math.max(1, navigator.hardwareConcurrency || 2);
const lights = [...$('lights').children];
function paint() {
  const inBatch = rig.proofs % 30;
  const from = inBatch < rig.lit ? 0 : rig.lit;
  rig.lit = inBatch;
  lights.forEach((l, i) => {
    // Lamps that are new since the last paint come on one after another within the paint interval.
    l.style.transitionDelay = i >= from && i < inBatch ? `${Math.round(((i - from) / (inBatch - from)) * 460)}ms` : '0ms';
    l.classList.toggle('ok', i < inBatch);
    l.classList.toggle('was', i >= inBatch && rig.batches > 0);
  });
  $('left').textContent = `${inBatch} / 30`;
  $('meter').style.transform = `scaleX(${inBatch / 30})`;
  roll($('nGood'), rig.proofs, whole);
  roll($('sProofs'), rig.proofs, whole);
  $('aProofs').textContent = whole(rig.proofs);
  $('sTries').textContent = $('aTries').textContent = whole(rig.tries);
}
function closeBatch() {
  rig.batches += 1;
  $('nDone').textContent = $('aBatches').textContent = whole(rig.batches);
  const li = document.createElement('li');
  li.className = 'full new';
  li.innerHTML = `${$('batches').querySelector('svg').outerHTML}<b>Batch ${rig.batches}</b><span>30 solved</span>`;
  $('batches').prepend(li);
  $('batches').lastElementChild.remove();
  const tr = document.createElement('tr');
  tr.innerHTML = `<td>Batch ${rig.batches}</td><td>30 puzzles</td>`;
  if (rig.batches === 1) $('log').replaceChildren(tr); else $('log').prepend(tr);
  while ($('log').children.length > 20) $('log').lastElementChild.remove();
}
/** Column chart of attempts per interval, the open one outlined. */
function columns() {
  const box = $('cTries');
  if (!box.querySelector('.plot')) {
    box.innerHTML = `<div class="plot">${'<span><i></i></span>'.repeat(48)}</div><p class="tip" hidden></p>`;
    const plot = box.firstChild, tip = box.lastChild;
    const clear = () => { tip.hidden = true; plot.querySelector('.at')?.classList.remove('at'); };
    plot.addEventListener('pointermove', (e) => {
      const col = e.target.closest('span');
      clear();
      if (!col?.dataset.v) return;
      col.classList.add('at');
      tip.hidden = false;
      tip.textContent = `${whole(col.dataset.v)} attempts`;
      tip.style.left = `${Math.max(0, Math.min(col.offsetLeft - tip.offsetWidth / 2, plot.offsetWidth - tip.offsetWidth))}px`;
    });
    plot.addEventListener('pointerleave', clear);
  }
  const top = Math.max(...rig.history, 1), pad = 48 - rig.history.length;
  [...box.firstChild.children].forEach((col, i) => {
    const v = rig.history[i - pad];
    col.dataset.v = v ?? '';
    col.firstChild.style.height = `${v ? Math.max(2, (v / top) * 100) : 0}%`;
    col.firstChild.classList.toggle('open', i === 47);
  });
}

// ---- speed gauge: the same worker, run alone and then once per core
function sample(count) {
  return new Promise((done) => {
    let tries = 0, began = 0;
    const list = Array.from({ length: count }, () => new Worker('worker.js'));
    const end = () => { const took = performance.now() - began; list.forEach((w) => w.terminate()); done(began && took > 0 ? tries / took : 0); };
    list.forEach((w) => {
      w.onmessage = ({ data }) => { if (!began) { began = performance.now(); setTimeout(end, 1200); } else tries += data.tries; };
      w.onerror = end;
    });
  });
}
$('bench').addEventListener('click', async () => {
  $('bench').disabled = $('startStop').disabled = true;
  $('bench').textContent = 'Gauging';
  const rates = {};
  for (const [id, n] of [['One', 1], ['All', maxThreads]]) {
    rates[id] = await sample(n);
    const top = Math.max(...Object.values(rates), 1);
    for (const [k, v] of Object.entries(rates)) {
      $(`rate${k}`).textContent = v ? `${whole(v)} kH/s` : '–';
      $(`bar${k}`).style.setProperty('--w', `${v ? Math.max(2, (v / top) * 100) : 0}%`);
      $(`bar${k}`).classList.toggle('top', v === top);
    }
  }
  $('bench').disabled = $('startStop').disabled = false;
  $('bench').textContent = 'Gauge again';
});

function onWork({ data }) {
  rig.tries += data.tries;
  for (let i = 0; i < data.found; i++) { rig.proofs += 1; if (rig.proofs % 30 === 0) closeBatch(); }
}
function spawn() {
  const w = new Worker('worker.js');
  w.onmessage = onWork;
  w.onerror = () => { stop(); $('rigStatus').textContent = 'This browser refused to start a worker.'; };
  rig.workers.push(w);
}
function stop() {
  rig.workers.splice(0).forEach((w) => w.terminate());
  clearInterval(rig.timer);
  $('startStop').textContent = 'Power up rig';
  $('bench').disabled = false;
  fan($('rig'), false);
  $('rigStatus').textContent = 'Rig idle.';
  $('sRate').textContent = '–';
}
function start() {
  for (let i = 0; i < rig.threads; i++) spawn();
  $('bench').disabled = true;
  fan($('rig'), true);
  rig.mark = performance.now();
  rig.markTries = rig.tries;
  rig.timer = setInterval(() => {
    const now = performance.now();
    $('sRate').textContent = `${whole((rig.tries - rig.markTries) / (now - rig.mark))} kH/s`;
    rig.history.push(rig.tries - rig.markTries);
    if (rig.history.length > 48) rig.history.shift();
    columns();
    rig.mark = now;
    rig.markTries = rig.tries;
    paint();
  }, 500);
  $('startStop').textContent = 'Power down';
  $('rigStatus').textContent = 'Hashing locally.';
}
$('rigForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if (rig.workers.length) stop();
  else if (!window.crypto?.subtle) $('rigStatus').textContent = 'Hashing needs a secure connection.';
  else start();
});
function setThreads(n) {
  rig.threads = Math.min(maxThreads, Math.max(1, n));
  $('threads').textContent = `${rig.threads} core${rig.threads > 1 ? 's' : ''}`;
  if (rig.workers.length) {
    while (rig.workers.length < rig.threads) spawn();
    while (rig.workers.length > rig.threads) rig.workers.pop().terminate();
  }
}
$('less').addEventListener('click', () => setThreads(rig.threads - 1));
$('more').addEventListener('click', () => setThreads(rig.threads + 1));
$('payout').addEventListener('input', (e) => {
  const v = e.target.value.trim();
  const ok = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
  $('rigStatus').textContent = !v || ok ? (rig.workers.length ? 'Hashing locally.' : 'Rig idle.') : 'That does not look like a public key.';
  $('who').textContent = ok ? v : 'Type a public key into your rig console; it shows up here.';
});

// ---- chain pulse from the mainnet RPC
let samples = [], span = 30;
async function rpc(method, params = []) {
  const r = await fetch(REG.rpc.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(12000) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error('rpc');
  return j.result;
}
function line(id, values) {
  const box = $(`${id}Line`);
  if (values.length < 2) return;
  const lo = Math.min(...values), hi = Math.max(...values), k = hi - lo || 1;
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${(i / (values.length - 1)) * 100},${92 - ((v - lo) / k) * 82}`).join('');
  const unit = id.endsWith('Slot') ? ' ms' : ' tps';
  const show = (v) => `${whole(v)}${unit}`;
  box.innerHTML = `<div class="line" tabindex="0" role="img" aria-label="Lowest ${show(lo)}, highest ${show(hi)}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="area" d="${d}L100,100L0,100Z"/><path d="${d}"/></svg><i hidden></i><p class="tip" hidden></p></div><div class="feet"><span>Low ${show(lo)}</span><span>High ${show(hi)}</span></div>`;
  const plot = box.firstChild, dot = plot.querySelector('i'), tip = plot.querySelector('p');
  let at = -1;
  const pick = (i) => {
    at = i;
    const v = values[i];
    dot.hidden = tip.hidden = v === undefined;
    if (v === undefined) return;
    const x = (i / (values.length - 1)) * plot.offsetWidth;
    dot.style.left = `${x}px`;
    dot.style.top = `${92 - ((v - lo) / k) * 82}%`;
    tip.textContent = show(v);
    tip.style.left = `${Math.max(0, Math.min(x - tip.offsetWidth / 2, plot.offsetWidth - tip.offsetWidth))}px`;
  };
  plot.addEventListener('pointermove', (e) => { const r = plot.getBoundingClientRect(); pick(Math.round(((e.clientX - r.left) / r.width) * (values.length - 1))); });
  plot.addEventListener('pointerleave', () => pick(-1));
  plot.addEventListener('blur', () => pick(-1));
  plot.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    pick(Math.min(values.length - 1, Math.max(0, (at < 0 ? values.length : at) + step)));
  });
}
function charts() {
  if (!samples.length) return;
  const tps = samples.map((s) => s.numTransactions / s.samplePeriodSecs);
  const ms = samples.map((s) => (s.samplePeriodSecs * 1000) / s.numSlots);
  const last = (a) => a[a.length - 1];
  for (const [id, a, unit] of [['nTps', tps, ''], ['gTps', tps, ''], ['nSlot', ms, ' ms'], ['gSlot', ms, ' ms']]) {
    roll($(id), last(a), (n) => whole(n) + unit);
    line(id, id.startsWith('g') ? a.slice(-span) : a);
  }
  roll($('sTps'), last(tps), (n) => `${whole(n)} tps`);
  roll($('sPace'), last(ms), (n) => `${whole(n)} ms`);
}
function pill(state, text) { $('pill').dataset.s = state; $('pillText').textContent = text; }
let chainTimer = 0, chainFails = 0;
async function chain() {
  clearTimeout(chainTimer);
  if (document.hidden) return;
  const [slot, perf] = await Promise.allSettled([rpc('getSlot'), rpc('getRecentPerformanceSamples', [60])]);
  if (slot.status === 'fulfilled') { roll($('sSlot'), slot.value, whole); pill('up', 'Mainnet live'); }
  else pill('down', 'Mainnet unreachable –');
  if (perf.status === 'fulfilled') { samples = perf.value.slice().reverse(); charts(); }
  chainFails = slot.status === 'fulfilled' ? 0 : chainFails + 1;
  chainTimer = setTimeout(chain, chainFails ? Math.min(60000, 5000 * 2 ** (chainFails - 1)) : 60000);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(chainTimer); else chain(); });
document.querySelectorAll('[data-span]').forEach((b) => b.addEventListener('click', () => {
  span = Number(b.dataset.span);
  document.querySelectorAll('[data-span]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  charts();
}));

route();
scrollAndParallax();
reveal();
startMarket();
chain();
