// Génère les icônes PNG de l'application installable (PWA), sans dépendance.
// Dessin : aiguille de boussole (blanc / rouge brique) dans un anneau, sur fond encre.
//   node scripts/make-icons.mjs
import { writeFile, mkdir } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/icons');
const INK = [22, 19, 15];
const PAPER = [246, 242, 234];
const RED = [178, 50, 30];

/** Couleur (ou null = transparent) d'un point en coordonnées normalisées 0..1. */
function shade(x, y, { maskable }) {
  const s = maskable ? 0.78 : 1; // zone de sécurité des icônes « maskable »
  const cx = 0.5,
    cy = 0.5;
  // fond : carré arrondi (icône standard) ou plein cadre (maskable)
  if (!maskable) {
    const r = 0.22;
    const qx = Math.max(Math.abs(x - 0.5) - (0.5 - r), 0);
    const qy = Math.max(Math.abs(y - 0.5) - (0.5 - r), 0);
    if (qx * qx + qy * qy > r * r) return null;
  }
  const dx = (x - cx) / s;
  const dy = (y - cy) / s;
  const d = Math.hypot(dx, dy);
  // point central
  if (d < 0.035) return INK;
  // aiguille en losange
  if (Math.abs(dx) / 0.085 + Math.abs(dy) / 0.31 <= 1) return dy < 0 ? PAPER : RED;
  // anneau + graduations cardinales
  if (d > 0.355 && d < 0.385) return PAPER;
  const tick = (Math.abs(dx) < 0.012 && d > 0.385 && d < 0.43) || (Math.abs(dy) < 0.012 && d > 0.385 && d < 0.43);
  if (tick) return PAPER;
  return INK;
}

function render(size, opts) {
  const SS = 4; // sur-échantillonnage pour l'anticrénelage
  const px = Buffer.alloc(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let r = 0,
        g = 0,
        b = 0,
        a = 0;
      for (let sj = 0; sj < SS; sj++) {
        for (let si = 0; si < SS; si++) {
          const c = shade((i + (si + 0.5) / SS) / size, (j + (sj + 0.5) / SS) / size, opts);
          if (!c) continue;
          r += c[0];
          g += c[1];
          b += c[2];
          a++;
        }
      }
      const o = (j * size + i) * 4;
      if (a) {
        px[o] = Math.round(r / a);
        px[o + 1] = Math.round(g / a);
        px[o + 2] = Math.round(b / a);
      }
      px[o + 3] = Math.round((a / (SS * SS)) * 255);
    }
  }
  return png(size, size, px);
}

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // profondeur
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

await mkdir(OUT, { recursive: true });
const jobs = [
  ['icon-192.png', 192, { maskable: false }],
  ['icon-512.png', 512, { maskable: false }],
  ['maskable-512.png', 512, { maskable: true }],
  ['apple-touch-icon.png', 180, { maskable: true }], // iOS arrondit lui-même les coins
  ['favicon-32.png', 32, { maskable: false }],
];
for (const [name, size, opts] of jobs) {
  await writeFile(path.join(OUT, name), render(size, opts));
  console.log('✔', name);
}
