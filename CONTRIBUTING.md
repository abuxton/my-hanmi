# Contributing

Thanks for your interest in my-hanmi. Bug reports, preset ideas and pull
requests are all welcome.

## Before you start

For anything bigger than a small fix, please open an issue first so we can
agree on the approach before you put time into it.

## Working on the app

The whole app is `index.html`: plain HTML, CSS and JavaScript on a canvas,
with no build step and no dependencies.

1. Fork and clone the repository.
2. Open `index.html` in a desktop browser, or serve the folder:

   ```sh
   python3 -m http.server 8000
   ```

   then open <http://localhost:8000>.
3. Edit `index.html` and reload the page.

Please keep it that way: no frameworks, bundlers or packages unless an issue
has agreed otherwise.

### Checking your change

Run the smoke test. It needs Node.js 18 or later and installs Playwright as a
development-only dependency (the app itself still needs nothing):

```sh
npm install
npx playwright install chromium   # once; skip it if Google Chrome is installed
npm test
```

It loads `index.html` in headless Chromium, loads and exports every preset,
clicks through the main controls (steps, undo and redo, attack line,
practitioners, copy and load, share links), checks that nothing in the side
panel overflows or wraps, checks a phone-width layout, and fails on any console
or page error. Add `-- --screenshots` to save screenshots to `tests/output/`.

If you add a control or preset, extend `tests/smoke.mjs` to cover it.

The smoke test can't judge whether a diagram looks right, so also check by eye:

- Load a few presets and play through their steps.
- Drag, turn and snap feet, add and remove steps, and try undo and redo.
- Export a single step and all steps as PNG and check the output.
- Use "Copy diagram", reload, and bring it back with "Load pasted diagram".
- Use "Copy link to this diagram" and open the link in a private window.
- Check both light and dark mode.
- Watch the browser console for errors.

Your saved work lives in the browser's local storage. If the app behaves
oddly after a change to the saved format, clear the site data and retry, and
mention the format change in your pull request.

## Adding or fixing a preset

Presets are plain data in the `PRESET_DATA` list in `index.html`. You can add
or correct one without touching the rest of the app.

Each preset has:

| Field | Meaning |
| --- | --- |
| `name` | Button label, unique |
| `label` | Optional shorter button text, when the group heading already names the attack |
| `grade` | Optional kyu grade that adds the technique to the syllabus, for example `'4th kyu'`; fills the Grade filter |
| `kind` | `'footwork'` (nage alone) or `'pair'` (nage and uke) |
| `attack` | Optional. Pairs with the same attack are grouped together; pairs without one go under Stances |
| `technique`, `variant` | Optional, shown in the button tooltip (for example `'Ikkyo'`, `'ura'`) |
| `steps` | List of steps, each with an optional `note` (the caption) and `feet` |

`feet` has one entry per practitioner (nage first, then uke), in one of three
forms:

- `{ hanmi: 'L', at: [x, y], facing: 180 }`: a left or right hanmi stance with
  the front foot at `at`. `facing` defaults to `0`.
- `{ L: [x, y, a], R: [x, y, a] }`: each foot's position and heading.
- `'same'`: unchanged from the previous step.

Positions are in centimetres. `x = 0` is the centre line and `y` runs up the
page. Headings are in degrees, turning clockwise from "up the page", so nage
usually faces `0` and uke faces `180`.

A worked example, a two-step pair where nage steps off the line while uke
stays put:

```js
{ name: 'Tai sabaki example', kind: 'pair', attack: 'Shomen uchi', technique: 'Tai sabaki', steps: [
  { note: 'Facing in ai hanmi', feet: [{ hanmi: 'R', at: [0, -45] }, { hanmi: 'R', at: [0, 45], facing: 180 }] },
  { note: 'Nage steps off the line', feet: [{ L: [-30, -10, -30], R: [-10, -50, 10] }, 'same'] }] },
```

The pinning techniques (ikkyo to gokyo) share their footwork within one
attack, so they are not written out one by one. `pinSeries()` in `index.html`
takes an attack's opening steps plus its omote and ura sequences and writes a
preset for each technique and side. To fix one attack's pins, edit that
attack's `pinSeries({ ... })` entry.

The easiest way to get the numbers is to arrange the feet in the app, press
**Copy diagram**, and read each foot's `x`, `y` and `a` from the copied text.
Load your preset, export all steps as a PNG, and attach it to the pull request.

## Style

- Follow `.editorconfig`: UTF-8, LF line endings, two-space indent.
- Match the style of the surrounding code.
- Keep the pixel-art look: snap positions to whole pixels and keep
  `image-rendering: pixelated` on the canvas.

## Commits and pull requests

- Write commit messages in the
  [Conventional Commits](https://www.conventionalcommits.org/) format, for
  example `feat: add kotegaeshi preset` or `fix: arrow ghosting on step 1`.
- Keep each pull request to one change, and fill in the template.
- Add an entry under `[Unreleased]` in `CHANGELOG.md` for anything users
  will notice.
- Include a screenshot or exported PNG when the change is visual.

## Images and copyright

Only commit images you made or have the right to share. The `references/`
folder is git-ignored for this reason: keep third-party reference photos
there, never in `docs/`.

## Licence

By contributing you agree that your contributions are licensed under the
[MIT licence](LICENSE).
