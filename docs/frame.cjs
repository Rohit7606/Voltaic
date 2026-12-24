// Input is a full-page PNG from the running application. Keep every pixel intact.
const sharp = require('../web/node_modules/sharp');
const path = require('node:path');
const folder = process.argv[2];
async function frame(name, i) {
  const image = path.join(folder, name + '.png');
  const { width: w, height: h } = await sharp(image).metadata();
  const m = 126,
    b = 48,
    W = w + 2 * m,
    H = h + 2 * m + b;
  const color = ['#d2ff00', '#cdff00', '#b9c1b5', '#d2ff00', '#d4d4d4', '#d2ff00', '#cccccc', '#d2ff00'][i];
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
 <defs>
 <linearGradient id="d" x1="0" y1="0" x2="1" y2=".6"><stop stop-color="#868686"/><stop offset=".4" stop-color="#e9edeb"/><stop offset=".82" stop-color="#767676"/><stop offset="1" stop-color="#151515"/></linearGradient>
 <radialGradient id="g" cx=".1" cy=".88" r=".77"><stop stop-color="${color}"/><stop offset=".36" stop-color="${color}" stop-opacity=".96"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
 <radialGradient id="a" cx=".68" cy=".04" r=".56"><stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
 </defs>
 <rect width="100%" height="100%" fill="url(#d)"/><rect width="100%" height="100%" fill="url(#a)"/><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  const shadow = await sharp({ create: { width: W, height: H, channels: 4, background: '#0000' } })
    .composite([
      {
        input: { create: { width: w + 16, height: h + b, channels: 4, background: '#000b' } },
        left: m - 8,
        top: m + 31,
      },
    ])
    .png()
    .toBuffer();
  const rail =
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${b}"><rect width="${w}" height="${b}" fill="#202426"/>
 <circle cx="29" cy="24" r="7" fill="#f97d6c"/><circle cx="53" cy="24" r="7" fill="#e4bc57"/><circle cx="77" cy="24" r="7" fill="#8bca7e"/>
 <rect x="690" y="8" width="540" height="32" rx="9" fill="#121515"/><path d="M960 13l-7 12h6l-2 9 10-13h-7z" fill="#d2ff00"/>
 <path d="M1865 24h18m-9 -9v18M125 17l-7 7 7 7m24-14 7 7-7 7" stroke="#99a3a1" stroke-width="2" fill="none"/></svg>`);
  const window = await sharp({ create: { width: w, height: h + b, channels: 4, background: '#0000' } })
    .composite([
      { input: rail, top: 0, left: 0 },
      { input: image, top: b, left: 0 },
    ])
    .png()
    .toBuffer();
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h + b}"><rect width="100%" height="100%" rx="18"/></svg>`,
  );
  const plate = await sharp(window)
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
  await sharp(svg)
    .composite([
      { input: await sharp(shadow).blur(33).png().toBuffer() },
      { input: plate, left: m, top: m },
    ])
    .webp({ lossless: true })
    .toFile(__dirname + '/assets/' + name + '.webp');
}
(async () => {
  for (const [i, name] of [
    'bengaluru',
    'trichy',
    'manual',
    'uphill',
    'downhill',
    'depleted',
    'stations',
  ].entries())
    await frame(name, i);
})();
