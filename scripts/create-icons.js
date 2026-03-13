#!/usr/bin/env node
/**
 * Creates minimal PNG tray icons without external dependencies.
 * Uses raw PNG binary format (DEFLATE-compressed, IDAT chunk).
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const assetsDir = path.join(__dirname, '../assets');
fs.mkdirSync(assetsDir, { recursive: true });

function createPNG(width, height, colorFn) {
  // PNG signature
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  function ihdr(w, h) {
    const data = Buffer.alloc(13);
    data.writeUInt32BE(w, 0);
    data.writeUInt32BE(h, 4);
    data[8] = 8;  // bit depth
    data[9] = 2;  // color type: RGB
    data[10] = 0; // compression
    data[11] = 0; // filter
    data[12] = 0; // interlace
    return makeChunk('IHDR', data);
  }

  // Build raw pixel rows
  const rows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 3);
    row[0] = 0; // filter type: None
    for (let x = 0; x < width; x++) {
      const [r, g, b] = colorFn(x, y, width, height);
      row[1 + x * 3] = r;
      row[1 + x * 3 + 1] = g;
      row[1 + x * 3 + 2] = b;
    }
    rows.push(row);
  }
  const raw = Buffer.concat(rows);
  const compressed = zlib.deflateSync(raw);
  const idat = makeChunk('IDAT', compressed);

  // IEND chunk
  const iend = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdr(width, height), idat, iend]);
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBytes = Buffer.from(type, 'ascii');
  const crc = crc32(Buffer.concat([typeBytes, data]));
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc >>> 0, 0);
  return Buffer.concat([len, typeBytes, data, crcBuf]);
}

// CRC32 implementation
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) crc = CRC_TABLE[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF);
}

// Icon color definitions: circle with letter "C"
function makeIconColor(circleR, circleG, circleB) {
  return (x, y, w, h) => {
    const cx = w / 2, cy = h / 2;
    const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
    const radius = Math.min(w, h) * 0.38;
    const bgColor = [13, 17, 23]; // #0d1117

    if (dist <= radius) {
      return [circleR, circleG, circleB];
    }
    return bgColor;
  };
}

const SIZE = 22;

const icons = {
  'tray-normal.png':  makeIconColor(139, 148, 158), // #8b949e
  'tray-green.png':   makeIconColor(63, 185, 80),   // #3fb950
  'tray-yellow.png':  makeIconColor(210, 153, 34),  // #d29922
  'tray-red.png':     makeIconColor(248, 81, 73),   // #f85149
};

for (const [filename, colorFn] of Object.entries(icons)) {
  const png = createPNG(SIZE, SIZE, colorFn);
  fs.writeFileSync(path.join(assetsDir, filename), png);
  console.log(`✓ Created ${filename} (${SIZE}x${SIZE})`);
}

// Also create a larger icon for the app
const appIcon = createPNG(64, 64, makeIconColor(88, 166, 255)); // #58a6ff
fs.writeFileSync(path.join(assetsDir, 'icon.png'), appIcon);
console.log('✓ Created icon.png (64x64)');

console.log('\nAll icons created successfully!');
