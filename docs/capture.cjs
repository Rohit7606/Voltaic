const { chromium, webkit } = require('playwright'),
  fs = require('node:fs'),
  assert = require('node:assert'),
  sharp = require('../web/node_modules/sharp');
const url = 'http://127.0.0.1:47907',
  out = __dirname + '/captures/',
  issues = [];
fs.mkdirSync(out, { recursive: true });
async function run(engine, width, main) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width, height: 960 },
      deviceScaleFactor: main ? 1.5 : 1,
      ...(main ? { recordVideo: { dir: out, size: { width: 960, height: 720 } } } : {}),
    });
    p.on('pageerror', (e) => issues.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') issues.push(m.text().slice(0, 120));
    });
    await p.route('**/*', (r) => {
      if (new URL(r.request().url()).origin === url) return r.continue();
      issues.push('external request');
      return r.abort();
    });
    await p.goto(url, { waitUntil: 'networkidle' });
    const snap = async (name) => {
      await p.mouse.move(2, 2);
      await p.waitForTimeout(main ? 750 : 150);
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        width + ' ' + name,
      );
      if (main || width === 375) {
        const file = out + name + (main ? '' : '-375') + '.png';
        await p.screenshot({ path: file, fullPage: true });
        await sharp(file)
          .resize({ width: main ? 820 : 330 })
          .jpeg({ quality: 94 })
          .toFile(file + '.jpg');
      }
    };
    const calc = async (v) => {
      await p.locator('form button').last().click();
      await p.getByText(v, { exact: false }).first().waitFor({ timeout: 6000 });
    };
    const road = async (v) => p.locator('select').last().selectOption(v);
    const charge = async (n) => {
      const slider = p.locator('input[type=range]');
      await slider.press('Home');
      for (let i = 0; i < n / 10; i++) await slider.press('PageUp');
      assert.equal(await slider.inputValue(), String(n));
    };
    await p.getByText('Saved route', { exact: false }).waitFor({ timeout: 5000 });
    await snap('setup');
    await calc('65.2%');
    await snap('bengaluru');
    if (main) {
      await p.locator('summary').click();
      await snap('options');
      await p.getByText('+ Vellore | Grand').click();
      await p.getByText('135.9 km', { exact: false }).first().waitFor({ timeout: 6000 });
      await snap('manual');
      await road('Chennai → Vellore');
      await calc('51.7%');
      await snap('vellore');
    }
    await road('Chennai → Tiruchirappalli');
    await calc('65.9%');
    await snap('trichy');
    await road('Coimbatore → Ooty');
    await calc('45.6%');
    await snap('uphill');
    await road('Ooty → Coimbatore');
    await calc('72.7%');
    await snap('downhill');
    if (main) console.log('video', await p.video().path());
    await road('Chennai → Bengaluru');
    await p.locator('select').first().selectOption({ label: 'Tata Nexon.ev Long Range' });
    await calc('Battery depleted');
    await snap('depleted');
    await charge(40);
    await calc('Battery depleted');
    await p.goto(url + '/chargers', { waitUntil: 'networkidle' });
    await snap('stations');
    await p.locator('select').first().selectOption('150');
    await p.getByText('No stations').waitFor();
    await p.goto(url + '/dashboard', { waitUntil: 'networkidle' });
    await snap('fleet');
    console.log(engine.name(), width, 'pass');
    await p.close();
  } finally {
    await b.close();
  }
}
(async () => {
  for (const w of [1280, 320, 375, 390, 768]) await run(chromium, w, w === 1280);
  await run(webkit, 390, false);
  assert.equal(issues.length, 0);
})()
  .catch((e) => {
    console.log(e);
    process.exitCode = 1;
  })
  .finally(() => console.log('issues', issues.length, issues.slice(0, 5)));
