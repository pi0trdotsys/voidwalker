// Generuje ikony PNG (fioletowe oczy w ciemnej pustce) bez żadnych zależności.
// Użycie:  node tools/make-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8 bit, RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    pixels.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]);
}

// Kolor w punkcie (u,v) w [0,1]^2 – zwraca [r,g,b,a] lub null (przezroczyste).
function sample(u, v) {
  // zaokrąglony kwadrat
  const r = 0.22;
  const dx = Math.max(Math.abs(u - 0.5) - (0.5 - r), 0);
  const dy = Math.max(Math.abs(v - 0.5) - (0.5 - r), 0);
  if (Math.hypot(dx, dy) > r) return null;

  // tło: prawie czarna fiolet-granatowa pustka
  const t = (u + v) / 2;
  let c = [18 - 10 * t, 10 - 6 * t, 30 - 16 * t, 255];

  // poświata wokół oczu
  const glow = (cx) => Math.exp(-((u - cx) ** 2 / 0.018 + (v - 0.49) ** 2 / 0.012));
  const g = Math.min(1, glow(0.29) + glow(0.71));
  c = [c[0] + 110 * g, c[1] + 25 * g, c[2] + 150 * g, 255];

  // oczy: fioletowe pasy z jaśniejszym wnętrzem
  const eye = (u0, u1) => u >= u0 && u <= u1 && v >= 0.41 && v <= 0.57;
  if (eye(0.13, 0.45) || eye(0.55, 0.87)) {
    const inner = (u > 0.30 && u < 0.45) || (u > 0.55 && u < 0.70);
    c = inner ? [245, 208, 254, 255] : [178, 102, 255, 255];
  }
  return c;
}

function render(size) {
  const SS = 4; // supersampling
  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = sample((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size);
          if (c) { r += c[0] * c[3]; g += c[1] * c[3]; b += c[2] * c[3]; a += c[3]; }
        }
      }
      const n = SS * SS;
      const o = (y * size + x) * 4;
      if (a > 0) {
        px[o] = Math.round(r / a); px[o + 1] = Math.round(g / a); px[o + 2] = Math.round(b / a);
        px[o + 3] = Math.round(a / n);
      }
    }
  }
  return png(size, px);
}

const outDir = path.join(__dirname, '..', 'icons');
fs.mkdirSync(outDir, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  fs.writeFileSync(path.join(outDir, `icon${size}.png`), render(size));
  console.log('icon' + size + '.png');
}
