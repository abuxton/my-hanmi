# Changelog

Notable changes to this project are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- 2nd kyu presets and the rest of the pins: shomen uchi sankyo and yonkyo,
  kata dori nikyo to yonkyo, yokomen uchi ikkyo to yonkyo and gokyo ura,
  katate dori and ryote dori ikkyo to yonkyo, ushiro ryote dori ikkyo and
  nikyo (omote and ura), plus shomen shiho nage, yokomen irimi nage and kote
  gaeshi, katate dori irimi nage and kaiten nage (soto and uchi mawari).
  Kneeling techniques are left out.
- Grading presets: 13 more paired techniques from the 5th to 3rd kyu standing
  syllabus of Takemusu Aikido (Iwama), including the first kata dori, morote
  dori, yokomen uchi, ryote dori and tsuki presets, and a Grade filter in the
  Examples panel. Presets can now carry a `grade` and a shorter `label`.
- A play button on the canvas, beside the step counter, for diagrams with more
  than one step. Both play buttons now also stop playback, and so does Escape.
- Touch support: pinch to zoom and pan, bigger hit areas for fingers, 44 px
  controls and 16 px inputs on touch screens, and touch wording
  ([#2](https://github.com/abuxton/my-hanmi/issues/2)).
- Smoke test (`npm test`): headless-browser checks of every preset, the main
  controls, side-panel layout and console errors
  ([#8](https://github.com/abuxton/my-hanmi/issues/8)).
- Copy link: a shareable link that opens the current diagram, with the
  diagram compressed into the URL hash so nothing is sent to a server
  ([#1](https://github.com/abuxton/my-hanmi/issues/1)).
- Page description and Open Graph tags, with a social preview image, so
  shared links show a title, summary and picture.
- GitHub icon in the side panel's top bar, linking to the source repository.
- Four paired technique presets: Ikkyo omote and Ikkyo ura (shomen uchi),
  Shiho nage omote and Kotegaeshi (gyaku hanmi katate dori).
- Hanmi, a single-file browser tool for drawing aikido footwork diagrams:
  pixel-art footprints, several practitioners, numbered steps with captions,
  motion and hand-drawn arrows, an attack line, 13 presets, playback, undo and
  redo, PNG export, copy and paste as text, and local-storage persistence.
- MIT licence, contributor guide, issue and pull request templates,
  `.editorconfig` and `.gitattributes`.
- GitHub Pages site at <https://blog.abcdevelopment.co.uk/my-hanmi/>, served from
  `main` with Jekyll disabled (`.nojekyll`).

### Changed

- "Start a blank diagram" is now **Reset stance**, on its own row in the
  pinned top bar.
- "Fit to feet" is now **Re-centre**.
- Mouse-wheel and trackpad zoom now zoom around the cursor.
- Presets are now plain data with attack, technique and variant metadata, and
  the Examples section groups them by attack. CONTRIBUTING.md documents the
  format ([#3](https://github.com/abuxton/my-hanmi/issues/3)).
- Renamed the app from Possability to Hanmi. Saved work and copied diagrams
  from earlier versions still load.
- Reorganised the side panel: undo, redo and fit in a fixed top bar;
  collapsible sections that remember their state; the attack line and arrow
  style as segmented controls; examples grouped into footwork and pairs; all
  export and sharing in one section; status messages pinned to the bottom.

### Fixed

- Loading an example or deleting steps while playing no longer leaves playback
  pointing past the last step.
- Removed a leftover `claude:search` meta tag from the page head.
- Practitioner rows no longer wrap the remove button onto its own line.
- Slider values are no longer cut off at the panel edge.
- On narrow screens the step caption no longer overlaps the help text.

### Removed

- The archived three.js mannequin experiment (`archive/mannequin-3d.html`)
  and its screenshot.
