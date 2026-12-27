/**
 * Скрипт для генерации PNG иконок расширения
 * Запуск: node generate-icons.js
 * 
 * Создаёт простые PNG иконки 16x16, 48x48 и 128x128
 * с градиентом синего цвета и символом камеры.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function createPNG(width, height, pixels) {
  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type: RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdr = createChunk('IHDR', ihdrData);

  // IDAT chunk (image data)
  const rawData = Buffer.alloc(height * (1 + width * 4)); // filter byte + RGBA per pixel
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + width * 4);
    rawData[rowOffset] = 0; // no filter
    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;
      const color = pixels(x, y, width, height);
      rawData[pixelOffset] = color[0];     // R
      rawData[pixelOffset + 1] = color[1]; // G
      rawData[pixelOffset + 2] = color[2]; // B
      rawData[pixelOffset + 3] = color[3]; // A
    }
  }
  const compressed = zlib.deflateSync(rawData);
  const idat = createChunk('IDAT', compressed);

  // IEND chunk
  const iend = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcData), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// Функция отрисовки иконки
function drawIcon(x, y, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const scale = w / 128;

  // Нормализованные координаты (0-128)
  const nx = (x / w) * 128;
  const ny = (y / h) * 128;

  // Фон - скругленный прямоугольник (синий градиент)
  const cornerRadius = 20;
  let isInside = true;

  // Проверка границ скругленного прямоугольника
  if (nx < cornerRadius && ny < cornerRadius) {
    const dx = cornerRadius - nx;
    const dy = cornerRadius - ny;
    if (dx * dx + dy * dy > cornerRadius * cornerRadius) isInside = false;
  }
  if (nx > 128 - cornerRadius && ny < cornerRadius) {
    const dx = nx - (128 - cornerRadius);
    const dy = cornerRadius - ny;
    if (dx * dx + dy * dy > cornerRadius * cornerRadius) isInside = false;
  }
  if (nx < cornerRadius && ny > 128 - cornerRadius) {
    const dx = cornerRadius - nx;
    const dy = ny - (128 - cornerRadius);
    if (dx * dx + dy * dy > cornerRadius * cornerRadius) isInside = false;
  }
  if (nx > 128 - cornerRadius && ny > 128 - cornerRadius) {
    const dx = nx - (128 - cornerRadius);
    const dy = ny - (128 - cornerRadius);
    if (dx * dx + dy * dy > cornerRadius * cornerRadius) isInside = false;
  }

  if (nx < 0 || nx > 128 || ny < 0 || ny > 128) isInside = false;

  if (!isInside) return [0, 0, 0, 0]; // Прозрачный

  // Градиент фона (синий)
  const gradientT = ny / 128;
  const bgR = Math.round(59 - gradientT * 20);
  const bgG = Math.round(130 - gradientT * 30);
  const bgB = Math.round(246 - gradientT * 40);

  // Камера - белый прямоугольник
  const camLeft = 24, camRight = 104, camTop = 40, camBottom = 96;
  const camRadius = 8;
  let isCamera = nx >= camLeft && nx <= camRight && ny >= camTop && ny <= camBottom;

  // Скругления камеры
  if (isCamera) {
    if (nx < camLeft + camRadius && ny < camTop + camRadius) {
      const dx = (camLeft + camRadius) - nx;
      const dy = (camTop + camRadius) - ny;
      if (dx * dx + dy * dy > camRadius * camRadius) isCamera = false;
    }
    if (nx > camRight - camRadius && ny < camTop + camRadius) {
      const dx = nx - (camRight - camRadius);
      const dy = (camTop + camRadius) - ny;
      if (dx * dx + dy * dy > camRadius * camRadius) isCamera = false;
    }
    if (nx < camLeft + camRadius && ny > camBottom - camRadius) {
      const dx = (camLeft + camRadius) - nx;
      const dy = ny - (camBottom - camRadius);
      if (dx * dx + dy * dy > camRadius * camRadius) isCamera = false;
    }
    if (nx > camRight - camRadius && ny > camBottom - camRadius) {
      const dx = nx - (camRight - camRadius);
      const dy = ny - (camBottom - camRadius);
      if (dx * dx + dy * dy > camRadius * camRadius) isCamera = false;
    }
  }

  if (isCamera) return [255, 255, 255, 242];

  // Верх камеры (вспышка)
  const flashLeft = 44, flashRight = 68, flashTop = 32, flashBottom = 44;
  if (nx >= flashLeft && nx <= flashRight && ny >= flashTop && ny <= flashBottom) {
    return [255, 255, 255, 242];
  }

  // Объектив камеры (концентрические круги)
  const lensCx = 64, lensCy = 68;
  const distToLens = Math.sqrt((nx - lensCx) ** 2 + (ny - lensCy) ** 2);

  if (distToLens <= 18) {
    if (distToLens <= 6) return [59, 130, 246, 255]; // Центр
    if (distToLens <= 12) return [255, 255, 255, 153]; // Среднее кольцо
    return [59, 130, 246, 204]; // Внешнее кольцо
  }

  // Стрелка загрузки (зеленая)
  const arrowX = 96, arrowTopY = 90, arrowBottomY = 118;
  const arrowWidth = 14;

  // Вертикальная часть стрелки
  if (nx >= arrowX - 6 && nx <= arrowX + 6 && ny >= arrowTopY && ny <= arrowBottomY - 10) {
    return [16, 185, 129, 255];
  }

  // Треугольная часть стрелки (вниз)
  const arrowTipY = arrowBottomY;
  const arrowBaseY = arrowBottomY - 14;
  if (ny >= arrowBaseY && ny <= arrowTipY) {
    const t = (ny - arrowBaseY) / (arrowTipY - arrowBaseY);
    const halfWidth = t * arrowWidth;
    if (nx >= arrowX - halfWidth && nx <= arrowX + halfWidth) {
      return [16, 185, 129, 255];
    }
  }

  // Маленький квадрат (индикатор фото)
  if (nx >= 30 && nx <= 42 && ny >= 46 && ny <= 56) {
    return [16, 185, 129, 204];
  }

  return [bgR, bgG, bgB, 255];
}

// Генерация иконок
const iconsDir = path.join(__dirname, 'icons');

if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

const sizes = [16, 48, 128];

sizes.forEach(size => {
  const png = createPNG(size, size, drawIcon);
  const filePath = path.join(iconsDir, `icon${size}.png`);
  fs.writeFileSync(filePath, png);
  console.log(`✅ Создана иконка: icons/icon${size}.png (${png.length} bytes)`);
});

console.log('\n🎉 Все иконки созданы!');
