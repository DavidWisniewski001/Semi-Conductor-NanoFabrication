# Symmetry and groups in solids

Sixteen problems covering all 14 chapters of *Group Theory in Solid State Physics and Photonics: Problem Solving with Mathematica* by Wolfram Hergert and R. Matthias Geilhufe (Wiley-VCH, 2018). Each has a machine with controls, a prediction, the theory, worked steps that follow your settings, and a check question. Problems are restated in new words, with chapter and page references.

| Problems | Chapters | Subjects |
|---|---|---|
| 1–8 | 1–6 | Painted tiles, products of moves, the C4v table, classes, cosets, carbon nanotubes, counting irreps, the star of k |
| 9–16 | 7–14 | Crystal fields, spin, graphene bands, Fourier series of sharp edges, photonic band gaps, light in 3D, vibrations of XeF4, phase transitions |

Values that are not from the book are marked in the lesson.

## Where the lesson differs from the book

- **p. 46, Task 9:** not every Abelian subgroup is invariant. The book's Example 9 is a counterexample.
- **p. 75:** nanotube diameters are in nm, not μm.
- **p. 164:** the level order shown needs negative neighbours, not a positively charged field.
- **p. 266, eqs. (10.65) and (10.67):** a slab is the difference of two step functions, not the sum, and the exponent needs an i.
- **p. 288 and Fig. 12.1:** the X-point modes belong to Eg and Eu, as in Fig. 12.2, not T1u and T2u.
- **p. 327:** Landau's criterion uses the symmetrised cube and Lifshitz's the antisymmetrised square. The text swaps them.

## Not covered

Quaternions, magnetic groups, projection operators, direct products, nonsymmorphic space groups, optical selection rules, time reversal, Fermi surfaces, defect modes, vector spherical waves, lattice vibrations and the Lifshitz criterion.

## Changing it

Needs Node 20 or newer, with no packages to install.

```
cd src
node test-1-8.mjs     # checks the models against the book
node test-9-16.mjs
node build.mjs        # writes ../index.html
```

| File | Holds |
|---|---|
| `src/text-*.en.js` | Problem text, theory, questions and captions |
| `src/problems-*.js` | Controls, result labels and worked steps |
| `src/model-*.js` | The mathematics, with no drawing code |
| `src/figs-*.js` | The sixteen machines |
| `src/lesson.js` | Page logic |
| `src/page.html` | Page layout and styles |
| `src/kit/` | Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license |

Fonts load from Google Fonts. Offline, the page falls back to system fonts.
