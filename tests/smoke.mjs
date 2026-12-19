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

  await check('grade filter shows only that grade, and All brings everything back', async () => {
    const grades = await app(() => [...document.querySelectorAll('#grade option')].map(o => o.value).filter(Boolean));
    expect(grades.length > 0, 'no grades in the Grade list');
    for (const g of grades) {
      await page.selectOption('#grade', g);
      const shown = await app(() => document.querySelectorAll('#presets button[data-p]').length);
      expect(shown > 0 && shown < presets.length, `${g}: shows ${shown} of ${presets.length} presets`);
    }
    await page.selectOption('#grade', '');
    expect(await app(() => document.querySelectorAll('#presets button[data-p]').length) === presets.length, 'All examples did not restore every preset');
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

  await check('reset stance starts again, and undo brings the diagram back', async () => {
    const pair = presets.find(p => /ikkyo/i.test(p)) || presets.at(-1);
    await page.click(`#presets button[data-p="${pair}"]`);
    const before = await app(() => JSON.stringify(hanmi.serial()));
    await page.click('#reset');
    expect(await app(() => hanmi.doc.people.length === 1 && hanmi.doc.steps.length === 1), 'reset did not leave one practitioner and one step');
    await page.click('#undo');
    expect(await app(() => JSON.stringify(hanmi.serial())) === before, 'undo did not bring the diagram back');
  });

  await check('play runs through the steps', async () => {
    const pair = presets.find(p => /ikkyo/i.test(p)) || presets.at(-1);
    await page.click(`#presets button[data-p="${pair}"]`);
    await page.click('#play');
    await page.waitForTimeout(400);
  });

  await check('canvas play button: shown for multi-step diagrams, plays and stops', async () => {
    await page.click('#reset');
    expect(await page.isHidden('#canvasPlay'), 'play button shows for a one-step diagram');
    const pair = presets.find(p => /ikkyo/i.test(p)) || presets.at(-1);
    await page.click(`#presets button[data-p="${pair}"]`);
    expect(await page.isVisible('#canvasPlay'), 'no play button on the canvas for a multi-step diagram');
    await page.click('#canvasPlay');
    expect(await page.getAttribute('#canvasPlay', 'aria-label') === 'Stop playing', 'button did not switch to stop');
    expect(await app(() => hanmi.doc.steps.length) > 1 && (await page.textContent('#play')).includes('Stop'), 'side panel button not in sync');
    expect(!(await page.textContent('#selBox')).includes('foot,'), 'pressing the button selected a foot');
    await page.click('#canvasPlay');
    expect(await page.getAttribute('#canvasPlay', 'aria-label') === 'Play the steps', 'second press did not stop playback');
    await page.click('#canvasPlay');                                  // start again, then load another example mid-play
    await page.click(`#presets button[data-p="${presets[0]}"]`);
    await page.waitForTimeout(150);
    expect(await page.getAttribute('#canvasPlay', 'aria-label') === 'Play the steps', 'loading an example did not stop playback');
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
      const cut = [...aside.querySelectorAll('button')].filter(el => el.offsetParent && el.scrollWidth > el.clientWidth + 1).map(el => el.id || el.textContent.trim());
      return { bad, cut, scroll: aside.scrollWidth > aside.clientWidth };
    });
    expect(!over.scroll && !over.bad.length, `overflowing: ${over.bad.join(', ') || 'side panel scrolls sideways'}`);
    expect(!over.cut.length, `button labels cut off: ${over.cut.join(', ')}`);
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

  // ---- Touch: an emulated iPad-sized tablet, driven with real multi-finger touch events ----
  const tabletCtx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
  const tablet = await tabletCtx.newPage();
  tablet.on('pageerror', e => problems.push(`page error (tablet): ${e.message}`));
  tablet.on('console', m => { if (m.type() === 'error') problems.push(`console error (tablet): ${m.text()}`); });
  await tablet.goto(appUrl);
  await tablet.waitForFunction(() => window.hanmi && document.querySelector('#presets button[data-p]'));
  const cdp = await tabletCtx.newCDPSession(tablet);
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  const fingers = async (from, to, steps = 8) => {            // move one or more fingers from `from` to `to`
    await touch('touchStart', from);
    for (let i = 1; i <= steps; i++) await touch('touchMove', from.map(([x, y], j) => [x + (to[j][0] - x) * i / steps, y + (to[j][1] - y) * i / steps]));
    await touch('touchEnd', []);
    await tablet.waitForTimeout(50);
  };
  // Screen position of a practitioner's foot, from the view transform (screen px per cm)
  const footAt = (p, f) => tablet.evaluate(([p, f]) => {
    const r = document.getElementById('cv').getBoundingClientRect(), v = hanmi.view, ft = hanmi.doc.steps[hanmi.doc.steps.length - 1].feet[p][f];
    return [r.left + r.width / 2 + (ft.x - v.cx) * v.scale, r.top + r.height / 2 - (ft.y - v.cy) * v.scale];
  }, [p, f]);
  const tState = () => tablet.evaluate(() => ({ doc: JSON.stringify(hanmi.serial()), scale: hanmi.view.scale, undo: document.getElementById('undo').disabled }));
  const tabletPreset = presets.find(p => /tai no henko/i.test(p)) || presets.at(-1);

  await check('touch: the app switches to touch wording', async () => {
    expect(await tablet.evaluate(() => matchMedia('(pointer: coarse)').matches), 'emulated tablet is not a coarse pointer');
    expect(/pinch to zoom/i.test(await tablet.textContent('#hint')), 'canvas help text does not mention pinch');
  });

  await check('touch: tapping a foot selects it', async () => {
    await tablet.click(`#presets button[data-p="${tabletPreset}"]`);
    const [x, y] = await footAt(1, 'L');
    await fingers([[x, y]], [[x, y]], 1);
    expect(/left foot/i.test(await tablet.textContent('#selBox')), 'no foot selected after a tap');
  });

  await check('touch: one finger drags a foot', async () => {
    const [x, y] = await footAt(1, 'L');
    const before = await tablet.evaluate(() => { const f = hanmi.doc.steps.at(-1).feet[1].L; return [f.x, f.y]; });
    await fingers([[x, y]], [[x + 60, y]]);
    const after = await tablet.evaluate(() => { const f = hanmi.doc.steps.at(-1).feet[1].L; return [f.x, f.y]; });
    expect(after[0] > before[0] + 10 && Math.abs(after[1] - before[1]) <= 5, `foot did not follow the finger (${before} → ${after})`);   // ±5 cm: snapping
  });

  await check('touch: pinching zooms without moving anything', async () => {
    const r = await tablet.evaluate(() => { const b = document.getElementById('cv').getBoundingClientRect(); return { x: b.left + 60, y: b.top + 120 }; });
    const s0 = await tState();
    await fingers([[r.x, r.y], [r.x + 40, r.y + 40]], [[r.x - 20, r.y - 20], [r.x + 120, r.y + 120]]);
    const s1 = await tState();
    expect(s1.scale > s0.scale * 1.5, `zoom went from ${s0.scale.toFixed(2)} to ${s1.scale.toFixed(2)}`);
    expect(s1.doc === s0.doc, 'pinching changed the diagram');
  });

  await check('touch: a pinch that starts on a foot puts the foot back', async () => {
    await tablet.click('#fit');
    const [x, y] = await footAt(0, 'L');
    const s0 = await tState();
    await fingers([[x, y], [x + 80, y + 80]], [[x - 40, y - 40], [x + 160, y + 160]]);
    const s1 = await tState();
    expect(s1.doc === s0.doc, 'the foot under the first finger moved');
    expect(s1.undo === s0.undo, 'the pinch left an undo entry behind');
  });

  await check('touch: controls are at least 44 px tall and nothing scrolls sideways', async () => {
    const bar = await tablet.evaluate(() => { const b = document.querySelector('.bar'); return [...b.children].every(c => c.getBoundingClientRect().right <= b.getBoundingClientRect().right - 15.5); });
    expect(bar, 'top bar buttons run past the panel edge');
    const cut = await tablet.evaluate(() => [...document.querySelectorAll('aside button')].filter(el => el.offsetParent && el.scrollWidth > el.clientWidth + 1).map(el => el.id || el.textContent.trim()));
    expect(!cut.length, `button labels cut off: ${cut.join(', ')}`);
    const small = await tablet.evaluate(() => [...document.querySelectorAll('aside button, aside select, aside input:not([type=checkbox]):not([type=range]), .gh')]
      .filter(el => el.offsetParent && el.getBoundingClientRect().height < 43.5).map(el => el.id || el.textContent.trim().slice(0, 16) || el.tagName));
    expect(!small.length, `too small for a finger: ${small.join(', ')}`);
    const font = await tablet.evaluate(() => Math.min(...[...document.querySelectorAll('#note, .person input, .person select, textarea')].map(el => parseFloat(getComputedStyle(el).fontSize))));
    expect(font >= 16, `input text is ${font}px, iOS zooms the page below 16px`);
    for (const [w, h] of [[1024, 768], [768, 1024]]) {
      await tablet.setViewportSize({ width: w, height: h }); await tablet.waitForTimeout(150);
      expect(!(await tablet.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), `page scrolls sideways at ${w}×${h}`);
      if (screenshots) await tablet.screenshot({ path: join(outDir, `tablet-${w}x${h}.png`) });
    }
  });
  await tabletCtx.close();

  await check('no console or page errors', async () => {
    expect(!problems.length, problems.join('\n    '));
  });
} finally {
  await browser.close();
}

const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed${screenshots ? `; screenshots in ${outDir}` : ''}`);
process.exit(failed ? 1 : 0);
