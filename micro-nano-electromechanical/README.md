# Making and testing tiny machines

Eight problems built from *Advances in Micro/Nano Electromechanical Systems and Fabrication Technologies*, edited by Kenichi Takahata (InTech). Each has a cut-away machine with controls, worked steps, a plot and two questions.

The book is a collection of research chapters with no exercises. Every problem is therefore an added one, built from the book's own measurements and equations, with the section and printed page cited. Values that are not in the book are marked as added in the lesson.

| Problem | Book source |
|---|---|
| Thin a wafer from the back | Ch. 5, pp. 122, 126, 133–135 |
| Undercut a beam | Ch. 5, pp. 124–126, 130 |
| Cut with a laser | Ch. 6, eq. 1 and Fig. 2, pp. 140–143 |
| Let light out of an LED | Ch. 6, Fig. 4, pp. 144–146 |
| Fill a sensor with liquid | Ch. 2, pp. 44, 52 |
| Pull a beam down | Ch. 7, Fig. 10, pp. 159–160, 166–168 |
| Soft skins on thin silicon | Ch. 7, eqs. 3, 5, 6, Fig. 14, pp. 168–179 |
| Wire through a sealed wall | Ch. 9, pp. 208–210, 214–216, 219, 221 |

Chapters 1 and 3 are medical and were left out. Not covered: the rest of Chapter 2, Chapter 4 and Chapter 8.

## Where the lesson differs from the book

- **Soft skins (Ch. 7):** the stated hole area, 0.005% to 0.12%, lowers stiffness by less than 0.4% in the book's own equation 6. Closing the gap to the 40 nm measurement needs about 8%. The values may be fractions printed as percentages.
- **Soft skins (Ch. 7):** the printed surface elasticity of about −1 N/m does not draw the book's own surface curve. That needs about −16 N/m.
- **Nanowires (Ch. 9):** the book links a nearly twofold gain in conductivity to the pure metals. A simple 60 to 40 mix gives about 1.3.
- **Nanowires (Ch. 9):** the measured leak rate, 1.5 × 10⁻¹¹ mbar·L/s, is above the 1 × 10⁻¹¹ limit the chapter names first. It passes only the looser published value.
- **Laser (Ch. 6):** the book does not say how depth was measured. The photograph matches depth along the 45° cut, so the lesson uses that.
- **Pull-in (Ch. 7):** the lesson uses a short standard formula where the authors solve a fuller equation. It is within 10% at 340 nm by 40 µm and reads up to 46% high for the shortest beams.

## Changing it

Needs Node 20.11 or newer, with no packages to install.

```
cd src
node test.mjs     # checks the models against the book
node build.mjs    # writes ../index.html
```

| File | Holds |
|---|---|
| `src/text.en.mjs` | Every word on the page |
| `src/model.mjs` | The physics, with no drawing code |
| `src/labs.mjs` | Controls, results, worked steps and plot settings |
| `src/figs.mjs` | The eight machines and their colors |
| `src/app.js` | Page behavior and plots |
| `src/page.css` | Page styles |
| `src/kit/` | Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license |

The page is one file, uses system fonts and works offline.
