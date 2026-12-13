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

There are no automated tests yet. Before opening a pull request:

- Load a few presets and play through their steps.
- Drag, turn and snap feet, add and remove steps, and try undo and redo.
- Export a single step and all steps as PNG and check the output.
- Use "Copy diagram", reload, and bring it back with "Load pasted diagram".
- Check both light and dark mode.
- Watch the browser console for errors.

Your saved work lives in the browser's local storage. If the app behaves
oddly after a change to the saved format, clear the site data and retry, and
mention the format change in your pull request.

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
