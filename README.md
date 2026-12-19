# my-hanmi

**Hanmi** is a small browser tool for drawing aikido footwork diagrams:
top-down, pixel-art footprints for each practitioner, laid out step by step,
with motion arrows, an optional line of attack, and captions. The diagrams are
reference art for an aikido card project.

**Try it:** <https://blog.abcdevelopment.co.uk/my-hanmi/>

![Tenkan footwork in Hanmi](docs/images/footwork-tenkan.png)

## Features

- Pixel-art footprints you drag, turn (Q / E, or the handle in front of a
  selected foot) and snap to 5 cm and 15°.
- Several practitioners with their own colour and label (for example nage and uke).
- Numbered steps with captions. The previous step shows as a faded ghost, and
  each foot that moves gets a dotted path arrow automatically.
- Hand-drawn arrows (dotted blue or dashed grey), bendable or deletable.
- Attack line pointing up or down the centre, or none.
- 30 presets, grouped by attack. Solo footwork: Tenkan, Irimi, Irimi tenkan,
  Tsugi ashi, Okuri ashi, Ayumi ashi, Hanmi change, Kaiten, Tenshin. Stances:
  Ai hanmi, Gyaku hanmi. Gyaku hanmi katate dori: Tai no henko, Shiho nage
  omote and ura, Kotegaeshi. Shomen uchi: Shomen irimi nage, Ikkyo and Nikyo
  omote and ura, Kote gaeshi. Morote dori: Kokyu ho. Kata dori: Ikkyo omote and
  ura. Yokomen uchi: Shiho nage omote. Ryote dori: Shiho nage omote and ura,
  Tenchi nage. Tsuki (chudan): Kote gaeshi, Irimi nage.
- A Grade filter for the presets, following the 5th to 3rd kyu standing
  techniques of the Takemusu Aikido (Iwama) grading syllabus. Each grade shows
  only the techniques it adds.
  Presets are plain data, so adding one needs no code changes (see
  [CONTRIBUTING.md](CONTRIBUTING.md#adding-or-fixing-a-preset)).
- Play through the steps, undo and redo, or reset to a neutral stance.
- Export the current step, or every step side by side, as a PNG. Copy the
  image, or copy the diagram as text and paste it back in later.
- Copy a link that opens the diagram in any browser. The diagram travels in
  the link itself, so nothing is uploaded anywhere.
- Work is kept in the browser's local storage between visits.

![Shomen irimi nage, exported as one PNG](docs/images/shomen-irimi-nage-steps.png)

## Running it

It is a single HTML file with no build step and no dependencies to install.

- Open `index.html` in a desktop browser, or
- serve the folder, for example `python3 -m http.server 8000`, then open
  <http://localhost:8000>.

The only network request is for two Google Fonts (Silkscreen and Schibsted
Grotesk). Without a connection it falls back to system fonts.

It works with a mouse or a touch screen: pinch to zoom, drag with one finger.
Touch support has been tested in emulation; a check on a real iPad is
[still to do](https://github.com/abuxton/my-hanmi/issues/2).

To check changes, run the smoke test with `npm install && npm test`. See
[CONTRIBUTING.md](CONTRIBUTING.md#checking-your-change).

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | The footwork diagram app |
| `docs/images/` | Screenshots and example exports used in this README |
| `references/` | Local reference images. Git ignores this folder because some of them belong to other people |

## Contributing

Bug reports, preset ideas and pull requests are welcome. See
[CONTRIBUTING.md](CONTRIBUTING.md) for how to run, check and submit changes,
and [CHANGELOG.md](CHANGELOG.md) for what has changed.

## Licence

[MIT](LICENSE) © 2026 Adam Buxton
