// Converts the raw art in "../DIYM Chessteros" into web-ready assets in src/assets/game.
//  - removes the white/grey studio backgrounds (edge flood fill)
//  - cuts the piece sheet into individual pieces and builds a blue set from the green one
//  - resizes everything and writes compact .webp files
// Run with: npm run assets
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = process.env.CHESSTEROS_ART ?? path.resolve(root, '../DIYM Chessteros');
const OUT = path.join(root, 'src/assets/game');
fs.mkdirSync(path.join(OUT, 'pieces'), { recursive: true });

const src = (f) => path.join(SRC, f);

async function loadRGBA(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

/** Flood-fill from every border pixel; pixels matching `isBg` become transparent. */
function floodRemove(img, isBg) {
  const { data, w, h } = img;
  const seen = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    const i = y * w + x;
    if (seen[i]) return;
    seen[i] = 1;
    const p = i * 4;
    if (isBg(data[p], data[p + 1], data[p + 2], data[p + 3])) stack.push(i);
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  const bg = new Uint8Array(w * h);
  while (stack.length) {
    const i = stack.pop();
    bg[i] = 1;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  // clear bg, and soften the 1px rim next to it
  for (let i = 0; i < w * h; i++) {
    if (bg[i]) { data[i * 4 + 3] = 0; continue; }
    const x = i % w, y = (i / w) | 0;
    const rim = (x > 0 && bg[i - 1]) || (x < w - 1 && bg[i + 1]) || (y > 0 && bg[i - w]) || (y < h - 1 && bg[i + w]);
    if (rim) data[i * 4 + 3] = Math.min(data[i * 4 + 3], 140);
  }
  return img;
}

function bbox(img, x0 = 0, y0 = 0, x1 = img.w, y1 = img.h) {
  let minX = x1, minY = y1, maxX = x0, maxY = y0;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++)
      if (img.data[(y * img.w + x) * 4 + 3] > 40) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

const toSharp = (img) => sharp(img.data, { raw: { width: img.w, height: img.h, channels: 4 } });

// ---------- UI pads / icons on white ----------
const nearWhite = (r, g, b) => r > 228 && g > 222 && b > 210 && Math.max(r, g, b) - Math.min(r, g, b) < 40;

// The raw art is very orange; tone it toward the softer, natural wood of the mockup.
const MUTE = { saturation: 0.62, brightness: 0.97 };
const MUTE_BG = { saturation: 0.72, brightness: 0.88 };

async function cutout(file, outName, width, mute = MUTE) {
  const img = floodRemove(await loadRGBA(src(file)), nearWhite);
  const box = bbox(img);
  await toSharp(img).extract(box).resize({ width }).modulate(mute).webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(OUT, outName));
  console.log('pad', outName);
}

const pads = [
  ['Puzzles.png', 'pad-puzzles.webp'],
  ['Puzzles Selected.png', 'pad-puzzles-on.webp'],
  ['Duel.png', 'pad-duel.webp'],
  ['Duel Selected.png', 'pad-duel-on.webp'],
  ['Clubs.png', 'pad-clubs.webp'],
  ['Clubs Selected.png', 'pad-clubs-on.webp'],
  ['Houses.png', 'pad-houses.webp'],
  ['Houses Selected.png', 'pad-houses-on.webp'],
  ['Blank Pad Selected.png', 'pad-blank-on.webp'],
  ['Chats Selected.webp', 'pad-chats-on.webp'],
];
for (const [f, o] of pads) await cutout(f, o, 320, o.includes('-on') ? { saturation: 0.8 } : MUTE);
await cutout('Hint.png', 'hint.webp', 200);

// ---------- big images ----------
// Board: drop the white surround (keeps the brass corners), crop to the outer frame.
// Squares sit inside at roughly left/top 1.8%, right/bottom 1% — see .squares in index.css.
{
  const board = floodRemove(await loadRGBA(src('Board.png')), nearWhite);
  await toSharp(board).extract({ left: 38, top: 38, width: 1180, height: 1180 }).resize(1024).modulate({ saturation: 0.7, brightness: 0.98 }).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(OUT, 'board.webp'));
}
await sharp(src('Layer 1 - Background.png')).modulate(MUTE_BG).webp({ quality: 80 }).toFile(path.join(OUT, 'background.webp'));
await sharp(src('King Piece.png')).trim().resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(path.join(root, 'public/favicon.png'));

// ---------- piece sheet ----------
const sheet = floodRemove(await loadRGBA(src('Chess Pieces.jpg')), (r, g, b) => {
  const sat = Math.max(r, g, b) - Math.min(r, g, b);
  return sat < 28 && Math.min(r, g, b) > 125;
});
const regions = {
  q: [100, 0, 760, 650],
  k: [760, 0, 1400, 650],
  b: [1400, 0, 1960, 650],
  n: [1960, 0, 2620, 650],
  r: [2620, 0, 3198, 650],
  p: [150, 650, 720, 1312],
};
// relative height of each piece inside its square tile
const heightOf = { k: 0.9, q: 0.84, b: 0.82, n: 0.82, r: 0.74, p: 0.66 };
const TILE = 256;

function toBlue(buf) {
  const out = Buffer.from(buf);
  for (let p = 0; p < out.length; p += 4) {
    const r = out[p], g = out[p + 1], b = out[p + 2];
    if (g > r && g > b) {
      out[p] = r * 0.75;
      out[p + 1] = b + (g - b) * 0.45;
      out[p + 2] = Math.min(255, g * 1.35 + 10);
    }
  }
  return out;
}

for (const [type, [x0, y0, x1, y1]] of Object.entries(regions)) {
  const box = bbox(sheet, x0, y0, x1, y1);
  const targetH = Math.round(TILE * heightOf[type]);
  let piece = toSharp(sheet).extract(box).resize({ height: targetH, width: Math.round(TILE * 0.9), fit: 'inside' });
  const { data, info } = await piece.raw().toBuffer({ resolveWithObject: true });
  const top = Math.round(TILE * 0.96) - info.height;
  const left = Math.round((TILE - info.width) / 2);
  for (const [color, buf] of [['w', toBlue(data)], ['b', data]]) {
    await sharp({ create: { width: TILE, height: TILE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: buf, raw: { width: info.width, height: info.height, channels: 4 }, top, left }])
      .webp({ quality: 90, alphaQuality: 95 })
      .toFile(path.join(OUT, 'pieces', `${color}${type}.webp`));
  }
  console.log('piece', type, box);
}
// ---------- mascot (Rustaveli) ----------
// Still image: used as the video poster and on browsers without transparent-video support (Safari).
{
  const img = floodRemove(await loadRGBA(src('Avatar Rustveli 2.webp')), nearWhite);
  await toSharp(img).extract(bbox(img)).resize({ height: 720 }).webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(OUT, 'mascot.webp'));
}
// Videos: key out the light studio background into transparent VP9 WebM. Needs ffmpeg on PATH.
const videos = [
  ['gemini_generated_video_7b46d6a1.mp4', 'mascot-loop.webm'],
  ['gemini_generated_video_9f803f63.mp4', 'mascot-intro.webm'],
];
for (const [file, out] of videos) {
  try {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src(file), '-an', '-vf',
      'crop=600:1240:60:40,scale=360:-2,format=rgba,colorkey=0xEEE9E2:0.10:0.08,format=yuva420p',
      '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '34', '-row-mt', '1', '-auto-alt-ref', '0',
      path.join(OUT, out)]);
    console.log('video', out);
  } catch (e) {
    console.warn('skipped video (is ffmpeg installed?)', out, e.message);
  }
}
console.log('done');
