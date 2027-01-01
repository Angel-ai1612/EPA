import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const directory = fileURLToPath(new URL('../public/icons/', import.meta.url));
const background = [26, 86, 219];
const paper = [255, 255, 255];

// Keep the ballot symbol inside the central maskable safe area.
function segmentDistance(x, y, ax, ay, bx, by) {
  const t = Math.max(0, Math.min(1,
    ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) /
    ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
}

function colorAt(x, y) {
  let color = background;
  if ((x >= 0.31 && x <= 0.69 && y >= 0.23 && y <= 0.69) ||
      (x >= 0.24 && x <= 0.76 && y >= 0.65 && y <= 0.77)) color = paper;
  const check = Math.min(
    segmentDistance(x, y, 0.38, 0.46, 0.46, 0.54),
    segmentDistance(x, y, 0.46, 0.54, 0.62, 0.36));
  if (check < 0.022 || (x >= 0.37 && x <= 0.63 && y >= 0.66 && y <= 0.68)) {
    color = background;
  }
  return color;
}

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  const crc = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, crc]);
}

function png(size) {
  // Two samples per axis soften edges without external imaging dependencies.
  const raw = Buffer.alloc(size * (1 + size * 3));
  let offset = 0;
  for (let y = 0; y < size; y++) {
    raw[offset++] = 0;
    for (let x = 0; x < size; x++) {
      const total = [0, 0, 0];
      for (const dy of [0.25, 0.75]) for (const dx of [0.25, 0.75]) {
        const color = colorAt((x + dx) / size, (y + dy) / size);
        for (let c = 0; c < 3; c++) total[c] += color[c];
      }
      for (const channel of total) raw[offset++] = Math.round(channel / 4);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 2; // Opaque RGB: maskable icons need a full background.
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(directory, { recursive: true });
for (const size of [192, 512]) {
  writeFileSync(new URL('../public/icons/icon-' + size + '.png', import.meta.url), png(size));
}
