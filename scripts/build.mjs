import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decode, encode, square, resize, favicon } from './image.mjs';
import { render } from '../src/page.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LOGO_SOURCE = path.join(ROOT, 'brand', 'LOGO SOLANADEVNETMINER PNG...png');
const SHARE_SOURCE = path.join(ROOT, 'brand', 'LOGO SOLANADEVNETMINER PNG.png');
const COPY = ['tokens.css', 'styles.css', 'app.js', 'market.js', 'motion.js', 'worker.js'];

let art; // decoded and resized once per process
function artwork(palette) {
  if (!art) {
    const img = decode(fs.readFileSync(LOGO_SOURCE));
    art = { logo: encode(resize(img, square(img, 40), 760)), icon: favicon(img, palette) };
  }
  return art;
}

export function build(register, out = path.join(ROOT, 'dist')) {
  const tokens = fs.readFileSync(path.join(ROOT, 'src', 'tokens.css'), 'utf8');
  const palette = [...tokens.matchAll(/--color-[\w-]+:\s*(#[0-9a-f]{6})/gi)].map((m) => m[1]);
  const paper = tokens.match(/--color-paper:\s*(#[0-9a-f]{6})/i)[1];
  const { logo, icon } = artwork(palette);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'brand'), { recursive: true });
  for (const f of COPY) fs.copyFileSync(path.join(ROOT, 'src', f), path.join(out, f));
  // Brand files are written explicitly: the page logo (resized from the brand master) and the share image.
  fs.writeFileSync(path.join(out, 'brand', 'logo.png'), logo);
  fs.copyFileSync(SHARE_SOURCE, path.join(out, 'brand', 'share.png'));
  fs.writeFileSync(path.join(out, 'favicon.svg'), icon);
  fs.writeFileSync(path.join(out, 'register.js'), `window.REG = ${JSON.stringify(register, null, 2)};\n`);
  fs.writeFileSync(path.join(out, 'index.html'), render(register, { themeColor: paper }));
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: register } = await import('../src/register.mjs');
  const out = build(register);
  console.log(`built ${path.relative(ROOT, out)}/  (CA ${register.ca.state})`);
}
