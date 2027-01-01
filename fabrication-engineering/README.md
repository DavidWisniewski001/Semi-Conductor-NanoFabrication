# Fabrication engineering: nine steps to a chip

Nine problems from *Fabrication Engineering at the Micro- and Nanoscale* by Stephen A. Campbell, in the order of a process: crystal, diffusion, oxide, implant, anneal, rapid heating, etch, metal and CVD. Each has a machine with sliders, a prediction, worked steps, a plot and a check question. Page numbers are the printed ones.

For learning only: do not use these simple models to set a real process.

| Problem | Book reference |
|---|---|
| Pulling the crystal | Example 2.4, p. 28 |
| Diffusing a dopant in | Example 3.2, p. 52 |
| Growing oxide in steam | Example 4.1, pp. 80–81 |
| Firing ions in | Problem 5.3, p. 134 |
| Heating without spreading | Problem 3.7, p. 70 |
| Heating a wafer in seconds | Problem 6.5, p. 158 |
| Etching several wafers at once | Example 11.2, p. 298 |
| Evaporating aluminium | Example 12.2, p. 328 |
| Growing a film from gas | Problem 13.5, p. 385 |

The book prints no answers for problems 5.3, 3.7, 6.5 and 13.5. The tests check those a second way, and the lesson says so. Anything added to a book problem is marked as added.

Not covered: lithography, resists, vacuum and plasma physics (chapters 7 to 10), and epitaxy, isolation, complete device processes, MEMS and manufacturing (chapters 14 to 20).

## Where the lesson differs from the book

- **Diffusion (Example 3.2, p. 52):** the book prints 0.092 µm for the spread in the source step. Its own diffusivity and time give 0.031 µm. That changes the dose from 2.1 × 10¹⁶ to 7.0 × 10¹⁵ cm⁻², the surface from 1.5 × 10²⁰ to 5.1 × 10¹⁹ cm⁻³, and the junction from 5.4 to 5.12 µm.
- **Implant (Problem 5.3):** range and spread were read by eye from Figure 5.9, good to about 5%.
- **CVD (Problem 13.5):** the gas supply limit is added, to show the behaviour section 13.4 describes.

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
| `src/problems.mjs` | Controls, results and plots for each problem |
| `src/figs.mjs` | The nine machines |
| `src/app.mjs` | What happens in the browser |
| `src/page.css` | Page styles |
| `src/kit/` | Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license |

The page uses system fonts and loads nothing from the web.
