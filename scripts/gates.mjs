// Release gates. Builds both CA branches into .tmp/ and checks them. Exit 1 on any failure.
// Mutations are derived from the register as it is read now, never from an assumed state.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import register from '../src/register.mjs';
import { build, ROOT } from './build.mjs';
import { decode } from './image.mjs';

const TMP = path.join(ROOT, '.tmp');
const read = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8');
const clone = (o) => JSON.parse(JSON.stringify(o));
const PROBE_CA = 'Probe1111111111111111111111111111111111111x';

/** Force a record into a state, whatever it holds today. */
function mutate(base, key, state) {
  const reg = clone(base);
  const rec = reg[key];
  rec.state = state;
  if (key === 'ca') rec.value = state === 'stated' ? (base.ca.value || PROBE_CA) : state === 'unconfirmed' ? PROBE_CA : null;
  else rec.url = state === 'stated' ? (base[key].url || `https://example.invalid/${key}probe`) : state === 'unconfirmed' ? `https://example.invalid/${key}probe` : null;
  return reg;
}
function variant(name, edits) {
  let reg = clone(register);
  for (const [k, s] of edits) reg = mutate(reg, k, s);
  return { reg, dir: build(reg, path.join(TMP, name)) };
}

const results = [];
const gate = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });
const socialTags = (html) => [...html.matchAll(/<(a|span) data-social="([^"]+)"[^>]*>/g)].map((m) => ({ tag: m[1], label: m[2], raw: m[0] }));
const caButton = (html) => html.match(/<button type="button" id="ca"[^>]*>[^<]*<\/button>/)[0];
const visible = (html) => html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');

/** Address-shaped strings must belong to a stated record; the CA itself is exempt from scanning. */
function strayAddresses(dir, reg) {
  const known = new Set(Object.values(reg).filter((r) => r.state === 'stated').flatMap((r) => Object.values(r)).filter((v) => typeof v === 'string'));
  const stray = [];
  for (const f of fs.readdirSync(dir).filter((n) => /\.(html|js|css)$/.test(n))) {
    let text = read(dir, f);
    if (reg.ca.state === 'stated') text = text.split(reg.ca.value).join(' ');
    for (const m of text.matchAll(/\b0x[0-9a-fA-F]{40}\b|\b(?=[1-9A-HJ-NP-Za-km-z]*\d)[1-9A-HJ-NP-Za-km-z]{32,44}\b/g)) {
      if (![...known].some((k) => k.includes(m[0]))) stray.push(`${f}:${m[0]}`);
    }
  }
  return stray;
}

fs.rmSync(TMP, { recursive: true, force: true });
const current = { reg: register, dir: build(register) };
const absent = variant('absent', [['ca', 'absent'], ['x', 'absent'], ['github', 'absent']]);
const stated = variant('stated', [['ca', 'stated'], ['x', 'stated'], ['github', 'stated']]);
const unsure = variant('unconfirmed', [['ca', 'unconfirmed'], ['x', 'unconfirmed'], ['github', 'unconfirmed']]);

const html = (v) => read(v.dir, 'index.html');
for (const [label, v] of [['absent', absent], ['unconfirmed', unsure]]) {
  gate(`${label}: CA slot inert`, caButton(html(v)).includes('disabled') && !html(v).includes('data-ca='));
  gate(`${label}: unstated CA value not printed`, !html(v).includes(PROBE_CA));
  gate(`${label}: both social icons present`, socialTags(html(v)).length === 2);
  gate(`${label}: no href on social icons`, socialTags(html(v)).every((t) => t.tag === 'span' && !t.raw.includes('href')));
  gate(`${label}: unstated URLs not linked`, !/href="https:\/\/example\.invalid/.test(html(v)));
}
gate('stated: CA printed in full and copyable', caButton(html(stated)).includes(`data-ca="${stated.reg.ca.value}"`) && caButton(html(stated)).includes(`>${stated.reg.ca.value}<`));
gate('stated: CA slot enabled', !caButton(html(stated)).includes('disabled'));
gate('stated: social icons link to stored URL', socialTags(html(stated)).length === 2 && socialTags(html(stated)).every((t) => t.tag === 'a' && t.raw.includes(`href="${stated.reg[t.label.toLowerCase()].url}"`)));
gate('CA state leaves page body outside slot unchanged', (() => {
  const strip = (v) => html(v).replace(caButton(html(v)), '');
  const a = variant('ca-on', [['ca', 'stated']]), b = variant('ca-off', [['ca', 'absent']]);
  return strip(a) === strip(b);
})());
gate('CA state leaves market records unchanged', JSON.stringify(stated.reg.market) === JSON.stringify(absent.reg.market));

for (const [label, v] of [['current', current], ['absent', absent], ['stated', stated], ['unconfirmed', unsure]]) {
  const stray = strayAddresses(v.dir, label === 'unconfirmed' ? { ...v.reg, ca: { state: 'stated', value: PROBE_CA } } : v.reg);
  gate(`${label}: no unregistered addresses`, !stray.length, stray.join(' '));
}
// The scanner must catch a planted address, and must not reject 0x hex that is registered.
const planted = `0x${'ab12'.repeat(10)}`;
fs.appendFileSync(path.join(absent.dir, 'app.js'), `\n// ${planted}\n`);
gate('scanner catches a planted address', strayAddresses(absent.dir, absent.reg).length === 1);
gate('scanner accepts a registered 0x string', !strayAddresses(absent.dir, { ...absent.reg, probe: { state: 'stated', value: planted } }).length);

// Logo and favicon
const out = current.dir;
const logo = fs.existsSync(path.join(out, 'brand/logo.png')) ? decode(fs.readFileSync(path.join(out, 'brand/logo.png'))) : null;
gate('logo copied into dist', logo && logo.w === 760);
gate('index.html references logo relatively', /<img[^>]+src="brand\/logo\.png"/.test(read(out, 'index.html')));
gate('logo keeps transparency', logo && logo.rgba[3] === 0);
gate('no dark fringe on logo edges', logo && (() => {
  // Bottom edge of the floor shadow is pale; a straight (non-premultiplied) resize would darken it.
  let lowest = 0, at = 0;
  for (let i = 0; i < logo.w * logo.h; i++) if (logo.rgba[i * 4 + 3] > 40) { const y = Math.floor(i / logo.w); if (y >= lowest) { lowest = y; at = i; } }
  return logo.rgba[at * 4] > 120;
})());
const icon = read(out, 'favicon.svg');
gate('favicon is a 32x32 SVG with traced pixels', icon.includes('viewBox="0 0 32 32"') && (icon.match(/<rect/g) || []).length > 60);

// Palette
const tokens = read(path.join(ROOT, 'src'), 'tokens.css');
const literals = [];
for (const f of fs.readdirSync(path.join(ROOT, 'src')).filter((n) => n !== 'tokens.css')) {
  const hit = read(path.join(ROOT, 'src'), f).match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])|\b(?:rgb|rgba|hsl|hsla)\(/g);
  if (hit) literals.push(`${f}: ${hit.join(' ')}`);
}
gate('colour literals only in tokens.css', !literals.length, literals.join('; '));
gate('tokens.css states provenance', tokens.includes('PALETTE PROVENANCE'));

// Dates, units, copy
const page = read(out, 'index.html');
const dated = visible(page).match(/\b(19|20)\d{2}\b|\b\d{1,2}:\d{2}\b|\b(january|february|march|april|june|july|august|september|october|november|december)\b|\bas of\b|last (checked|updated)/gi);
gate('no dates or clock strings in page text', !dated, dated?.join(' '));
gate('no date APIs in client code', !['app.js', 'market.js', 'motion.js'].some((f) => /new Date|toLocaleTimeString|toLocaleDateString|Date\.now/.test(read(out, f))));
gate('no ch units', !/[\d.]ch\b/.test(read(out, 'styles.css')));
gate('reduced motion disables animation', /prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*animation:none!important/.test(read(out, 'styles.css')));

const hashes = new Set(JSON.parse(read(path.join(ROOT, 'scripts'), 'reference-bigrams.json')));
const shared = new Set();
const copy = [visible(page), ...[...page.matchAll(/(?:alt|placeholder|aria-label|title)="([^"]+)"/g)].map((m) => m[1])];
for (const f of ['app.js', 'market.js']) copy.push(...[...read(out, f).matchAll(/'([^'\n<>]* [^'\n<>]*)'|`([^`\n<>$]* [^`\n<>$]*)`/g)].map((m) => m[1] ?? m[2]).filter((s) => !/[=;(){}#\[\]]|^nav a/.test(s)));
copy.push(...[...page.matchAll(/<meta (?:name="description"|property="og:(?:title|description)") content="([^"]+)"/g)].map((m) => m[1]));
for (const chunk of copy.join(' . ').split(/[.,:;!?()|·]+|\s{2,}|\n/)) {
  const w = chunk.toLowerCase().match(/[a-z][a-z'’-]*/g) || [];
  for (let i = 1; i < w.length; i++) {
    const pair = `${w[i - 1]} ${w[i]}`;
    if (hashes.has(crypto.createHash('sha1').update(pair).digest('hex').slice(0, 12))) shared.add(pair);
  }
}
gate('no two-word phrase shared with reference copy', !shared.size, [...shared].join(' | '));

// Repo hygiene
gate('no assistant config files in repo', !['CLAUDE.md', '.claude'].some((f) => fs.existsSync(path.join(ROOT, f))));
const docs = ['README.md', 'LICENSE', 'docs/whitepaper.md'];
gate('README, whitepaper, LICENSE present', docs.every((f) => fs.existsSync(path.join(ROOT, f))));
gate('no AI attribution', !docs.filter((f) => fs.existsSync(path.join(ROOT, f))).some((f) => /claude|anthropic|chatgpt|openai|ai[- ]generated|co-authored/i.test(read(ROOT, f))));

fs.rmSync(TMP, { recursive: true, force: true });
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok || !r.detail ? '' : `  -> ${r.detail}`}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`\ngates: ${results.length - failed}/${results.length} passed`);
process.exitCode = failed ? 1 : 0;
