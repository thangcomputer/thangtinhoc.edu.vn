// Tao favicon tinh (PNG/ICO) tu 1 anh nguon de Google + trinh duyet doc duoc ma khong can JS.
// Dung: node scripts/make-favicons.cjs <duong-dan-anh-nguon>
const fs = require('fs');
const path = require('path');
const sharp = require(path.join(__dirname, '..', 'client', 'node_modules', 'sharp'));

const src = process.argv[2];
if (!src || !fs.existsSync(src)) {
  console.error('Usage: node scripts/make-favicons.cjs <source-image>');
  process.exit(1);
}

const targets = [
  path.join(__dirname, '..', 'client', 'public'),
  path.join(__dirname, '..', 'admin', 'public'),
];

async function square(size, bg = { r: 255, g: 255, b: 255, alpha: 0 }) {
  return sharp(src)
    .resize(size, size, { fit: 'contain', background: bg, kernel: 'lanczos3' })
    .png()
    .toBuffer();
}

function buildIco(pngs) {
  // ICO chua cac anh PNG (ho tro tu Windows Vista+, moi trinh duyet hien dai)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const entries = [];
  let offset = 6 + 16 * pngs.length;
  for (const { size, buf } of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(buf.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += buf.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.buf)]);
}

(async () => {
  const white = { r: 255, g: 255, b: 255, alpha: 1 };
  const files = {
    'favicon-48x48.png': await square(48),
    'favicon-96x96.png': await square(96),
    'favicon-192x192.png': await square(192),
    'apple-touch-icon.png': await square(180, white),
  };
  const ico = buildIco([
    { size: 16, buf: await square(16) },
    { size: 32, buf: await square(32) },
    { size: 48, buf: files['favicon-48x48.png'] },
  ]);
  const b64 = files['favicon-192x192.png'].toString('base64');
  // SVG nhung truc tiep PNG (khong tham chieu file ngoai -> trinh duyet hien duoc)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="192" height="192" viewBox="0 0 192 192"><image width="192" height="192" xlink:href="data:image/png;base64,${b64}"/></svg>\n`;

  for (const dir of targets) {
    for (const [name, buf] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), buf);
    fs.writeFileSync(path.join(dir, 'favicon.ico'), ico);
    fs.writeFileSync(path.join(dir, 'favicon.svg'), svg);
    console.log('[favicons] OK ->', dir);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
