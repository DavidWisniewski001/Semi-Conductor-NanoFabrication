# Nanotechnology in six problems

Six problems built from claims in *Nanotechnology: A Gentle Introduction to the Next Big Idea* by Mark Ratner and Daniel Ratner (Prentice Hall, 2002). Each has a machine with sliders, worked steps, a plot and two questions. Page numbers in the lesson are those of the PDF edition used.

The book has no exercises, so the problems come from numbers in its text. Values from outside the book are marked as added in the lesson.

## Where the lesson differs from the book

- **Atom by atom (Ch. 4):** the book quotes 19 million years. Its own rate of a million atoms a second gives 19 billion.
- **Moore's law (Ch. 2):** the text says 18 months per halving. The chart shows about 27 to 32.
- **Ohm's law (Ch. 1 and 3):** in a one-atom wire, current still follows a small voltage. Resistance no longer scales as length over area.
- **Gold's color (Ch. 3):** caused by surface plasmons, not growing energy steps.
- **Lighting dots (Ch. 8):** one lamp needs enough photon energy, not frequencies in even multiples.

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
| `src/figs.mjs` | The six machines |
| `src/app.js` | Sliders, results, worked steps, plots |
| `src/page.css`, `src/css.mjs` | Page and figure styles |
| `src/kit/` | Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license |

Fonts load from Google Fonts. Offline, the page falls back to system fonts.
