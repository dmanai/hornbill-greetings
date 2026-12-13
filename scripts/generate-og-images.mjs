import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Pure-Node PNG encoder + anti-aliased 2D drawing primitives
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Use Sub filter (type 1) on each scanline for better compression
  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 1; // Sub filter
    const srcStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= 4 ? rgba[srcStart + x - 4] : 0;
      raw[rowStart + 1 + x] = (rgba[srcStart + x] - left) & 0xff;
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

class Canvas2D {
  constructor(width, height, bgHex = '#FAF7F2') {
    this.width = width;
    this.height = height;
    this.buf = new Uint8Array(width * height * 4);
    const [r, g, b] = hexToRgb(bgHex);
    for (let i = 0; i < width * height; i++) {
      const p = i * 4;
      this.buf[p] = r;
      this.buf[p + 1] = g;
      this.buf[p + 2] = b;
      this.buf[p + 3] = 255;
    }
  }

  blendPixel(x, y, r, g, b, alpha) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || alpha <= 0) return;
    const p = (y * this.width + x) * 4;
    const a = Math.min(1, Math.max(0, alpha));
    const inv = 1 - a;
    this.buf[p] = Math.round(this.buf[p] * inv + r * a);
    this.buf[p + 1] = Math.round(this.buf[p + 1] * inv + g * a);
    this.buf[p + 2] = Math.round(this.buf[p + 2] * inv + b * a);
  }

  fillRect(x, y, w, h, hex, alpha = 1) {
    const [r, g, b] = hexToRgb(hex);
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.width, Math.ceil(x + w));
    const y1 = Math.min(this.height, Math.ceil(y + h));
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.blendPixel(px, py, r, g, b, alpha);
      }
    }
  }

  strokeRect(x, y, w, h, thickness, hex, alpha = 1) {
    this.fillRect(x, y, w, thickness, hex, alpha);
    this.fillRect(x, y + h - thickness, w, thickness, hex, alpha);
    this.fillRect(x, y, thickness, h, hex, alpha);
    this.fillRect(x + w - thickness, y, thickness, h, hex, alpha);
  }

  fillCircle(cx, cy, radius, hex, alpha = 1) {
    const [r, g, b] = hexToRgb(hex);
    const x0 = Math.max(0, Math.floor(cx - radius - 1));
    const y0 = Math.max(0, Math.floor(cy - radius - 1));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + radius + 1));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + radius + 1));
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const d = Math.hypot(px - cx, py - cy);
        if (d <= radius + 0.75) {
          const aa = d <= radius - 0.75 ? 1 : Math.max(0, (radius + 0.75 - d) / 1.5);
          this.blendPixel(px, py, r, g, b, alpha * aa);
        }
      }
    }
  }

  strokeCircle(cx, cy, radius, thickness, hex, alpha = 1) {
    const [r, g, b] = hexToRgb(hex);
    const half = thickness / 2;
    const x0 = Math.max(0, Math.floor(cx - radius - half - 1));
    const y0 = Math.max(0, Math.floor(cy - radius - half - 1));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + radius + half + 1));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + radius + half + 1));
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const d = Math.abs(Math.hypot(px - cx, py - cy) - radius);
        if (d <= half + 0.75) {
          const aa = d <= half - 0.75 ? 1 : Math.max(0, (half + 0.75 - d) / 1.5);
          this.blendPixel(px, py, r, g, b, alpha * aa);
        }
      }
    }
  }

  drawLine(x1, y1, x2, y2, thickness, hex, alpha = 1) {
    const [r, g, b] = hexToRgb(hex);
    const half = thickness / 2;
    const minX = Math.max(0, Math.floor(Math.min(x1, x2) - half - 1));
    const maxX = Math.min(this.width - 1, Math.ceil(Math.max(x1, x2) + half + 1));
    const minY = Math.max(0, Math.floor(Math.min(y1, y2) - half - 1));
    const maxY = Math.min(this.height - 1, Math.ceil(Math.max(y1, y2) + half + 1));
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
        const projX = x1 + t * dx;
        const projY = y1 + t * dy;
        const d = Math.hypot(px - projX, py - projY);
        if (d <= half + 0.75) {
          const aa = d <= half - 0.75 ? 1 : Math.max(0, (half + 0.75 - d) / 1.5);
          this.blendPixel(px, py, r, g, b, alpha * aa);
        }
      }
    }
  }

  fillTriangle(x1, y1, x2, y2, x3, y3, hex, alpha = 1) {
    const [r, g, b] = hexToRgb(hex);
    const minX = Math.max(0, Math.floor(Math.min(x1, x2, x3)));
    const maxX = Math.min(this.width - 1, Math.ceil(Math.max(x1, x2, x3)));
    const minY = Math.max(0, Math.floor(Math.min(y1, y2, y3)));
    const maxY = Math.min(this.height - 1, Math.ceil(Math.max(y1, y2, y3)));
    const area = (x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1);
    if (area === 0) return;
    const sign = area > 0 ? 1 : -1;
    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const w1 = ((x2 - x1) * (py - y1) - (y2 - y1) * (px - x1)) * sign;
        const w2 = ((x3 - x2) * (py - y2) - (y3 - y2) * (px - x2)) * sign;
        const w3 = ((x1 - x3) * (py - y3) - (y1 - y3) * (px - x3)) * sign;
        if (w1 >= 0 && w2 >= 0 && w3 >= 0) {
          this.blendPixel(px, py, r, g, b, alpha);
        }
      }
    }
  }

  fillEllipse(cx, cy, rx, ry, hex, alpha = 1) {
    const [r, g, b] = hexToRgb(hex);
    const x0 = Math.max(0, Math.floor(cx - rx - 1));
    const y0 = Math.max(0, Math.floor(cy - ry - 1));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rx + 1));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + ry + 1));
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const nx = (px - cx) / rx;
        const ny = (py - cy) / ry;
        const d = Math.hypot(nx, ny);
        if (d <= 1.03) {
          const aa = d <= 0.97 ? 1 : Math.max(0, (1.03 - d) / 0.06);
          this.blendPixel(px, py, r, g, b, alpha * aa);
        }
      }
    }
  }

  drawStar(cx, cy, outerR, innerR, points, hex, alpha = 1) {
    const verts = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / points - Math.PI / 2;
      verts.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]);
    }
    for (let i = 0; i < verts.length; i++) {
      const [x1, y1] = verts[i];
      const [x2, y2] = verts[(i + 1) % verts.length];
      this.fillTriangle(cx, cy, x1, y1, x2, y2, hex, alpha);
    }
  }

  save(outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const png = encodePNG(this.width, this.height, this.buf);
    fs.writeFileSync(outPath, png);
    return png.length;
  }
}

// Crisp 5x7 bitmap font for clean uppercase/title OG text
const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
};

function drawTextCentered(canvas, text, cy, scale, hex, alpha = 1) {
  const upper = text.toUpperCase();
  const charW = 5 * scale;
  const gap = Math.round(scale * 1.4);
  const totalW = upper.length * charW + (upper.length - 1) * gap;
  let x = Math.round((canvas.width - totalW) / 2);
  const y = Math.round(cy - (7 * scale) / 2);

  for (const ch of upper) {
    const glyph = FONT_5X7[ch] || FONT_5X7[' '];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === '1') {
          canvas.fillRect(x + col * scale, y + row * scale, scale, scale, hex, alpha);
        }
      }
    }
    x += charW + gap;
  }
}

function drawBaseCard(canvas, borderHex, accentHex) {
  // Subtle warm inner card panel
  canvas.fillRect(36, 36, canvas.width - 72, canvas.height - 72, '#FAF6F0', 1);
  canvas.strokeRect(36, 36, canvas.width - 72, canvas.height - 72, 4, borderHex, 0.85);
  canvas.strokeRect(52, 52, canvas.width - 104, canvas.height - 104, 2, accentHex, 0.45);
}

function generateChristmas() {
  const c = new Canvas2D(1200, 630, '#F3ECE1');
  drawBaseCard(c, '#15803D', '#991B1B');

  // Top pine garland line & hanging ornaments
  c.drawLine(140, 54, 140, 150, 3, '#15803D', 0.8);
  c.fillCircle(140, 175, 28, '#991B1B', 0.95);
  c.fillCircle(132, 166, 7, '#FAF7F2', 0.45);

  c.drawLine(240, 54, 240, 120, 3, '#15803D', 0.8);
  c.fillCircle(240, 142, 22, '#D97706', 0.95);
  c.fillCircle(233, 135, 5, '#FAF7F2', 0.45);

  c.drawLine(960, 54, 960, 120, 3, '#15803D', 0.8);
  c.fillCircle(960, 142, 22, '#D97706', 0.95);
  c.fillCircle(953, 135, 5, '#FAF7F2', 0.45);

  c.drawLine(1060, 54, 1060, 150, 3, '#15803D', 0.8);
  c.fillCircle(1060, 175, 28, '#991B1B', 0.95);
  c.fillCircle(1052, 166, 7, '#FAF7F2', 0.45);

  // Center golden star emblem
  c.drawStar(600, 165, 42, 18, 5, '#D97706', 0.95);
  // Pine accents flanking star
  c.fillTriangle(515, 180, 545, 155, 545, 185, '#15803D', 0.85);
  c.fillTriangle(685, 180, 655, 155, 655, 185, '#15803D', 0.85);

  drawTextCentered(c, 'MERRY CHRISTMAS', 300, 10, '#15803D', 1);
  c.fillRect(420, 365, 360, 3, '#991B1B', 0.6);
  drawTextCentered(c, 'DIGITAL GREETING CARD', 420, 4, '#2C221E', 0.85);
  drawTextCentered(c, 'HORNBILL DIGITAL GREETINGS', 515, 3, '#B45309', 0.9);

  return c.save('public/og/christmas.png');
}

function generateNewYear() {
  const c = new Canvas2D(1200, 630, '#F3ECE1');
  drawBaseCard(c, '#D97706', '#B45309');

  // Golden starburst fireworks
  const bursts = [
    [180, 170, 52, '#D97706'],
    [1020, 170, 52, '#D97706'],
    [220, 460, 34, '#B45309'],
    [980, 460, 34, '#B45309'],
  ];
  for (const [bx, by, br, col] of bursts) {
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI) / 6;
      c.drawLine(
        bx + Math.cos(ang) * 10,
        by + Math.sin(ang) * 10,
        bx + Math.cos(ang) * br,
        by + Math.sin(ang) * br,
        3,
        col,
        0.75
      );
    }
    c.fillCircle(bx, by, 7, col, 0.95);
  }

  c.drawStar(600, 160, 38, 15, 8, '#D97706', 0.95);
  drawTextCentered(c, 'HAPPY NEW YEAR', 300, 10, '#B45309', 1);
  c.fillRect(420, 365, 360, 3, '#D97706', 0.65);
  drawTextCentered(c, 'WARM WISHES FOR THE YEAR AHEAD', 420, 3, '#2C221E', 0.85);
  drawTextCentered(c, 'HORNBILL DIGITAL GREETINGS', 515, 3, '#B45309', 0.9);

  return c.save('public/og/newyear.png');
}

function generateBirthday() {
  const c = new Canvas2D(1200, 630, '#EFE9DF');
  drawBaseCard(c, '#C2410C', '#D97706');

  // Bunting flags across top
  const flagColors = ['#C2410C', '#D97706', '#15803D', '#B45309', '#C2410C', '#D97706', '#15803D'];
  for (let i = 0; i < 7; i++) {
    const fx = 180 + i * 130;
    c.fillTriangle(fx, 56, fx + 80, 56, fx + 40, 118, flagColors[i], 0.88);
  }

  // Balloons on left and right
  c.fillEllipse(155, 290, 36, 46, '#C2410C', 0.9);
  c.drawLine(155, 336, 155, 420, 2, '#78716C', 0.7);
  c.fillEllipse(1045, 290, 36, 46, '#D97706', 0.9);
  c.drawLine(1045, 336, 1045, 420, 2, '#78716C', 0.7);

  drawTextCentered(c, 'HAPPY BIRTHDAY', 290, 10, '#C2410C', 1);
  c.fillRect(420, 355, 360, 3, '#D97706', 0.65);
  drawTextCentered(c, 'CELEBRATE WITH WARM WISHES', 415, 4, '#2C221E', 0.85);
  drawTextCentered(c, 'HORNBILL DIGITAL GREETINGS', 515, 3, '#B45309', 0.9);

  return c.save('public/og/birthday.png');
}

function generateAnniversary() {
  const c = new Canvas2D(1200, 630, '#F3ECE1');
  drawBaseCard(c, '#881337', '#D97706');

  // Intertwined rings
  c.strokeCircle(575, 165, 38, 6, '#D97706', 0.92);
  c.strokeCircle(625, 165, 38, 6, '#881337', 0.88);

  // Botanical vine accents
  c.drawLine(430, 165, 515, 165, 3, '#15803D', 0.65);
  c.drawLine(685, 165, 770, 165, 3, '#15803D', 0.65);
  c.fillEllipse(465, 152, 14, 7, '#15803D', 0.75);
  c.fillEllipse(735, 152, 14, 7, '#15803D', 0.75);

  drawTextCentered(c, 'HAPPY ANNIVERSARY', 295, 9, '#881337', 1);
  c.fillRect(420, 360, 360, 3, '#D97706', 0.65);
  drawTextCentered(c, 'CELEBRATING LOVE AND TOGETHERNESS', 420, 3, '#2C221E', 0.85);
  drawTextCentered(c, 'HORNBILL DIGITAL GREETINGS', 515, 3, '#881337', 0.9);

  return c.save('public/og/anniversary.png');
}

function generateRip() {
  const c = new Canvas2D(1200, 630, '#EFE9DF');
  drawBaseCard(c, '#78716C', '#A8A29E');

  // Dignified olive branch motif
  c.drawLine(500, 175, 700, 175, 3, '#78716C', 0.8);
  const leaves = [
    [535, 163],
    [570, 160],
    [630, 160],
    [665, 163],
    [552, 187],
    [648, 187],
  ];
  for (const [lx, ly] of leaves) {
    c.fillEllipse(lx, ly, 15, 7, '#78716C', 0.75);
  }
  c.fillCircle(600, 175, 7, '#A8A29E', 0.9);

  drawTextCentered(c, 'IN LOVING MEMORY', 295, 9, '#2C221E', 1);
  c.fillRect(440, 360, 320, 2, '#78716C', 0.65);
  drawTextCentered(c, 'A RESPECTFUL MEMORIAL TRIBUTE', 420, 3, '#57534E', 0.9);
  drawTextCentered(c, 'HORNBILL DIGITAL GREETINGS', 515, 3, '#78716C', 0.9);

  return c.save('public/og/rip.png');
}

function generateAppIcons() {
  const sizes = [
    { size: 512, out: 'public/icon-512.png' },
    { size: 192, out: 'public/icon-192.png' },
    { size: 180, out: 'public/apple-touch-icon.png' },
    { size: 64, out: 'public/favicon.png' },
  ];
  for (const { size, out } of sizes) {
    const c = new Canvas2D(size, size, '#FAF7F2');
    const pad = Math.round(size * 0.1);
    c.fillRect(pad, pad, size - pad * 2, size - pad * 2, '#F3ECE1', 1);
    c.strokeRect(pad, pad, size - pad * 2, size - pad * 2, Math.max(2, Math.round(size * 0.03)), '#B45309', 1);
    c.drawStar(size / 2, size * 0.44, size * 0.22, size * 0.09, 5, '#D97706', 1);
    c.fillRect(size * 0.28, size * 0.72, size * 0.44, Math.max(2, size * 0.04), '#15803D', 0.9);
    c.save(out);
  }
}

const results = {
  christmas: generateChristmas(),
  newyear: generateNewYear(),
  birthday: generateBirthday(),
  anniversary: generateAnniversary(),
  rip: generateRip(),
};
generateAppIcons();

console.log('Generated OG PNGs (bytes):', results);
