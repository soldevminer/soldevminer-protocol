// Minimal PNG reader/writer, premultiplied-alpha resize, and favicon tracer. No dependencies.
import zlib from 'node:zlib';

export function decode(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let o = 8, head;
  const idat = [];
  while (o < buf.length) {
    const n = buf.readUInt32BE(o), type = buf.toString('latin1', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + n);
    if (type === 'IHDR') head = { w: d.readUInt32BE(0), h: d.readUInt32BE(4), depth: d[8], ct: d[9], il: d[12] };
    if (type === 'IDAT') idat.push(d);
    o += 12 + n;
  }
  if (head.depth !== 8 || head.il || ![2, 6].includes(head.ct)) throw new Error('unsupported PNG layout');
  const ch = head.ct === 6 ? 4 : 3, s = head.w * ch;
  const raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(s * head.h);
  for (let y = 0; y < head.h; y++) {
    const f = raw[y * (s + 1)];
    for (let x = 0; x < s; x++) {
      const a = x >= ch ? px[y * s + x - ch] : 0, b = y ? px[(y - 1) * s + x] : 0, c = x >= ch && y ? px[(y - 1) * s + x - ch] : 0;
      let p = 0;
      if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * s + x] = (raw[y * (s + 1) + 1 + x] + p) & 255;
    }
  }
  const rgba = Buffer.alloc(head.w * head.h * 4, 255);
  for (let i = 0; i < head.w * head.h; i++) px.copy(rgba, i * 4, i * ch, i * ch + ch);
  return { w: head.w, h: head.h, ct: head.ct, rgba };
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const out = Buffer.alloc(data.length + 12);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'latin1');
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
export function encode({ w, h, rgba }) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    const line = y * (w * 4 + 1);
    raw[line] = 2; // "up" filter
    for (let x = 0; x < w * 4; x++) raw[line + 1 + x] = (rgba[y * w * 4 + x] - (y ? rgba[(y - 1) * w * 4 + x] : 0)) & 255;
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** Square box around every pixel with alpha > 128, plus a margin in source pixels. */
export function square(img, margin) {
  let x0 = img.w, y0 = img.h, x1 = 0, y1 = 0;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    if (img.rgba[(y * img.w + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  const side = Math.max(x1 - x0 + 1, y1 - y0 + 1) + margin * 2;
  return { x: (x0 + x1 + 1 - side) / 2, y: (y0 + y1 + 1 - side) / 2, side };
}

/** Area-average resize on premultiplied colour, so transparent black never bleeds into edges. */
export function resize(img, box, size) {
  const out = Buffer.alloc(size * size * 4), k = box.side / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, g = 0, b = 0, a = 0, area = 0;
    const sx0 = box.x + x * k, sx1 = sx0 + k, sy0 = box.y + y * k, sy1 = sy0 + k;
    for (let v = Math.floor(sy0); v < sy1; v++) for (let u = Math.floor(sx0); u < sx1; u++) {
      const weight = (Math.min(u + 1, sx1) - Math.max(u, sx0)) * (Math.min(v + 1, sy1) - Math.max(v, sy0));
      area += weight;
      if (u < 0 || v < 0 || u >= img.w || v >= img.h) continue;
      const i = (v * img.w + u) * 4, wa = weight * img.rgba[i + 3];
      r += img.rgba[i] * wa; g += img.rgba[i + 1] * wa; b += img.rgba[i + 2] * wa; a += wa;
    }
    const o = (y * size + x) * 4;
    if (a > 0) { out[o] = Math.round(r / a); out[o + 1] = Math.round(g / a); out[o + 2] = Math.round(b / a); out[o + 3] = Math.round(a / area); }
  }
  return { w: size, h: size, rgba: out };
}

/** 32x32 trace: each cell takes its most common opaque source colour, snapped to the token palette. */
export function favicon(img, palette, grid = 32) {
  const box = square(img, 0), k = box.side / grid;
  const pal = palette.map((hex) => ({ hex, v: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) }));
  const near = (r, g, b) => pal.reduce((best, p) => { const d = (p.v[0] - r) ** 2 + (p.v[1] - g) ** 2 + (p.v[2] - b) ** 2; return d < best.d ? { d, hex: p.hex } : best; }, { d: Infinity }).hex;
  const rows = [];
  for (let y = 0; y < grid; y++) {
    const row = [];
    for (let x = 0; x < grid; x++) {
      const votes = new Map();
      let total = 0, solid = 0;
      for (let v = Math.round(box.y + y * k); v < box.y + (y + 1) * k; v++) for (let u = Math.round(box.x + x * k); u < box.x + (x + 1) * k; u++) {
        total++;
        if (u < 0 || v < 0 || u >= img.w || v >= img.h) continue;
        const i = (v * img.w + u) * 4;
        if (img.rgba[i + 3] < 128) continue;
        solid++;
        const c = near(img.rgba[i], img.rgba[i + 1], img.rgba[i + 2]);
        votes.set(c, (votes.get(c) ?? 0) + 1);
      }
      row.push(solid * 2 >= total ? [...votes].sort((a, b) => b[1] - a[1])[0][0] : null);
    }
    rows.push(row);
  }
  let rects = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < grid;) {
      let n = 1;
      while (x + n < grid && row[x + n] === row[x]) n++;
      if (row[x]) rects += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${row[x]}"/>`;
      x += n;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${grid} ${grid}" width="${grid}" height="${grid}" shape-rendering="crispEdges">${rects}</svg>\n`;
}
