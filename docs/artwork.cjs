// Run from the repository root. See docs/guide.md for optional artwork dependencies.
const fs = require('node:fs'),
  ts = require('../web/node_modules/typescript');
const dest = __dirname + '/assets/';
fs.mkdirSync(dest, { recursive: true });
// Load precisely the same model as the planner. No external services.
require.extensions['.ts'] = (m, f) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(f, 'utf8'), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    }).outputText,
    f,
  );
const { plan } = require('../web/src/lib/journey.ts');
const { PhysicsEngine } = require('../web/src/lib/physics/engine.ts');
const { models, sampleServices, sampleCoords } = require('../web/src/lib/sample.ts');
const ink = '#0c1111',
  panel = '#171e1e',
  lime = '#d2ff00',
  snow = '#f7fcfa',
  teal = '#70e8ce',
  gray = '#b0bfbe',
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
    grad('haze', ['#20302c', '#0b1111']) +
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
  const t = await plan(models[0], 80, sampleServices('Highland pass'));
  const fmt = (n) => n.toFixed(1);
  const route = (w, h) =>
    sampleCoords
      .map(
        ([x, y], i) =>
          (i ? 'L' : 'M') +
          (((x - 77) * w) / 0.893312126).toFixed(2) +
          ' ' +
          (h - ((y - 12) * h) / 0.4773541).toFixed(2),
      )
      .join('');
  const contours = rep(32, (i) =>
    path(
      'M' +
        (700 - i * 15) +
        ' 720Q' +
        (1260 - i * 17) +
        ' ' +
        (680 - i * 9) +
        ' ' +
        (1260 - i * 12) +
        ' ' +
        (306 - i * 12) +
        'T1920 ' +
        (-44 - i * 9),
      '#273732',
      1.5,
    ),
  );
  const brand = bolt(123, 134, 2, lime) + text(179, 145, 'EV JOURNEY PLANNER', 32, gray, 600);
  save(
    'automotive',
    'Voltaic. EV journey planner',
    1800,
    675,
    rect(0, 0, 1800, 675, 'url(#haze)') +
      contours +
      brand +
      text(84, 321, 'Voltaic', 184, snow, 700) +
      text(100, 411, 'Energy use and charging stops', 39, lime, 500) +
      path('M104 538H423', gray, 2) +
      rep(17, (i) => rect(105 + i * 19, 523, 2, 15, gray)) +
      text(104, 584, 'PHYSICS-BASED ESTIMATES', 24, gray, 600) +
      place(
        998,
        64,
        1,
        path(route(628, 171), lime, 5) +
          dot(0, 171, 10, lime) +
          dot(628, 0, 32, lime) +
          bolt(628, 0, 1.2, ink),
      ) +
      path('M615 572H1800', '#344540', 2) +
      '<ellipse cx="1216" cy="577" rx="549" ry="23" fill="#050908"/>' +
      place(691, 264, 1.05, car),
    paint,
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
      rep(5, (i) => path('M' + x + ' ' + (y - (h * i) / 4) + 'h' + w, '#3c4d48', 1.5)) +
      path(
        points((v) => v.elev / 1200) + 'v' + (t.segmentData.at(-1).elev * h) / 1200 + 'H' + x + 'Z',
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
  const stop = t.visits[0];
  save(
    'journey-banner',
    'Voltaic. A journey across Highland pass',
    1800,
    675,
    rect(0, 0, 1800, 675, '#e6eeeb') +
      rect(618, 0, 1182, 675, ink) +
      bolt(104, 110, 1.7, ink) +
      text(151, 121, 'EV JOURNEY PLANNER', 29, ink, 600) +
      text(69, 292, 'Voltaic', 148, ink, 700) +
      text(81, 384, 'How much charge', 50, ink, 500) +
      text(81, 443, 'will you arrive with?', 50, ink, 500) +
      place(75, 506, 0.4, car) +
      text(701, 104, 'Highland pass', 50) +
      text(701, 151, '120 km   /   Compact EV   /   Synthetic route', 31, gray) +
      graph(702, 521, 1000, 288) +
      text(702, 212, '80% start', 26, lime) +
      text(1466, 204, '95 km', 26, lime, 500, 1) +
      bolt(1494, 195, 1, lime) +
      text(1703, 219, fmt(t.finalSoC) + '% arrival', 26, lime, 500, 1) +
      text(702, 592, 'Elevation', 30, teal) +
      text(878, 592, 'Battery', 30, lime) +
      text(1702, 592, fmt(stop.added) + ' kWh added at Lake Crossing', 28, snow, 500, 1),
    paint,
  );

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
      text(1452, 68, 'Compact EV   /   80 km/h   /   32 °C', 27, gray, 500, 1) +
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
                path('M18 268H448', '#6c7c76', 4) +
                  '<g>' +
                  move +
                  place(cx - 129, 190, 0.26, car) +
                  arrow(cx, 159, i === 2 ? -124 : 124, 0, i === 2 ? teal : lime) +
                  arrow(cx - 34, 211, -123, 0, amber) +
                  arrow(cx - 85, 259, -74, 0, amber) +
                  group(
                    'rotate(' + -angle + ' ' + cx + ' 228)',
                    arrow(cx, 228, 0, 103, snow) + text(cx + 15, 325, 'mg', 22),
                  ) +
                  '</g>',
              ) +
              text(25, 372, 'Drag + rolling', 24, amber) +
              text(440, 372, 'Gravity', 24, snow, 500, 1) +
              path('M25 392H440', '#40504a') +
              text(25, 432, i === 2 ? 'Recovered' : 'Drive', 25, gray) +
              text(440, 432, (i === 2 ? s.recovered : s.drive).toFixed(4) + ' kWh', 25, snow, 500, 1) +
              text(25, 473, 'Auxiliary', 25, gray) +
              text(440, 473, s.auxiliary.toFixed(4) + ' kWh', 25, snow, 500, 1) +
              text(25, 521, 'Battery draw', 25, accent) +
              text(440, 521, s.net.toFixed(4) + ' kWh', 25, accent, 600, 1) +
              rect(25, 557, 260, 22, '#394644', 6) +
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
        'Start at 80%. Each stage covers 1 km horizontally. Arrows show direction only. Negative draw adds charge.',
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
  const chartX = 144,
    chartW = 1188,
    chartY = 782,
    chartH = 304;
  const at = (km) => chartX + (chartW * km) / 120;
  save(
    'trace',
    'Synthetic Highland pass, terrain and battery from the planner',
    1500,
    930,
    rect(0, 0, 1500, 930, ink) +
      text(61, 80, 'Highland pass', 52) +
      text(1438, 76, '120 km   /   28.5 kWh usable   /   32 °C', 29, gray, 500, 1) +
      rect(54, 125, 1392, 273, panel, 26) +
      place(156, 169, 1, path(route(1140, 180), lime, 6)) +
      text(113, 315, 'Vale', 27) +
      dot(156, 349, 11, lime) +
      dot(1296, 169, 11, lime) +
      text(1344, 217, 'Summit Park', 26, snow, 500, 1) +
      [6, 11, 19]
        .map((i, k) => {
          const [x, y] = sampleCoords[i],
            px = 156 + ((x - 77) * 1140) / 0.893312126,
            py = 349 - ((y - 12) * 180) / 0.4773541;
          return (
            dot(px, py, 23, k === 2 ? lime : '#596965') +
            bolt(px, py, 1, ink) +
            text(
              px,
              py + (k === 2 ? 61 : -43),
              ['30 km', '55 km', 'Lake Crossing   /   95 km'][k],
              25,
              k === 2 ? lime : gray,
              500,
              0.5,
            )
          );
        })
        .join('') +
      text(64, 447, 'Battery (%)', 24, lime) +
      text(1432, 447, 'Elevation (m)', 24, teal, 500, 1) +
      graph(chartX, chartY, chartW, chartH) +
      rep(
        5,
        (i) =>
          text(117, chartY - i * 76 + 8, String(i * 25), 23, lime, 500, 1) +
          text(1358, chartY - i * 76 + 8, String(i * 300), 23, teal),
      ) +
      [0, 30, 60, 95, 120].map((n) => text(at(n), 827, n + ' km', 24, gray, 500, 0.5)).join('') +
      text(64, 893, 'Start 80%', 30) +
      text(
        740,
        893,
        'Charge at ' + fmt(stop.soc) + '%   /   +' + fmt(stop.added) + ' kWh   /   Leave at 100%',
        29,
        lime,
        500,
        0.5,
      ) +
      text(1436, 893, 'Arrive ' + fmt(t.finalSoC) + '%', 30, snow, 500, 1),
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
  function node(x, y, w, a, b, k, c = lime) {
    return place(
      x,
      y,
      1,
      rect(0, 0, w, 121, panel, 18) +
        place(24, 23, 1, path(icons[k], c, 2.8)) +
        text(76, 47, a, 30, c, 600) +
        text(24, 93, b, 24, gray),
    );
  }
  save(
    'architecture',
    'Planner inputs, integration boundaries and journey results',
    1500,
    890,
    rect(0, 0, 1500, 890, ink) +
      text(58, 72, 'From a route request to a battery trace', 48) +
      text(60, 154, 'BROWSER', 24, gray) +
      text(548, 154, 'NEXT.JS SERVER', 24, gray) +
      text(1037, 154, 'PROVIDER INPUTS', 24, teal) +
      node(56, 190, 399, 'Journey form', 'Vehicle, charge and locations', 0) +
      node(546, 190, 400, 'Route action', 'Validate and resolve stops', 4) +
      node(1036, 190, 410, 'Mapbox', 'Place search and driving legs', 4, teal) +
      node(1036, 385, 410, 'Terrain and weather', 'Open-Meteo and OpenWeather', 1, teal) +
      node(546, 385, 400, 'Physics engine', 'Sample grade and net energy', 2) +
      node(546, 580, 400, 'Battery simulation', 'Check reserve and retry stops', 6) +
      node(1036, 580, 410, 'PostgreSQL', 'Vehicles, stations and heights', 5, amber) +
      node(56, 580, 399, 'Journey display', 'Map or schematic and charts', 3) +
      arrow(460, 250, 77, 0, gray) +
      arrow(1030, 250, -76, 0, teal) +
      arrow(1030, 445, -76, 0, teal) +
      arrow(1030, 640, -76, 0, amber) +
      arrow(539, 640, -76, 0, lime) +
      arrow(746, 317, 0, 59, lime) +
      arrow(746, 512, 0, 59, lime) +
      path('M615 580V548H496V348H612', lime, 4) +
      arrow(612, 348, 0, -32, lime) +
      text(448, 442, 'Retry', 24, lime, 500, 1) +
      text(58, 771, 'Configured mode', 26, teal) +
      text(
        296,
        771,
        'Mapbox also supplies the browser map. Drizzle reads the catalog and optional elevation cache.',
        25,
        gray,
      ) +
      text(58, 826, 'Sample mode', 26, lime) +
      text(
        296,
        826,
        'Local roads, weather, vehicles and stations enter the same simulation without provider calls.',
        25,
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
      rect(0, 0, width, 30, '#17201f', 7) +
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
