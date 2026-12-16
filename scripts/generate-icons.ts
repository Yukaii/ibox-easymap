import sharp from 'sharp';

// Hand-drawn sources, both in public/:
//   logo.svg    — full-bleed app icon, subject inside the 80% safe circle (maskable-safe)
//   favicon.svg — the same mark on a rounded tile, served as SVG directly
// Outputs: public/icons/*.png and public/og-image.png. Run with `bun run icons`.
// The share image plots every locker from public/ibox-boxes.json, so run
// `bun run dump-data` first.

const BRAND = '#1BBABC';
const INK = '#0B4546';

const read = async (path: string) => Buffer.from(await Bun.file(path).arrayBuffer());
const logo = await read('./public/logo.svg');
const favicon = await read('./public/favicon.svg');

// Rasterise well above the target size so curves stay sharp after downscaling.
const raster = (svg: Buffer, size: number) =>
  sharp(svg, { density: 1200 }).resize(size, size).png({ compressionLevel: 9, palette: true });

// Rounded-corner tile for purpose "any": launchers that don't mask show it as-is,
// so it gets the favicon's 7/32 corner radius instead of a hard square.
const rounded = (size: number) => {
  const r = Math.round(size * (7 / 32));
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}"/></svg>`,
  );
  return async (name: string) => {
    const full = await sharp(logo, { density: 1200 }).resize(size, size).png().toBuffer();
    await sharp(full)
      .composite([{ input: mask, blend: 'dest-in' }])
      .png({ compressionLevel: 9, palette: true })
      .toFile(`./public/icons/${name}`);
    console.log(`Generated ${name} (${size}x${size}, rounded)`);
  };
};

await rounded(192)('icon-192.png');
await rounded(512)('icon-512.png');

// Full-bleed: the platform applies its own mask (Android adaptive icons, iOS squircle).
for (const [name, size] of [
  ['icon-maskable-512.png', 512],
  ['apple-touch-icon.png', 180],
] as const) {
  await raster(logo, size).toFile(`./public/icons/${name}`);
  console.log(`Generated ${name} (${size}x${size}, full-bleed)`);
}

// --- Social share image (1200x630) -------------------------------------------

type Box = { Longitude: string; Latitude: string };
const dataFile = Bun.file('./public/ibox-boxes.json');
if (!(await dataFile.exists())) {
  throw new Error('public/ibox-boxes.json is missing: run `bun run dump-data` before `bun run icons`.');
}
const boxes = (await dataFile.json()) as Box[];
const points = boxes
  .map((b) => [Number(b.Longitude), Number(b.Latitude)] as const)
  // A few source records have latitude and longitude swapped; put them back.
  .map(([lon, lat]) => (lon < lat ? ([lat, lon] as const) : ([lon, lat] as const)))
  .filter(([lon, lat]) => lon > 117 && lon < 123 && lat > 21 && lat < 27);

// Equirectangular projection of every locker into the right-hand panel; together
// the dots draw Taiwan, Penghu, Kinmen and Matsu without any map data.
const lons = points.map((p) => p[0]);
const lats = points.map((p) => p[1]);
const [minLon, maxLon, minLat, maxLat] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
const kx = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
const box = { x: 650, y: 40, w: 500, h: 550 };
const scale = Math.min(box.w / ((maxLon - minLon) * kx), box.h / (maxLat - minLat));
const offX = box.x + (box.w - (maxLon - minLon) * kx * scale) / 2;
const offY = box.y + (box.h - (maxLat - minLat) * scale) / 2;
const dots = points
  .map(([lon, lat]) => {
    const x = offX + (lon - minLon) * kx * scale;
    const y = offY + (maxLat - lat) * scale;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2"/>`;
  })
  .join('');

// Embed the favicon mark as a nested <svg> so the share image uses the exact same drawing.
const mark = favicon.toString().replace('<svg ', '<svg x="80" y="96" width="132" height="132" ');
const font = `'PingFang TC','Noto Sans TC','Noto Sans CJK TC','Microsoft JhengHei',sans-serif`;
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#FFFFFF"/>
  <rect x="610" width="590" height="630" fill="#EEF9F9"/>
  <g fill="${BRAND}" fill-opacity=".7">${dots}</g>
  ${mark}
  <text x="80" y="330" font-family="${font}" font-size="88" font-weight="700" fill="#0A0A0A">i郵箱地圖</text>
  <text x="84" y="398" font-family="${font}" font-size="34" fill="#404040">全台 i郵箱 位置、地址</text>
  <text x="84" y="446" font-family="${font}" font-size="34" fill="#404040">與即時可用箱位查詢</text>
  <text x="84" y="540" font-family="${font}" font-size="28" font-weight="600" fill="${INK}">ibox.yukai.dev</text>
</svg>`;
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile('./public/og-image.png');
console.log(`Generated og-image.png (1200x630, ${points.length} lockers)`);
