// Run from the repository root. See docs/guide.md for optional artwork dependencies.
const fs = require('node:fs'),
  ts = require('../web/node_modules/typescript');
const dest = __dirname + '/assets/';
fs.mkdirSync(dest, { recursive: true });
// Load precisely the same model as the planner. No external services.
require.extensions['.ts'] = (m, f) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(f, 'utf8'), {
      compilerOptions: {
        esModuleInterop: true,
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
      },
    }).outputText,
    f,
  );
const { plan } = require('../web/src/lib/journey.ts');
const { PhysicsEngine } = require('../web/src/lib/physics/engine.ts');
const { models } = require('../web/src/lib/sample.ts');
const regional = require('../web/src/lib/regional.ts');
const ink = '#000000',
  panel = '#151515',
  lime = '#d2ff00',
  snow = '#ffffff',
  teal = '#70e8ce',
  gray = '#bdbdbd',
  amber = '#ffbe61';
const group = (transform, body) => '<g transform="' + transform + '">' + body + '</g>';
const place = (x, y, k, s) => group('translate(' + x + ' ' + y + ') scale(' + k + ')', s);
const rect = (x, y, w, h, c = ink, r = 0) =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" fill="' +
  c +
  '" rx="' +
  r +
  '"/>';
const dot = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>';
const path = (d, c, w = 2, fill = 'none') =>
  '<path d="' +
  d +
  '" stroke="' +
  c +
  '" stroke-width="' +
  w +
  '" stroke-linejoin="round" stroke-linecap="round" fill="' +
  fill +
  '"/>';
const solid = (d, c) => path(d, 'none', 0, c);
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const bolt = (x, y, k, c) => place(x, y, k, solid('M3 -17L-12 3H-2L-5 17L12 -4H2Z', c));
const outlines = fs.readFileSync(
  require.resolve('../web/node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2'),
);
async function generate() {
  const font = require('fontkit').create(Buffer.from(await require('wawoff2').decompress(outlines)));
  const fonts = {};
  function type(label, size, w = 500) {
    const face = (fonts[w] ??= font.getVariation({ wght: w }));
    const run = face.layout(label),
      scale = size / font.unitsPerEm;
    let x = 0;
    const d = run.glyphs
      .map((g, i) => {
        if (!g.id) throw Error('missing glyph ' + label);
        const p = run.positions[i],
          shape = g.path.translate(Math.round(x + p.xOffset), p.yOffset).toSVG();
        x += p.xAdvance;
        return shape;
      })
      .join('');
    return { d, scale, width: x * scale };
  }
  const text = (x, y, s, z = 24, c = snow, w = 500, align = 0) => {
    const { d, scale, width } = type(s, z, w);
    return (
      '<path transform="translate(' +
      (x - width * align) +
      ' ' +
      y +
      ') scale(' +
      scale +
      ' ' +
      -scale +
      ')" fill="' +
      c +
      '" d="' +
      d +
      '"><title>' +
      s.replaceAll('&', '&amp;') +
      '</title></path>\n'
    );
  };
  const grad = (id, colors, vertical = true) =>
    '<linearGradient id="' +
    id +
    '" ' +
    (vertical ? 'x2="0" y2="1"' : '') +
    '>' +
    colors
      .map((v, i) => '<stop offset="' + i / (colors.length - 1) + '" stop-color="' + v + '"/>')
      .join('') +
    '</linearGradient>';
  const paint =
    '<defs>' +
    grad('metal', ['#f7fff7', '#b3c6c0', '#798787', '#354444', '#172324', '#657476']) +
    grad('glass', ['#5d7774', '#112321', '#091011']) +
    grad('rim', ['#e9eeed', '#475251', '#c3cfcc']) +
    '</defs>';
  const save = (name, title, w, h, body, defs = '') =>
    fs.writeFileSync(
      dest + name + '.svg',
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
        w +
        '" height="' +
        h +
        '" viewBox="0 0 ' +
        w +
        ' ' +
        h +
        '" role="img"><title>' +
        title +
        '</title>' +
        defs +
        body +
        '</svg>\n',
    );
  const carWheel =
    dot(0, 0, 86, '#050708') +
    dot(0, 0, 76, '#161b1b') +
    dot(0, 0, 64, 'url(#rim)') +
    dot(0, 0, 60, '#070b0a') +
    dot(0, 0, 47, '#303936') +
    dot(0, 0, 43, '#151919') +
    rect(-46, -20, 17, 40, lime, 6) +
    rep(10, (i) =>
      group(
        'rotate(' + 36 * i + ')',
        solid('M-7 0L-19 -52L-2 -60L7 -59L1 -25L8 -2Z', 'url(#rim)') +
          solid('M-6 -17L-14 -50L-8 -53Z', '#101615'),
      ),
    ) +
    dot(0, 0, 18, '#0b1110') +
    bolt(0, 0, 0.65, lime);
  const car =
    solid(
      'M32 229L18 189L36 130L18 108L81 100C215 68 236 16 395 12Q514 4 622 47L754 101Q899 110 963 155L984 194L979 234L1000 246L965 259L81 259Z',
      'url(#metal)',
    ) +
    solid('M83 104C233 54 251 14 412 18Q516 15 613 54L741 104L662 111L423 106Z', 'url(#glass)') +
    solid('M98 102L251 76L346 31L301 91L405 103L151 109Z', '#0b1615') +
    solid('M394 18L422 19L430 106H397Z M538 28L562 35L676 108L642 108Z', '#101918') +
    path('M101 100Q228 60 261 44Q386 -2 547 31Q617 43 755 102L906 130', snow, 4) +
    path('M42 131L312 142L777 128Q896 122 954 152', '#e9f1ef', 3) +
    solid('M247 193Q373 236 647 180L758 153L685 221L592 239L289 242Z', '#2e3b3c') +
    path('M257 201Q391 247 727 169', '#b6c6bf', 3) +
    path('M397 107L402 225M252 110Q232 149 294 225L650 226Q702 195 682 115', '#233130', 2) +
    solid('M33 179L71 192L96 232H686L773 210L966 195L984 219L931 248H79Z', '#15201f') +
    path('M261 243L651 243L707 232', lime, 5) +
    path('M24 120L130 123L82 138L32 134', '#ff675a', 7) +
    solid('M814 139L930 143L966 162L937 167L878 159Z', '#182729') +
    path('M843 145L936 151L962 163', snow, 6) +
    path('M911 208L966 203L975 229L922 226Z', '#060909', 5, '#0a1112') +
    path('M918 235L976 238', lime, 4) +
    solid('M609 115L585 96L589 86L626 87L635 100L631 111Z', '#121d1b') +
    path('M588 89L617 89L629 95', snow, 3) +
    rect(307, 129, 33, 5, ink, 2) +
    rect(457, 128, 35, 5, ink, 2) +
    [173, 800].map((x) => dot(x, 209, 96, '#070a0a') + place(x, 209, 1, carWheel)).join('');
  const t = await plan(regional.models[4], 80, regional.regionalServices(regional.roads[1]));
  const coast = await plan(regional.models[4], 80, regional.regionalServices(regional.roads[0]));
  const fmt = (n) => n.toFixed(1);
  const sharp = require('../web/node_modules/sharp');
  const raster = async (name, base, art) => {
    const overlay = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="675" viewBox="0 0 1800 675">' +
        art +
        '</svg>',
    );
    await base
      .composite([{ input: overlay }])
      .webp({ quality: 97, smartSubsample: true })
      .toFile(dest + name + '.webp');
  };
  const mast = bolt(106, 144, 1.65, lime) + text(151, 154, 'EV JOURNEY PLANNER', 27, gray, 600);
  await raster(
    'performance',
    sharp(__dirname + '/source/performance.png').resize(1800, 675),
    mast +
      text(71, 335, 'Voltaic', 174, snow, 700) +
      text(86, 425, 'Know your range.', 56, lime, 500) +
      text(86, 496, 'Plan your journey.', 56, snow, 500),
  );
  const line = (data, xy) =>
    data.route.coordinates
      .map(
        ([x, y], i) =>
          (i ? 'L' : 'M') +
          xy(x, y)
            .map((n) => n.toFixed(1))
            .join(' '),
      )
      .join('');
  const pin = (x, y) => dot(x, y, 15, ink) + dot(x, y, 10, lime) + dot(x, y, 5, ink);
  const mapXY = (x, y) => [886 + (x - 74) * 100, (14.2 - y) * 101.875];
  const roadPath = line(coast, mapXY);
  const [startX, startY] = mapXY(...coast.route.coordinates[0]);
  const [endX, endY] = mapXY(...coast.route.coordinates.at(-1));
  const plug = coast.visits[0];
  const [sx, sy] = mapXY(plug.station.longitude, plug.station.latitude);
  const map = await sharp(__dirname + '/../web/public/south-india.webp')
    .resize(800, 815)
    .extract({ left: 0, top: 82, width: 800, height: 675 })
    .png()
    .toBuffer();
  const plate = await sharp({ create: { width: 1800, height: 675, channels: 3, background: '#000' } })
    .composite([{ input: map, left: 886, top: 0 }])
    .png()
    .toBuffer();
  const faded =
    '<defs><linearGradient id="fade"><stop stop-color="black"/><stop offset=".19" stop-color="black" stop-opacity="0"/><stop offset=".8" stop-color="black" stop-opacity="0"/><stop offset="1" stop-color="black"/></linearGradient></defs>';
  await raster(
    'intelligence',
    sharp(plate),
    faded +
      rect(886, 0, 800, 675, 'url(#fade)') +
      bolt(101, 112, 1.55, lime) +
      text(145, 122, 'TAMIL NADU   /   JOURNEY INTELLIGENCE', 27, gray, 600) +
      text(67, 289, 'Voltaic', 172, snow, 700) +
      text(84, 382, 'Chennai to Tiruchirappalli', 55, snow, 500) +
      path('M85 438H755', '#343434', 2) +
      text(85, 513, fmt(coast.distanceKm) + ' km', 51, lime, 600) +
      text(85, 557, 'Via Mundiyampakkam', 28, gray) +
      text(510, 513, fmt(coast.finalSoC) + '%', 51, lime, 600) +
      text(510, 557, 'Modelled arrival', 28, gray) +
      text(84, 628, 'Ioniq 5   /   80% start   /   One simulated full recharge', 25, gray) +
      '<g opacity=".17">' +
      path(roadPath, lime, 22) +
      '</g>' +
      path(roadPath, lime, 5) +
      pin(startX, startY) +
      pin(endX, endY) +
      dot(sx, sy, 22, lime) +
      bolt(sx, sy, 0.9, ink) +
      text(startX + 21, startY + 8, 'Chennai', 30, snow, 600) +
      path('M' + (sx + 25) + ' ' + sy + 'l22 39H' + (sx + 60), gray, 2) +
      text(sx + 70, sy + 47, 'Zeon', 26, lime, 600) +
      text(endX + 20, endY + 30, 'Tiruchirappalli', 29, snow, 600) +
      text(1157, 409, 'TAMIL NADU', 24, gray, 500) +
      [
        [76.695, 11.4102, 'Ooty'],
        [76.9558, 11.0168, 'Coimbatore'],
        [77.5946, 12.9716, 'Bengaluru'],
        [79.1325, 12.9165, 'Vellore'],
      ]
        .map(([x, y, label]) => {
          const [a, b] = mapXY(x, y);
          return dot(a, b, 5, snow) + text(a - 12, b + 8, label, 23, snow, 500, 1);
        })
        .join('') +
      text(
        1750,
        647,
        '© OpenStreetMap contributors · OSRM · Natural Earth · Mapzen / USGS',
        20,
        gray,
        500,
        1,
      ),
  );

  function graph(x, y, w, h) {
    const points = (f) =>
      t.segmentData
        .map(
          (v, i) =>
            (i ? 'L' : 'M') +
            (x + (v.dist * w) / t.distanceKm).toFixed(2) +
            ' ' +
            (y - f(v) * h).toFixed(2),
        )
        .join('');
    return (
      rep(5, (i) => path('M' + x + ' ' + (y - (h * i) / 4) + 'h' + w, '#373737', 1.5)) +
      path(
        points((v) => v.elev / 1000) + 'v' + (t.segmentData.at(-1).elev * h) / 1000 + 'H' + x + 'Z',
        teal,
        2,
        '#214a43',
      ) +
      path(
        points((v) => v.soc / 100),
        lime,
        6,
      ) +
      dot(x, y - h * 0.8, 9, lime) +
      dot(x + w, y - (h * t.finalSoC) / 100, 9, lime)
    );
  }
  // Arrow directions use road-local coordinates. Gravity stays vertical in the world frame.
  function arrow(x, y, dx, dy, c) {
    const d = Math.hypot(dx, dy);
    return group(
      'translate(' + x + ' ' + y + ') rotate(' + (Math.atan2(dy, dx) * 180) / Math.PI + ')',
      path('M0 0H' + (d - 8), c, 6) + solid('M' + d + ' 0l-18 -11v22Z', c),
    );
  }
  const engine = new PhysicsEngine(models[0]);
  function illustration(motion) {
    let soc = 80;
    return (
      rect(0, 0, 1500, 830, ink) +
      text(46, 72, 'What moves the car?', 48) +
      text(1452, 68, '28.5 kWh example   /   80 km/h   /   32 °C', 27, gray, 500, 1) +
      [0, 0.05, -0.05]
        .map((grade, i) => {
          const s = engine.segment({ grade, distance: 1000, speed: 80, temperature: 32 });
          soc -= (100 * s.net) / models[0].usableCapacityKwh;
          const accent = [lime, amber, teal][i],
            angle = (-Math.atan(grade) * 180) / Math.PI;
          const move = motion
            ? '<animateTransform attributeName="transform" type="translate" values="0 0;0 0;47 0;47 0;0 0" keyTimes="0;' +
              (0.02 + i * 0.31) +
              ';' +
              (0.29 + i * 0.31) +
              ';.95;1" dur="12s" repeatCount="indefinite"/>'
            : '';
          const pulse = motion
            ? '<animate attributeName="opacity" values=".48;.48;1;1;.48;.48" keyTimes="0;' +
              (0.01 + i * 0.31) +
              ';' +
              (0.05 + i * 0.31) +
              ';' +
              (0.26 + i * 0.31) +
              ';' +
              (0.3 + i * 0.31) +
              ';1" dur="12s" repeatCount="indefinite"/>'
            : '';
          const cx = 207;
          return place(
            32 + i * 484,
            108,
            1,
            rect(0, 0, 466, 622, panel, 24) +
              '<g>' +
              pulse +
              rect(27, 0, 412, 6, accent, 3) +
              '</g>' +
              text(24, 58, ['01   Level', '02   Climb   +5%', '03   Descent   -5%'][i], 34, accent, 600) +
              text(26, 101, i === 2 ? 'Motor braking' : 'Forward traction', 24, i === 2 ? teal : lime) +
              group(
                'rotate(' + angle + ' 233 268)',
                path('M18 268H448', '#808080', 4) +
                  '<g>' +
                  move +
                  place(cx - 129, 191.3, 0.26, car) +
                  arrow(cx, 159, i === 2 ? -124 : 124, 0, i === 2 ? teal : lime) +
                  arrow(cx - 72, 197, -96, 0, amber) +
                  arrow(cx - 85, 266, -74, 0, amber) +
                  group(
                    'rotate(' + -angle + ' ' + cx + ' 228)',
                    arrow(cx, 228, 0, 103, snow) + text(cx + 15, 325, 'mg', 22),
                  ) +
                  '</g>',
              ) +
              text(25, 372, 'Drag + rolling', 24, amber) +
              text(440, 372, 'Gravity', 24, snow, 500, 1) +
              path('M25 392H440', '#404040') +
              text(25, 432, i === 2 ? 'Recovered' : 'Drive', 25, gray) +
              text(440, 432, (i === 2 ? s.recovered : s.drive).toFixed(4) + ' kWh', 25, snow, 500, 1) +
              text(25, 473, 'Auxiliary', 25, gray) +
              text(440, 473, s.auxiliary.toFixed(4) + ' kWh', 25, snow, 500, 1) +
              text(25, 521, 'Battery draw', 25, accent) +
              text(440, 521, s.net.toFixed(4) + ' kWh', 25, accent, 600, 1) +
              rect(25, 557, 260, 22, '#363636', 6) +
              '<g>' +
              pulse +
              rect(25, 557, (260 * soc) / 100, 22, accent, 6) +
              '</g>' +
              text(440, 579, soc.toFixed(2) + '%', 31, snow, 600, 1),
          );
        })
        .join('') +
      text(
        46,
        790,
        'Start at 80%. Carry charge through three 1 km horizontal runs. Arrows show direction only. Negative draw adds charge.',
        26,
        gray,
      )
    );
  }
  for (const m of [true, false])
    save(
      m ? 'physics' : 'forces',
      'Forces and battery energy on three consecutive road segments',
      1500,
      830,
      illustration(m),
      paint,
    );
  // The x-axis always represents the actual driven distance. The two charge samples share one x.
  const chartX = 132,
    chartY = 788,
    chartW = 1225,
    chartH = 296;
  const at = (km) => chartX + (chartW * km) / t.distanceKm;
  const stop = t.visits[0];
  const xy = (x, y) => [138 + (x - 77.59) * 445, 138 + (13.09 - y) * 453];
  const tripPath = line(t, xy);
  const [x1, y1] = xy(...t.route.coordinates[0]),
    [x2, y2] = xy(...t.route.coordinates.at(-1));
  const [x3, y3] = xy(stop.station.longitude, stop.station.latitude);
  save(
    'trace',
    'Chennai to Bengaluru through Vaniyambadi. Ioniq 5 battery and sampled terrain.',
    1500,
    992,
    rect(0, 0, 1500, 992, ink) +
      text(52, 68, 'Chennai to Bengaluru', 47, snow, 600) +
      text(1448, 65, 'Ioniq 5   /   70 kWh usable   /   32 °C scenario', 26, gray, 500, 1) +
      rect(44, 96, 1412, 338, panel, 20) +
      path(tripPath, '#292929', 19) +
      path(tripPath, lime, 5) +
      pin(x1, y1) +
      pin(x2, y2) +
      dot(x3, y3, 25, lime) +
      bolt(x3, y3, 1, ink) +
      text(x1 + 22, y1 + 65, 'Chennai', 26, snow, 600, 1) +
      text(x2 + 28, y2 + 9, 'Bengaluru', 26, snow, 600) +
      text(x3 + 42, y3 + 64, 'Vaniyambadi', 27, lime, 600) +
      text(x3 + 42, y3 + 101, fmt(stop.km) + ' km', 24, gray) +
      text(1409, 410, 'Road geometry © OpenStreetMap contributors · OSRM', 18, gray, 500, 1) +
      text(52, 473, 'Battery (%)', 24, lime) +
      text(1448, 473, 'Elevation (m)', 24, teal, 500, 1) +
      graph(chartX, chartY, chartW, chartH) +
      rep(
        5,
        (i) =>
          text(109, chartY - i * 74 + 7, String(i * 25), 23, lime, 500, 1) +
          text(1380, chartY - i * 74 + 7, String(i * 250), 23, teal),
      ) +
      [0, 100, stop.km, 300, t.distanceKm]
        .map((n) => text(at(n), 835, (Number.isInteger(n) ? n : fmt(n)) + ' km', 23, gray, 500, 0.5))
        .join('') +
      text(54, 902, 'Start 80%', 30) +
      text(
        746,
        902,
        'Reach ' + fmt(stop.soc) + '%   /   Add ' + fmt(stop.added) + ' kWh   /   Leave at 100%',
        29,
        lime,
        500,
        0.5,
      ) +
      text(1446, 902, 'Arrive ' + fmt(t.finalSoC) + '%', 30, snow, 500, 1) +
      text(
        54,
        959,
        'Modelled full recharge · Station access assumed · Terrain from Mapzen / USGS',
        24,
        gray,
      ),
  );

  // System boundary and explicit inputs
  const icons = [
    'M2 2H30V23H2ZM9 30H23M16 24V29',
    'M2 28L11 4L23 21L27 15L32 28Z',
    'M15 0L3 17H15L11 32L29 10H17L22 0Z',
    'M1 30V1M2 29H31M5 19L11 10L20 22L30 4',
    'M1 5L10 1L22 6L31 1V26L21 31L10 26L1 31ZM10 1V26M22 6V31',
    'M3 6C3 -1 29 -1 29 6S3 13 3 6V26C3 33 29 33 29 26V6M3 16C3 22 29 22 29 16',
    'M1 29H21M4 28V1H18V28M8 6H14V13H8ZM18 15Q24 15 24 22T30 22V9L26 5',
  ];
  const stages = [
    ['Journey configuration', 'Vehicle, starting charge and endpoints', 0],
    ['Route planning', 'Resolve places and fetch driving legs', 4],
    ['Route preparation', '5 km samples, final interval and terrain', 1],
    ['Physics engine', 'Drag, rolling, slope, auxiliaries and recovery', 2],
    ['Battery simulation', 'Apply energy, cap recovery and stop at zero', 3],
    ['Charging decision', 'Below reserve? Test a reachable detour.', 6],
    ['Journey output', 'Map, stops, battery trace or depletion point', 0],
  ];
  const side = (i, a, b, icon) =>
    place(
      973,
      114 + 132 * i,
      1,
      rect(0, 0, 485, 104, '#101010', 14) +
        place(20, 18, 0.85, path(icons[icon], '#c9c9c9', 2.5)) +
        text(64, 40, a, 26, snow, 600) +
        text(20, 80, b, 22, gray),
    );
  const dashed = (i) =>
    '<path d="M965 ' +
    (166 + i * 132) +
    'H878" stroke="#989898" stroke-width="2" stroke-dasharray="6 7"/>' +
    solid('M868 ' + (166 + i * 132) + 'l15 -6v12Z', gray);
  save(
    'architecture',
    'Seven stages in the Voltaic planner with a single bounded reroute path',
    1500,
    1120,
    rect(0, 0, 1500, 1120, ink) +
      text(44, 66, 'How Voltaic plans a journey', 46, snow, 600) +
      text(981, 63, 'CONNECTED INPUTS', 23, gray, 600) +
      stages
        .map(([a, b, k], i) => {
          const y = 114 + i * 132;
          return (
            place(
              209,
              y,
              1,
              rect(0, 0, 651, 104, panel, 16) +
                text(20, 59, '0' + (i + 1), 34, lime, 600) +
                place(86, 34, 1.05, path(icons[k], lime, 2.6)) +
                text(142, 40, a, 29, snow, 600) +
                text(142, 79, b, 23, gray),
            ) +
            (i < 6 ? arrow(535, y + 106, 0, 24, lime) : '') +
            (i === 0 || i === 6 ? text(190, y + 58, 'BROWSER', 21, gray, 600, 1) : '')
          );
        })
        .join('') +
      side(0, 'Vehicle catalog', 'PostgreSQL via Drizzle', 5) +
      dashed(0) +
      side(1, 'Mapbox', 'Geocoding, directions and map tiles', 4) +
      dashed(1) +
      side(2, 'Open-Meteo and OpenWeather', 'Heights, cache and temperature', 1) +
      dashed(2) +
      side(5, 'Station catalog', 'PostgreSQL coordinates and power', 6) +
      dashed(5) +
      path('M207 826H53V298H172', lime, 5) +
      arrow(171, 298, 33, 0, lime) +
      group(
        'translate(99 737) rotate(-90)',
        text(0, 0, 'RETRY   /   5 stops, 10 trials max', 24, lime, 600),
      ) +
      group('translate(164 712) rotate(-90)', text(0, 0, 'SERVER   /   STAGES 02–06', 21, gray, 600)) +
      rect(973, 513, 485, 224, '#161616', 15) +
      text(997, 556, 'LOCAL SAMPLE MODE', 23, lime, 600) +
      text(997, 599, 'Saved OSRM routes, terrain and', 24) +
      text(997, 633, 'Zeon listings replace network inputs.', 24) +
      text(997, 685, 'The same engine runs offline.', 23, gray) +
      text(984, 948, 'Missing weather or heights?', 25, snow, 600) +
      text(984, 985, 'Show the 25 °C or flat assumption.', 23, gray) +
      text(
        48,
        1071,
        'No road data ends the request. Depletion ends the trace. Only reached stops add energy.',
        26,
        gray,
      ),
  );

  const badges = [
    ['next', 'Next.js', 0],
    ['ts', 'TypeScript', 3],
    ['map', 'Mapbox', 4],
    ['pg', 'PostgreSQL', 5],
    ['vitest', 'Vitest', 2],
  ];
  for (const [id, label, i] of badges) {
    const width = Math.ceil(type(label, 13.5, 600).width + 43);
    save(
      id,
      label,
      width,
      30,
      rect(0, 0, width, 30, '#161616', 7) +
        place(10, 7, 0.5, path(icons[i], lime, 3.2)) +
        text(33, 19.8, label, 13.5, snow, 600),
    );
  }
  save(
    'energy',
    'Affordable and clean energy',
    100,
    100,
    rect(0, 0, 100, 100, '#FCC30B', 13) +
      rep(12, (i) => group('rotate(' + i * 30 + ' 50 50)', path('M50 11V20', ink, 4))) +
      dot(50, 50, 24, ink) +
      bolt(50, 50, 1.08, '#FCC30B'),
  );
  save(
    'climate',
    'Climate action',
    100,
    100,
    rect(0, 0, 100, 100, '#3F7E44', 13) +
      path('M11 50Q50 3 89 50Q50 97 11 50Z', snow, 4) +
      dot(50, 50, 19, snow) +
      solid(
        'M38 39L45 34L57 36L54 42L46 46L50 50L60 52L53 65L47 61L46 53L38 49Z M62 40L66 46L63 49L58 45Z',
        '#3F7E44',
      ),
  );
}
generate().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
