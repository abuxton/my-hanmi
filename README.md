# my-hanmi

**Possability** is a small browser tool for drawing aikido footwork diagrams:
top-down, pixel-art footprints for each practitioner, laid out step by step,
with motion arrows, an optional line of attack, and captions. The diagrams are
reference art for an aikido card project.

![Tenkan footwork in Possability](docs/images/footwork-tenkan.png)

## Features

- Pixel-art footprints you drag, turn (Q / E, or the handle in front of a
  selected foot) and snap to 5 cm and 15°.
- Several practitioners with their own colour and label (for example nage and uke).
- Numbered steps with captions. The previous step shows as a faded ghost, and
  each foot that moves gets a dotted path arrow automatically.
- Hand-drawn arrows (dotted blue or dashed grey), bendable or deletable.
- Attack line pointing up or down the centre, or none.
- 13 presets: Tenkan, Irimi, Irimi tenkan, Tsugi ashi, Okuri ashi, Ayumi ashi,
  Hanmi change, Kaiten, Tenshin, Tai no henko pair, Shomen irimi nage pair,
  Ai hanmi pair, Gyaku hanmi pair.
- Play through the steps, undo and redo.
- Export the current step, or every step side by side, as a PNG. Copy the
  image, or copy the diagram as text and paste it back in later.
- Work is kept in the browser's local storage between visits.

![Shomen irimi nage, exported as one PNG](docs/images/shomen-irimi-nage-steps.png)

## Running it

It is a single HTML file with no build step and no dependencies to install.

- Open `index.html` in a desktop browser, or
- serve the folder, for example `python3 -m http.server 8000`, then open
  <http://localhost:8000>.

The only network request is for two Google Fonts (Silkscreen and Schibsted
Grotesk). Without a connection it falls back to system fonts.

Desktop browsers come first; iPad support is planned.

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | The footwork diagram app |
| `archive/mannequin-3d.html` | An earlier experiment: a posable 3D pixel-art mannequin built on three.js (loaded from a CDN). Kept for reference, not maintained |
| `docs/images/` | Screenshots and example exports used in this README |
| `references/` | Local reference images. Git ignores this folder because some of them belong to other people |

![The archived 3D mannequin experiment](docs/images/mannequin-3d.png)

## Licence

No licence has been chosen yet, so all rights are reserved for now.
