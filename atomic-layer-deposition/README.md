# Atomic layer deposition

Thirteen problems across all eight chapters of *Atomic Layer Deposition: Principles, Characteristics, and Nanotechnology Applications*, 2nd edition, by Kääriäinen, Cameron, Kääriäinen and Sherman (Scrivener/Wiley, 2013). Each has a machine with sliders, worked steps, a plot, a prediction and a check question. Page numbers are the printed ones.

The book has no exercises, so the problems come from numbers in its text. Values from outside the book are marked as added in the lesson. For learning only: do not use it to set a real process.

| Chapter | Problems |
|---|---|
| 1 Fundamentals | Covering a surface, growth per cycle, temperature window, deep trenches, spatial ALD |
| 4 Oxides | Equivalent oxide thickness, mixed oxides |
| 5 Nitrides | Cost of a slow reactant |
| 6 Metals | Islands and conduction |
| 2 Silicon | Two-temperature growth |
| 3 GaAs | Why some gases limit themselves |
| 7 Organics | Chains that lose their ends |
| 8 Applications | Antireflection coating |

Chapters 2 to 8 cover the central idea of each chapter, not every material in it.

## Where the lesson differs from the book

- **Silicon nitride (Ch. 5, p. 173):** the book says 200 Å takes 35 minutes. Its own rate of 0.177 Å per minute gives about 19 hours.
- **Aluminium oxide (Ch. 4, p. 73):** the book calls 0.9 Å per cycle about half a layer. With its own 3.5 Å layer it is about a quarter.
- **The 3.5 Å figure (Ch. 1, p. 14):** called the diameter of an aluminium atom. Page 69's calculation gives it as the thickness of one oxide layer.
- **Figure 1.2 (Ch. 1, p. 8):** introduced with an equilibrium formula, but the curve is a filling-rate law.
- **Antireflection coating (Ch. 8, p. 227):** the ideal model gives nearly 100% transmission. The book measured 96.5%.
- **Mixed oxides (Ch. 4, p. 126):** the straight-line model matches the 5 to 6 recipe but runs high at larger ratios.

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
| `src/figs.mjs` | The machines |
| `src/lesson.mjs` | Controls, results, equations, plots and page sections |
| `src/live.mjs` | What happens in the browser |
| `src/page.css` | Page styles |
| `src/kit/` | Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license |

Fonts load from Google Fonts. Offline, the page falls back to system fonts.
