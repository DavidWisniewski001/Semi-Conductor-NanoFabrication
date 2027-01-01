# Smart sensors and MEMS

Nine problems from *Smart Sensors and MEMS*, edited by Sergey Y. Yurish and Maria Teresa S. R. Gomes (NATO Science Series II, vol. 181, Kluwer, 2004). Each has a drawing, controls, results, worked steps, a plot, a prediction and a check question. Page numbers are the printed ones.

The book has no exercises, so the questions were written for this lesson from numbers in its text, tables and equations. Values from outside the book are marked as added. For learning only: do not use it to set a real process.

| Part | Problems |
|---|---|
| Make it (Ch. 8, 9) | Self-stopping etch pit, membrane thickness control, porosity of porous silicon |
| Sense with it (Ch. 3, 7, 11, 12, 13) | Bending two-layer strip, heat leak of an infrared detector, ringing beam, quartz balance, Hall plate |
| Read it out (Ch. 2) | Turning a frequency into digits |

Each problem has a drawn machine that follows the controls. Sizes that are enlarged or squeezed are named in the caption under it.

Biosensor material is left out on purpose. Chapters 1, 4, 5, 6 and 10 are not covered.

## Where the lesson differs from the book

- **Bending strip (Ch. 12, p. 386):** eq. (1) as printed gives 35.7 nm/K. The standard form gives 42.4 and matches the book's own 42.5 on p. 403.
- **Radiation loss (Ch. 12, p. 397):** printed with T⁴. A heat leak per kelvin needs T³.
- **Response time (Ch. 12, p. 406):** 9.8 ms here, 10.2 ms in the book, because radiation is included.
- **Hall plate noise (Ch. 7, p. 237):** the text says it grows with the square of the shrink. The book's eq. (9) gives plain proportion.
- **Hall plate size limits (Ch. 7, p. 236):** 1.7 and 17 µm here. The book rounds to about 1.5 and 15.
- **Quartz balance (Ch. 3, p. 103):** within 7% of shifts read off the book's graphs.

## Changing it

Needs Node 20.11 or newer, with no packages to install.

```
cd src
node test.mjs     # checks the models against the book
node build.mjs    # writes ../index.html
```

| File | Holds |
|---|---|
| `src/text.mjs` | Every word on the page. Add a language as a new key beside `en` |
| `src/model.mjs` | The physics, with no drawing code |
| `src/spec.mjs` | Controls, ranges, results and plots of each problem |
| `src/figs.mjs` | The nine machines, drawn from the settings and model results |
| `src/kit/` | Drawing kit, copied unchanged |
| `src/lesson.mjs` | Page sections |
| `src/live.mjs` | What happens in the browser |
| `src/page.css` | Page styles |

The page uses system fonts and loads nothing from the network. Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license (`src/kit/LICENSE`).
