#!/usr/bin/env node
// Smoke test for Hanmi: loads index.html in headless Chromium, exercises every preset and the
// main controls, checks a few layout rules, and fails on any console or page error.
//
//   npm test                      run the checks
//   npm test -- --screenshots     also save screenshots to tests/output/
//
// The app itself has no dependencies; Playwright is only used here.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const appUrl = pathToFileURL(join(root, 'index.html')).href;
const outDir = join(root, 'tests', 'output');
const screenshots = process.argv.includes('--screenshots');

const results = [];
const problems = [];          // console errors and page errors, collected throughout
let page;

async function check(name, fn) {
  try { await fn(); results.push({ name, ok: true }); console.log(`✓ ${name}`); }
  catch (e) { results.push({ name, ok: false }); console.log(`✗ ${name}\n    ${e.message}`); }
}
function expect(cond, msg) { if (!cond) throw new Error(msg); }
const app = fn => page.evaluate(fn);
const shot = async name => { if (screenshots) await page.screenshot({ path: join(outDir, `${name}.png`) }); };

// Prefer Playwright's own Chromium; fall back to an installed Google Chrome.
async function launch() {
  try { return await chromium.launch(); }
  catch (first) {
    try { return await chromium.launch({ channel: 'chrome' }); }
    catch { throw new Error(`No browser found. Run "npx playwright install chromium".\n${first.message}`); }
  }
}

const browser = await launch();
console.log(`Testing ${appUrl} in Chromium ${browser.version()}\n`);
try {
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  page = await context.newPage();
  page.on('pageerror', e => problems.push(`page error: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') problems.push(`console error: ${m.text()}`); });
  if (screenshots) mkdirSync(outDir, { recursive: true });

  await page.goto(appUrl);
  await page.waitForFunction(() => window.hanmi && document.querySelector('#presets button[data-p]'));
  await shot('start');

  const presets = await app(() => [...document.querySelectorAll('#presets button[data-p]')].map(b => b.dataset.p));

  await check(`all ${presets.length} presets load and export as PNG`, async () => {
    expect(presets.length > 0, 'no preset buttons found');
    for (const name of presets) {
      await page.click(`#presets button[data-p="${name}"]`);
      const steps = await app(() => hanmi.doc.steps.length);
      expect(steps > 0, `${name}: no steps`);
      await page.click('#pngAll');
      await page.waitForFunction(() => document.getElementById('modal').classList.contains('open'), null, { timeout: 5000 });
      const src = await page.getAttribute('#modalImg', 'src');
      expect(src && src.startsWith('data:image/png') && src.length > 1000, `${name}: export produced no image`);
      await page.click('#closeModal');
    }
  });

  await check('steps: add, delete, undo and redo', async () => {
    await page.click(`#presets button[data-p="${presets[0]}"]`);
    const n = await app(() => hanmi.doc.steps.length);
    await page.click('#addStep');
    expect(await app(() => hanmi.doc.steps.length) === n + 1, 'Add step did not add a step');
    await page.click('#delStep');
    expect(await app(() => hanmi.doc.steps.length) === n, 'Delete did not remove the step');
    await page.click('#undo');
    expect(await app(() => hanmi.doc.steps.length) === n + 1, 'Undo did not restore the step');
    await page.click('#redo');
    expect(await app(() => hanmi.doc.steps.length) === n, 'Redo did not delete it again');
  });

  await check('play runs through the steps', async () => {
    const pair = presets.find(p => /ikkyo/i.test(p)) || presets.at(-1);
    await page.click(`#presets button[data-p="${pair}"]`);
    await page.click('#play');
    await page.waitForTimeout(400);
  });

  await check('attack line switches between down, up and none', async () => {
    for (const [id, v] of [['atkUp', 'up'], ['atkOff', 'off'], ['atkDown', 'down']]) {
      await page.click(`#${id}`);
      expect(await app(() => hanmi.doc.attack) === v, `attack line is not ${v}`);
      expect(await page.getAttribute(`#${id}`, 'class') === 'on', `#${id} is not highlighted`);
    }
  });

  await check('practitioners: add and remove', async () => {
    const n = await app(() => hanmi.doc.people.length);
    await page.click('#addPerson');
    expect(await app(() => hanmi.doc.people.length) === n + 1, 'Add practitioner did not add one');
    await page.click(`#people button[data-rm="${n}"]`);
    expect(await app(() => hanmi.doc.people.length) === n, 'Remove did not remove the practitioner');
  });

  await check('selecting a foot shows its controls', async () => {
    await app(() => hanmi.select({ p: 0, f: 'L' }));
    expect(await page.isVisible('#sx'), 'no position sliders after selecting a foot');
    await page.click('#rotR');
    await app(() => hanmi.select(null));
  });

  await check('copy diagram and load it back', async () => {
    const before = await app(() => JSON.stringify(hanmi.serial()));
    await page.click('#copy');
    const copied = await app(() => navigator.clipboard.readText());
    expect(JSON.stringify(JSON.parse(copied)) === before, 'copied text does not match the diagram');
    await page.click(`#presets button[data-p="${presets[0]}"]`);
    await page.fill('#data', copied);
    await page.click('#load');
    expect(await app(() => JSON.stringify(hanmi.serial())) === before, 'loaded diagram does not match');
  });

  await check('share link opens the same diagram in a fresh tab', async () => {
    await page.click('#copyLink');      // compresses first, so wait for the clipboard to change
    let link = '';
    for (let i = 0; i < 50 && !/#[zj]=/.test(link); i++) { await page.waitForTimeout(50); link = await app(() => navigator.clipboard.readText()); }
    expect(/#[zj]=/.test(link), `not a share link: ${link.slice(0, 60)}`);
    const want = await app(() => JSON.stringify(hanmi.serial()));
    const other = await (await browser.newContext()).newPage();
    other.on('pageerror', e => problems.push(`page error (link tab): ${e.message}`));
    await other.goto(link);
    await other.waitForFunction(() => window.hanmi && location.hash === '');
    expect(await other.evaluate(() => JSON.stringify(hanmi.serial())) === want, 'link opened a different diagram');
    await other.context().close();
  });

  await check('layout: practitioner rows stay on one line', async () => {
    await page.click('#addPerson');
    const lines = await app(() => [...document.querySelectorAll('.person')].map(row =>
      new Set([...row.children].map(c => { const r = c.getBoundingClientRect(); return Math.round(r.top + r.height / 2); })).size));
    expect(lines.every(n => n === 1), `a practitioner row wraps (${lines.join(', ')})`);
    await page.click('#undo');
  });

  await check('layout: nothing in the side panel overflows sideways', async () => {
    await app(() => hanmi.select({ p: 0, f: 'L' }));
    const over = await app(() => {
      const aside = document.querySelector('aside'), right = aside.getBoundingClientRect().right;
      // A value's text must sit inside its box (right-aligned text spills out to the left, which scrollWidth misses)
      const textSpills = el => { const range = document.createRange(); range.selectNodeContents(el); const t = range.getBoundingClientRect(), b = el.getBoundingClientRect(); return t.width && (t.left < b.left - 0.5 || t.right > b.right + 0.5); };
      const bad = [...aside.querySelectorAll('button, input, select, output, textarea, p')]
        .filter(el => el.offsetParent && (el.getBoundingClientRect().right > right + 0.5 || (el.tagName === 'OUTPUT' && textSpills(el))))
        .map(el => el.id || el.textContent.trim().slice(0, 20) || el.tagName);
      return { bad, scroll: aside.scrollWidth > aside.clientWidth };
    });
    expect(!over.scroll && !over.bad.length, `overflowing: ${over.bad.join(', ') || 'side panel scrolls sideways'}`);
    await shot('foot-selected');
    await app(() => hanmi.select(null));
  });

  await check('narrow screen: no horizontal page scroll', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    const wide = await app(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(!wide, 'page scrolls sideways at 390px wide');
    await shot('phone');
    await page.setViewportSize({ width: 1400, height: 900 });
  });

  await check('no console or page errors', async () => {
    expect(!problems.length, problems.join('\n    '));
  });
} finally {
  await browser.close();
}

const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed${screenshots ? `; screenshots in ${outDir}` : ''}`);
process.exit(failed ? 1 : 0);
