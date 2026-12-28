// Renders index.html from the register. All copy is original to this project.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stated = (r) => r?.state === 'stated' && Boolean(r.value ?? r.url);

const ICON_X = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
const ICON_GH = '<svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>';

const social = (rec, label, icon) => stated(rec)
  ? `<a data-social="${label}" href="${esc(rec.url)}" target="_blank" rel="noopener noreferrer" aria-label="${label}" title="@${esc(new URL(rec.url).pathname.split('/').filter(Boolean)[0] ?? '')}">${icon}</a>`
  : `<span data-social="${label}" role="img" aria-disabled="true" aria-label="${label}, unavailable">${icon}</span>`;

// Small pixel glyphs drawn for this project.
const px = (cells) => `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${cells.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="currentColor"/>`).join('')}</svg>`;
const G = {
  flame: px([[5, 1, 2, 2], [4, 3, 3, 2], [3, 5, 6, 2], [2, 7, 8, 2], [3, 9, 6, 2]]),
  gem: px([[3, 2, 6, 1], [2, 3, 8, 1], [1, 4, 10, 2], [2, 6, 8, 1], [3, 7, 6, 1], [4, 8, 4, 1], [5, 9, 2, 1]]),
  bars: px([[1, 8, 2, 3], [4, 6, 2, 5], [7, 4, 2, 7], [10, 2, 2, 9]]),
  stack: px([[1, 2, 10, 2], [1, 5, 10, 2], [1, 8, 10, 2]]),
  visit: px([[1, 1, 10, 2], [1, 3, 1, 8], [10, 3, 1, 8], [2, 10, 8, 1], [3, 5, 6, 1], [3, 7, 4, 1]]),
  cores: px([[3, 3, 6, 6], [4, 1, 1, 1], [7, 1, 1, 1], [4, 10, 1, 1], [7, 10, 1, 1], [1, 4, 1, 1], [1, 7, 1, 1], [10, 4, 1, 1], [10, 7, 1, 1]]),
  power: px([[5, 1, 2, 5], [2, 3, 2, 1], [8, 3, 2, 1], [1, 4, 2, 4], [9, 4, 2, 4], [2, 8, 2, 2], [8, 8, 2, 2], [3, 10, 6, 1]]),
  lamps: px([0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => [1 + c * 4, 1 + r * 4, 2, 2]))),
};
// Finished-batch lamps: six columns split three and three, five rows.
const lampGrid = `<svg viewBox="0 0 20 16" shape-rendering="crispEdges" aria-hidden="true">${Array.from({ length: 30 }, (_, i) => `<rect x="${1 + (i % 6) * 3 + (i % 6 > 2 ? 1 : 0)}" y="${1 + Math.floor(i / 6) * 3}" width="2" height="2"/>`).join('')}</svg>`;
// Own fan and lamp drawn over the logo art, in the logo's 760px grid.
const rigParts = `<svg viewBox="0 0 760 760" aria-hidden="true"><rect class="lamp" x="464" y="199" width="32" height="34" rx="3"/><g id="fan"><clipPath id="well"><path d="M278 340H478L533 395V600L478 655H278L223 600V395Z"/></clipPath><path class="fanwell" d="M278 340H478L533 395V600L478 655H278L223 600V395Z"/><g clip-path="url(#well)"><g id="rotor">${Array.from({ length: 7 }, (_, i) => `<path class="blade" d="M378 497C378 440 410 370 470 345C500 350 520 368 530 390C470 395 425 440 410 485Z" transform="rotate(${((i * 360) / 7).toFixed(2)} 378 497)"/>`).join('')}</g></g><path class="hub" d="M362 459H394L416 481V513L394 535H362L340 513V481Z"/></g></svg>`;
const tabs = (at) => `<div class="range tabs" role="group" aria-label="Collectible views">${[['nfts', 'Designs'], ['market', 'Resale'], ['transfer', 'Sending']].map(([k, l]) => `<a href="#/${k}"${k === at ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</div>`;
const rects = (list) => list.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('');
const layer = (cls, box, list) => `<div class="layer ${cls}" aria-hidden="true"><svg viewBox="${box}" preserveAspectRatio="xMidYMid slice" fill="currentColor" shape-rendering="crispEdges">${rects(list)}</svg></div>`;
const stars = Array.from({ length: 34 }, (_, i) => { const s = 3 + (i % 3) * 2; return [520 + (i * 197) % 680, (i * 83) % 250, s, s]; });
const cloud = (x, y) => [[x + 30, y, 60, 14], [x + 12, y + 14, 112, 14], [x, y + 28, 150, 14]];
const city = Array.from({ length: 30 }, (_, i) => { const h = 40 + ((i * 71) % 150); return [i * 41, 200 - h, 30, h]; });

const stat = (label, id, v = '–') => `<div><dt>${label}</dt><dd id="${id}">${v}</dd></div>`;
const facts = (rows) => `<dl class="facts">${rows.map(([k, v, id]) => `<div><dt>${k}</dt><dd${id ? ` id="${id}"` : ''}>${v}</dd></div>`).join('')}</dl>`;
const curve = (title, id, note) => `<div class="card spot" data-reveal><h3>${title}</h3><p class="much"><span id="${id}">–</span></p><div class="curve" id="${id}Line"></div><p class="read">${note}</p></div>`;
const block = (title, rows) => `<section class="part" data-page="stats"><div class="in"><h2 data-reveal>${title}</h2><dl class="grid fit">${rows.map(([k, id]) => stat(k, id)).join('')}</dl></div></section>`;

export function render(reg, { themeColor }) {
  const live = stated(reg.ca);
  const ca = live ? esc(reg.ca.value) : '';
  const name = esc(reg.name.value);
  const desc = `${name}: browser-based hashing rig plus live Solana token board.`;
  return `<!doctype html>
<html lang="en" data-at="home">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${name}</title>
<meta name="description" content="${desc}">
<meta property="og:type" content="website">
<meta property="og:title" content="${name}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="https://${esc(reg.domain.value)}/">
<meta property="og:image" content="https://${esc(reg.domain.value)}/brand/share.png">
<meta name="theme-color" content="${themeColor}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap">
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<div id="progress" aria-hidden="true"></div>
<div id="coin"><div class="in"><b>Contract</b>
<button type="button" id="ca"${live ? ` data-ca="${ca}" title="Tap to copy"` : ' disabled'}>${live ? ca : 'Contract address unannounced'}</button>
<span id="caSay" role="status"></span></div></div>
<header><div class="in">
<a class="brand" href="#/"><img id="brandLogo" src="brand/logo.png" alt="${name} logo" width="56" height="56"><span>${name}</span></a>
<nav aria-label="Sections"><a class="home" href="#/">Rig</a><a href="#/nfts">NFTs</a><a href="#/burn">Burn</a><a href="#/rewards">Rewards</a><a href="#/stats">Stats</a><a href="#/guide">Guide</a></nav>
<div class="yours"><a id="toAccount" href="#/account">Account</a><button type="button" id="wallet" disabled>Wallets soon</button>
<div class="social">${social(reg.x, 'X', ICON_X)}${social(reg.github, 'GitHub', ICON_GH)}</div></div>
</div></header>
<div class="ticker" aria-label="Boosted tokens ticker"><ul id="ticker"><li><span class="sk"></span></li></ul></div>
<main>

<section class="hero" data-page="home">
<div class="mesh" aria-hidden="true"></div>
${layer('stars', '0 0 1200 260', stars)}${layer('clouds', '0 0 1200 260', [...cloud(40, 60), ...cloud(470, 20), ...cloud(900, 120)])}${layer('city', '0 0 1200 200', city)}
<div class="in">
<div class="left">
<h1><span>Solana</span> <span>Devnet</span> <span>Miner</span></h1>
<p class="read lede">Put spare cores to work hashing, right inside this tab.</p>
<form id="rigForm" novalidate>
<label for="payout">Wallet public key (optional)</label>
<input type="text" id="payout" autocomplete="off" spellcheck="false" placeholder="Drop a public key">
<button class="big" id="startStop">Power up rig</button>
<div class="row">
<div class="step" role="group" aria-label="Worker count"><button type="button" id="less" aria-label="Remove a worker">−</button><output id="threads">1 core</output><button type="button" id="more" aria-label="Add a worker">+</button></div>
<button type="button" disabled>GPU later</button>
</div>
<div class="heat"><i id="meter"></i></div>
<div class="say"><p id="rigStatus" role="status">Rig idle.</p></div>
</form>
<div class="count">
<dl class="three">${stat('Batch progress', 'left', '0 / 30')}${stat('Solved', 'nGood', '0')}${stat('Batches', 'nDone', '0')}</dl>
<div class="boosts" role="group" aria-label="Planned boosters">
${[['flame', 'Burn'], ['gem', 'NFT'], ['bars', 'Streak'], ['stack', 'Holding']].map(([g, l]) => `<button type="button" class="spot" data-boost="${l}" aria-expanded="false" aria-controls="boostMore">${G[g]}<b>1×</b><span>${l}</span></button>`).join('')}
</div>
<div id="boostMore" hidden></div>
</div>
</div>
<figure id="stage">
<div class="rig" id="rig"><div class="machine"><img src="brand/logo.png" alt="Lavender pixel rig: twin hoses, front fan" width="760" height="760" id="heroLogo">${rigParts}</div><div class="pad" aria-hidden="true"></div></div>
<div id="lights" aria-hidden="true">${'<i></i>'.repeat(30)}</div>
<figcaption><p>Each lamp marks one puzzle.</p><p class="legend"><span class="ok">Solved</span><span class="was">Prior batch</span><span class="wait">Waiting</span></p></figcaption>
</figure>
<dl class="grid">${stat('Hash rate', 'sRate')}${stat('Attempts', 'sTries', '0')}${stat('Puzzles', 'sProofs', '0')}${stat('Mainnet slot', 'sSlot')}${stat('Throughput', 'sTps')}${stat('Block pace', 'sPace')}</dl>
<div class="done"><h2>Recent batches</h2><ol id="batches">${`<li>${lampGrid}<span>empty</span></li>`.repeat(12)}</ol></div>
<p class="key">Practice hashing stays local. Zero submissions, zero rewards.</p>
</div>
</section>

<section class="part" data-page="home" id="marketPart"><div class="in">
<div class="title" data-reveal><h2>Market Board</h2><p class="pill" id="pill" data-s="wait" role="status"><span class="dot"></span><span id="pillText">Linking mainnet</span></p></div>
<p class="read" data-reveal>Solana tokens carrying the biggest DexScreener boosts, refreshed every minute.</p>
<div class="board" data-reveal><div class="cols" aria-hidden="true"><span>#</span><span>Token</span><span>Price</span><span>24h</span><span>Volume</span><span>Liquidity</span></div></div>
<ul class="board" id="board" style="margin-top:0" aria-live="polite"></ul>
<p id="marketNote" role="status"></p>
</div></section>

<section class="part" data-page="home" id="boostPart"><div class="in">
<h2 data-reveal>Boosters</h2>
<ul class="raise">
<li class="spot" data-reveal><div class="fig">${G.flame}</div><h3>Feed the furnace</h3><p class="much">Planned</p><p class="read">Destroying tokens would raise wallet weight. Rates get published before launch.</p><dl><dt>Status</dt><dd>Inactive</dd></dl><a href="#/burn">Open furnace</a></li>
<li class="spot" data-reveal><div class="fig">${G.gem}</div><h3>Collect rigs</h3><p class="much">Planned</p><p class="read">Pixel rig collectibles: sketched for cosmetics plus weighting.</p><dl><dt>Status</dt><dd>Unminted</dd></dl><a href="#/nfts">View designs</a></li>
<li class="spot" data-reveal><div class="fig">${G.bars}</div><h3>Keep a streak</h3><p class="much">Planned</p><p class="read">Returning daily is meant to earn modest extra weight.</p><dl><dt>Status</dt><dd>Untracked</dd></dl><a href="#/account">Your account</a></li>
</ul>
<p class="read" data-reveal>No multiplier is live yet, so every tile reads 1×.</p>
</div></section>

<section class="part" data-page="home" id="netPart"><div class="in">
<h2 data-reveal>Chain pulse</h2>
<div class="two">
${curve('Transactions each second', 'nTps', 'Sampled via public mainnet endpoint across recent intervals.')}
${curve('Milliseconds per slot', 'nSlot', 'Lower means blocks arrive quicker.')}
</div></div></section>

<section class="part first" data-page="account"><div class="in">
<h2 class="head">Account</h2>
<p class="read" id="who">Type a public key into your rig console; it shows up here.</p>
<dl class="grid">${stat('Session puzzles', 'aProofs', '0')}${stat('Session attempts', 'aTries', '0')}${stat('Session batches', 'aBatches', '0')}${stat('Claimable', 'aDue')}${stat('Claimed', 'aPaid')}${stat('Streak', 'aStreak')}</dl>
<div class="two"><div><h3>Seven day streak</h3><div class="week" role="img" aria-label="Streak not tracked yet">${'<i></i>'.repeat(7)}</div></div><div><h3>Burn history</h3><table><tbody><tr><td>Empty until the furnace opens.</td></tr></tbody></table></div></div>
</div></section>
<section class="part" data-page="account"><div class="in"><div class="two"><div><h3>Attempts, recent intervals</h3><div class="chart" id="cTries"><small>Bars appear while the rig runs.</small></div></div></div></div></section>
<section class="part" data-page="account"><div class="in"><h2>Session log</h2><table><tbody id="log"><tr><td>Solved batches land here.</td></tr></tbody></table></div></section>

<section class="part first" data-page="nfts"><div class="in">
<div class="title"><h2 class="head">Machine collectibles</h2>${tabs('nfts')}</div>
<p class="read">Three rarity designs stand drafted. Minting stays closed, and supply or pricing remain undecided.</p>
<ul class="kinds">${[['Standard', 'Lavender casing'], ['Uncommon', 'Alternate shell'], ['Prime', 'Showcase finish']].map(([k, t]) => `<li data-reveal><div class="tile spot"><img src="brand/logo.png" alt="${k} rig concept" width="760" height="760" loading="lazy"></div><b>${k}</b><span>${t}</span></li>`).join('')}</ul>
<div class="samples">${[25, 50, 100, 200, 260, 320].map((d, i) => `<img src="brand/logo.png" alt="Shell colour study ${i + 1}" width="760" height="760" loading="lazy" style="filter:hue-rotate(${d}deg)">`).join('')}</div>
<div class="two"><div class="card"><h3>Mint desk</h3><div class="heat fill"><i></i></div><div class="pay" role="group" aria-label="Currency"><button type="button" disabled>Token</button><button type="button" disabled>SOL</button></div><button type="button" class="big" disabled>Minting closed</button></div><div><h3>Your shelf</h3><p class="read">Vacant.</p><ul class="mine">${'<li><i></i><span>Open slot</span></li>'.repeat(3)}</ul></div></div>
</div></section>
<section class="part first" data-page="market"><div class="in"><div class="title"><h2 class="head">Secondary trading</h2>${tabs('market')}</div><p class="read">Resale listings appear once collectibles exist.</p>
<ul class="shop">${'<li class="card"><p class="much">–</p><p class="read">Vacant stall</p></li>'.repeat(4)}</ul></div></section>
<section class="part first" data-page="transfer"><div class="in"><div class="title"><h2 class="head">Pass one along</h2>${tabs('transfer')}</div><p class="read">Moving a collectible between wallets arrives with minting.</p>
<div class="two"><div><h3>Held here</h3><ul class="mine">${'<li><i></i><span>Open slot</span></li>'.repeat(3)}</ul></div><form class="card" novalidate onsubmit="return false"><label for="giftTo">Receiving wallet</label><input type="text" id="giftTo" disabled placeholder="Transfers are closed"><button class="big" disabled>Sending disabled</button></form></div></div></section>

<section class="part first" data-page="burn"><div class="in">
<h2 class="head">Furnace</h2>
<div class="two"><form class="card" novalidate onsubmit="return false"><label for="amount">Quantity to destroy</label><input type="text" id="amount" inputmode="numeric" autocomplete="off" disabled placeholder="Furnace is cold"><button class="big" disabled>Ignite later</button><p class="read">Destroyed tokens cannot be recovered. Check published rules before ever using it.</p></form>
<div class="art"><img src="brand/logo.png" alt="" width="760" height="760" loading="lazy"></div></div>
</div></section>

<section class="part first" data-page="rewards"><div class="in">
<h2 class="head">Rewards</h2>
<div class="two"><div><div class="card"><h3>Claim window</h3><p class="much" id="claimDue">–</p><button type="button" class="big" disabled>Claiming unavailable</button><p class="read">No pool exists, hence nothing is owed to anyone.</p></div>
${facts([['Pool balance', '–'], ['Upcoming distribution', '–'], ['Estimated share', '–']])}</div>
<div><h3>Leaderboard</h3><label for="find">Search by key</label><input type="text" id="find" disabled placeholder="Opens with submissions">
<table><thead><tr><th scope="col">Rank</th><th scope="col">Key</th><th scope="col">Score</th></tr></thead><tbody><tr><td colspan="3">Vacant board.</td></tr></tbody></table>
<div class="pager"><button type="button" disabled>Back</button><p>Page –</p><button type="button" disabled>Next</button></div></div></div>
</div></section>
<section class="part" data-page="rewards"><div class="in"><h2>Proposed fund path</h2>
<ol class="flow"><li data-reveal><h3>Market fees</h3><p>Possible source after token trading starts.</p></li><li data-reveal><h3>Project wallet</h3><p>Would receive and account for them.</p></li><li data-reveal><h3>Reward pool</h3><p>Portion set aside for participants.</p></li><li data-reveal><h3>Claims</h3><p>Each miner withdraws a share.</p></li></ol>
<p class="read">Draft design only: unenforced onchain, with percentages still open.</p>
<dl class="grid" id="sums">${stat('Distributed', 'fPaid')}${stat('Destroyed', 'fBurned')}${stat('Repurchased', 'fBack')}${stat('Collectibles', 'fMinted')}</dl></div></section>

<section class="part first" data-page="stats"><div class="in">
<div class="title"><h2 class="head">Metrics</h2><div class="range" role="group" aria-label="Window"><button type="button" aria-pressed="true" data-span="15">Short</button><button type="button" aria-pressed="false" data-span="30">Medium</button><button type="button" aria-pressed="false" data-span="60">Long</button></div></div>
<p class="read">Chain figures come straight from mainnet. Project figures stay blank until something real produces them.</p>
<div class="two">${curve('Network throughput', 'gTps', 'Transactions each second.')}${curve('Slot duration', 'gSlot', 'Milliseconds.')}</div></div></section>
${block('Token figures', [['Price', 'mPrice'], ['24h move', 'mChange'], ['Daily volume', 'mVol'], ['Pool depth', 'mLiq']])}
${block('Destruction', [['Total destroyed', 'bAll'], ['Portion of supply', 'bShare'], ['Recent wallets', 'bWallets']])}
${block('Collectible figures', [['Minted', 'cMinted'], ['Remaining', 'cLeft'], ['Holders', 'cOwners']])}
${block('Treasury', [['Sent', 'tPaid'], ['Recipients', 'tTo'], ['Pending', 'tOwed']])}
<section class="part" data-page="stats"><div class="in"><h2>Endpoints</h2><div class="two">${facts([['Cluster', 'mainnet-beta'], ['RPC host', esc(new URL(reg.rpc.url).host)], ['Token data', 'DexScreener']])}${facts([['Rig', 'Local only'], ['Wallet link', 'Not built'], ['Program', 'Not deployed']])}</div></div></section>

<section class="part first" data-page="guide"><div class="in">
<h2 class="head">Field guide</h2>
<ol class="steps">${[['Visit your rig', 'Any current desktop or phone browser works.'], ['Choose cores', 'Fewer keeps your device cool and responsive.'], ['Power up', 'Workers search for hashes with a run of leading zeros.'], ['Watch the lamps', 'Thirty solved puzzles close one batch.']].map(([t, d], i) => `<li data-reveal>${[G.visit, G.cores, G.power, G.lamps][i]}<b>${i + 1}. ${t}</b><p class="read">${d}</p></li>`).join('')}</ol>
<h2 data-reveal>Good to know</h2>
<ol class="how">${[['What is hashed', 'SHA-256 over random bytes plus counter.'], ['Where it goes', 'Nowhere. Results vanish when you close the page.'], ['Battery and heat', 'Heavy hashing drains power; pause when your device warms.'], ['Keys and safety', 'Paste public keys only. Recovery words stay private, always.'], ['Market rows', 'DexScreener boosts are purchased promotion, never endorsement.'], ['Risk', 'Tokens can lose all value. No financial advice.']].map(([t, d]) => `<li data-reveal><b>${t}</b><p class="read">${d}</p></li>`).join('')}</ol>
</div></section>
<section class="part" data-page="guide" id="speed"><div class="in"><h2>Gauge this machine</h2>
<div class="bars"><span>Single worker</span><i id="barOne"></i><b id="rateOne">–</b><span>All cores</span><i id="barAll"></i><b id="rateAll">–</b></div>
<button type="button" id="bench">Run gauge</button></div></section>

</main>
<footer><div class="in"><p><b>${name}</b></p><p class="read">An independent project, unaffiliated with Solana Foundation, DexScreener or pump.fun.</p></div></footer>
<script src="register.js"></script>
<script type="module" src="app.js"></script>
</body>
</html>
`;
}
