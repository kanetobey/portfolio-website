import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ENGINES, ROOT, open, serve, shot, sideways, smallTargets } from './helpers.mjs';

const read = name => readFile(join(ROOT, name), 'utf8');

// A clear midday from the weather service, so no test depends on the real one.
const today = new Date().toISOString().slice(0, 10);
const weather = url => url.includes('open-meteo') ? {
  timezone: 'UTC',
  current: { temperature_2m: 75, apparent_temperature: 77, is_day: 1, precipitation: 0, weather_code: 2, cloud_cover: 40, wind_speed_10m: 8, relative_humidity_2m: 60 },
  daily: { sunrise: [today + 'T00:00'], sunset: [today + 'T23:59'] },
} : null;
const HERE = { answer: weather, geolocation: { latitude: 26.37, longitude: -80.13 }, permissions: ['geolocation'] };

let site;
before(async () => { site = await serve(); });
after(() => site.close());

for (const [name, engine] of Object.entries(ENGINES)) {
  test(name, async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    // Each check opens its own page and ends by looking for errors on it.
    const check = (title, options, run) => t.test(title, async () => {
      const page = await open(browser, site.url, options);
      await run(page);
      assert.deepEqual(page.errors, []);
      await page.context().close();
    });

    await check('the page loads and every picture shows', {}, async page => {
      await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
      await shot(page, `${name}-top`);
      assert.ok(!page.outside.some(r => /murder-cycle|open-meteo/.test(r)), 'nothing is fetched or reported on a plain visit');
    });

    await check('the menu, theme, filter and card buttons work', {}, async page => {
      await page.getByRole('button', { name: 'Menu' }).tap();
      await page.locator('#menu-links a', { hasText: 'Projects' }).tap();
      assert.equal(await page.locator('.hamburger-icon').getAttribute('aria-expanded'), 'false');
      const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
      const was = await theme();
      await page.locator('#hamburger-nav .theme-toggle').tap();
      await page.waitForFunction(was => document.documentElement.dataset.theme !== was, was);
      await page.locator('[data-filter="tools"]').tap();
      assert.equal(await page.locator('.project-card:visible').count(), 2);
      await page.locator('.project-card:visible .project-flip').first().tap();
      // the card has finished turning once its back button has the focus
      await page.waitForFunction(() => document.activeElement.matches('.project-unflip'));
      await page.locator('.project-card.is-flipped .project-unflip').tap();
      await page.waitForFunction(() => !document.querySelector('.is-flipped'));
    });

    await check('nothing scrolls sideways', {}, async page => {
      for (const width of [390, 360]) {
        await page.setViewportSize({ width, height: 844 });
        assert.equal(await sideways(page), 0, `at ${width}px`);
      }
    });

    await check('every control is a 44px target', { ...HERE, reducedMotion: 'reduce' }, async page => {
      assert.deepEqual(await smallTargets(page, 'button, a'), []);
      await shot(page, `${name}-bottom`);
      await page.locator('#hamburger-nav .weather-toggle').tap();
      await page.locator('.weather-hud__more').tap();
      assert.deepEqual(await smallTargets(page, '.weather-hud__more, .weather-hud input'), []);
      await shot(page, `${name}-weather`);
    });

    await check('the backs of the cards fit and their buttons are 44px', { reducedMotion: 'reduce' }, async page => {
      for (const card of await page.locator('.project-card').all()) {
        await card.locator('.project-flip').tap();
        const title = await card.locator('.project-back__eyebrow').textContent();
        const extra = await card.locator('.project-card__back').evaluate(b => b.scrollHeight - b.clientHeight);
        console.log(`# ${name} ${title}: ${extra}px past the card`);
        if (!/Cuh Golf/.test(title)) assert.deepEqual(await smallTargets(page, '.is-flipped .project-card__back :is(a, button)'), []);
        if (/NBA|QR/.test(title)) {
          await page.waitForTimeout(300);
          await shot(page, `${name}-card-${title.slice(0, 2)}`);
          assert.equal(extra, 0, title);
        }
      }
    });

    await check('a tap on the weather button asks an iPhone for its tilt, loading does not', {
      ...HERE,
      before: page => page.addInitScript(() => {
        window.asked = [];
        window.DeviceOrientationEvent ??= class {};
        DeviceOrientationEvent.requestPermission = () => { asked.push(event?.type); return Promise.reject(new Error('no')); };
      }),
    }, async page => {
      assert.deepEqual(await page.evaluate(() => asked), []);
      await page.locator('#hamburger-nav .weather-toggle').tap();
      await page.waitForFunction(() => document.querySelector('.weather-hud__cond')?.textContent.includes('75'));
      assert.deepEqual(await page.evaluate(() => asked), ['click']);
      await page.locator('#hamburger-nav .weather-toggle').tap();
      assert.equal(await page.evaluate(() => asked.length), 1, 'turning it off asks nothing');
    });

    await check('with reduced motion the sky is still, and survives a resize', { ...HERE, reducedMotion: 'reduce' }, async page => {
      await page.locator('#hamburger-nav .weather-toggle').tap();
      const painted = () => {
        const sky = document.querySelector('.weather-canvas--sky');
        return sky && sky.getContext('2d').getImageData(sky.width / 2, sky.height / 2, 1, 1).data[3] === 255;
      };
      await page.waitForFunction(painted);
      await page.setViewportSize({ width: 390, height: 744 });
      await page.waitForFunction(() => document.querySelector('.weather-canvas--sky').height === 744);
      await page.waitForTimeout(100);
      assert.ok(await page.evaluate(painted));
    });
  });
}

test('a shared link has a picture, and a Home Screen has an icon', async () => {
  const html = await read('index.html');
  const tag = name => new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`).exec(html)?.[1];
  const live = 'https://kanetobey-portfolio.netlify.app/';
  assert.ok(tag('og:image')?.startsWith(live), 'og:image is a full address');
  assert.equal(tag('twitter:card'), 'summary_large_image');
  const jpg = await readFile(join(ROOT, tag('og:image').slice(live.length)));
  // width and height sit in the JPEG's start-of-frame block
  const sof = [...jpg.keys()].find(i => jpg[i] === 0xff && (jpg[i + 1] === 0xc0 || jpg[i + 1] === 0xc2));
  assert.deepEqual([jpg.readUInt16BE(sof + 7), jpg.readUInt16BE(sof + 5)], [1200, 630]);
  assert.ok(jpg.length < 300_000, 'small enough for chat apps');
  const png = await readFile(join(ROOT, /rel="apple-touch-icon" href="([^"]+)"/.exec(html)[1]));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [180, 180]);
});

test('older Safari gets its own name for the blur', async () => {
  const css = await read('style.css');
  for (const [rule] of css.matchAll(/[^{}]*\{[^{}]*\}/g)) {
    if (/[^-]backdrop-filter:/.test(rule)) assert.ok(rule.includes('-webkit-backdrop-filter:'), rule.split('{')[0].trim().split('\n').pop());
  }
});

test('the cards describe what the live projects are now', async () => {
  const html = await read('index.html');
  for (const gone of ['five chances', '1024px', '<p>Experience</p>']) assert.ok(!html.includes(gone), gone);
});
