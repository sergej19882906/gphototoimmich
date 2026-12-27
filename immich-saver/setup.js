#!/usr/bin/env node
/**
 * Setup script for Google Photos to Immich Saver
 * 
 * This script:
 * 1. Generates PNG icons from the SVG template
 * 2. Validates all required files exist
 * 3. Prints installation instructions
 * 
 * Usage: node setup.js
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

console.log('🔧 Google Photos to Immich Saver — Setup\n');

// ============================================
// PNG Generator
// ============================================

function createPNG(width, height, pixelFn) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  
  // IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;  // bit depth
  ihdrData[9] = 6;  // RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdr = createChunk('IHDR', ihdrData);

  // IDAT
  const rawData = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    rawData[rowStart] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 4;
      const [r, g, b, a] = pixelFn(x, y, width, height);
      rawData[px] = r;
      rawData[px + 1] = g;
      rawData[px + 2] = b;
      rawData[px + 3] = a;
    }
  }
  const idat = createChunk('IDAT', zlib.deflateSync(rawData));
  const iend = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

function createChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crcBuf]);
}

function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let j = 0; j < 8; j++) {
      c = (c >>> 1) ^ (c & 1 ? 0xEDB88320 : 0);
    }
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// Draw the icon pixel
function drawPixel(x, y, w, h) {
  const nx = (x / w) * 128;
  const ny = (y / h) * 128;
  const cr = 20; // corner radius

  // Check if inside rounded rect
  let inside = true;
  const corners = [
    [cr, cr], [128 - cr, cr], [cr, 128 - cr], [128 - cr, 128 - cr]
  ];
  for (const [cx, cy] of corners) {
    const inCornerX = (cx < 64) ? nx < cr : nx > 128 - cr;
    const inCornerY = (cy < 64) ? ny < cr : ny > 128 - cr;
    if (inCornerX && inCornerY) {
      const dx = nx - cx;
      const dy = ny - cy;
      if (dx * dx + dy * dy > cr * cr) inside = false;
    }
  }
  if (nx < 0 || nx > 128 || ny < 0 || ny > 128) inside = false;
  if (!inside) return [0, 0, 0, 0];

  // Background gradient
  const t = ny / 128;
  const bg = [
    Math.round(59 - t * 20),
    Math.round(130 - t * 30),
    Math.round(246 - t * 40),
    255
  ];

  // Camera body
  if (nx >= 24 && nx <= 104 && ny >= 40 && ny <= 96) return [255, 255, 255, 242];
  // Camera top
  if (nx >= 44 && nx <= 68 && ny >= 32 && ny <= 44) return [255, 255, 255, 242];

  // Lens
  const ld = Math.sqrt((nx - 64) ** 2 + (ny - 68) ** 2);
  if (ld <= 6) return [59, 130, 246, 255];
  if (ld <= 12) return [255, 255, 255, 153];
  if (ld <= 18) return [59, 130, 246, 204];

  // Download arrow
  if (nx >= 90 && nx <= 102 && ny >= 90 && ny <= 104) return [16, 185, 129, 255];
  if (ny >= 104 && ny <= 118) {
    const at = (ny - 104) / 14;
    const ahw = at * 14;
    if (nx >= 96 - ahw && nx <= 96 + ahw) return [16, 185, 129, 255];
  }

  // Photo indicator
  if (nx >= 30 && nx <= 42 && ny >= 46 && ny <= 56) return [16, 185, 129, 204];

  return bg;
}

// ============================================
// Main Setup
// ============================================

const iconsDir = path.join(__dirname, 'icons');

// Create icons directory
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Generate icons
console.log('📸 Генерация иконок...');
const sizes = [16, 48, 128];
sizes.forEach(size => {
  const png = createPNG(size, size, drawPixel);
  const filePath = path.join(iconsDir, `icon${size}.png`);
  fs.writeFileSync(filePath, png);
  console.log(`   ✅ icon${size}.png (${png.length} bytes)`);
});

// Validate required files
console.log('\n📋 Проверка файлов...');
const requiredFiles = [
  'manifest.json',
  'background.js',
  'content.js',
  'popup.html',
  'popup.js'
];

let allGood = true;
requiredFiles.forEach(file => {
  const exists = fs.existsSync(path.join(__dirname, file));
  console.log(`   ${exists ? '✅' : '❌'} ${file}`);
  if (!exists) allGood = false;
});

if (allGood) {
  console.log('\n✅ Все файлы на месте!');
  console.log('\n📦 Установка в Chrome:');
  console.log('   1. Откройте chrome://extensions/');
  console.log('   2. Включите "Режим разработчика"');
  console.log('   3. Нажмите "Загрузить распакованное расширение"');
  console.log(`   4. Выберите папку: ${__dirname}`);
  console.log('\n🎉 Готово! Расширение установлено.');
} else {
  console.log('\n❌ Некоторые файлы отсутствуют!');
}
