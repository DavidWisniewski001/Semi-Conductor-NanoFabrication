# Photonic crystals, from band gap to fab

Eight problems on how a pattern etched into silicon stops, guides and traps light. They cover the band gap, the light cone, slab thickness, a line-defect waveguide, cavity losses, cancelling the leak, disorder, and a layered 3D crystal. Each has a machine with controls, worked steps, a plot and two questions.

The source is *Photonic Crystals: The Road from Theory to Practice* by Steven G. Johnson and John D. Joannopoulos. The copy used is Johnson's MIT thesis of June 2001, *Photonic Crystals: From Theory to Practice*, which the book grew from. Page numbers are those of the thesis.

It has no exercises, so every problem is added and built from numbers in its text, tables and figures. The 1550 nm design wavelength is also added.

## Where the band data comes from

The thesis gives most results as graphs, so the page has its own calculations: plane waves for the crystals, slabs and line guides, and multiple scattering for the cavity and its disorder. The scripts are in `src/calc/`, their output in `src/calc/out/`. `test.mjs` compares the results with the thesis.

| Quantity | Thesis | Here |
|---|---|---|
| Effective ε, holes and rods (pp. 65–66) | 5.06, 1.25 | 5.01, 1.22 |
| Best thickness, rods and holes (section 4.4) | 2.3a, 0.6a | 2.1a, 0.6a |
| Line guide of radius 0.14a at k = 0.5 (Fig. 5.5) | 0.371 | 0.373 |
| Peak cavity Q and its frequency (p. 113) | 28 700 at 0.309 | 30 000 at 0.307 |
| Complete 3D gap in silicon (p. 122) | 20.9% | 20.3% |
| Complete gaps at 6:1, 4.5:1 and 4:1 (Table 7.1) | 8.4%, 2.7%, 0.33% | 7.6%, 2.1%, none |

The disorder numbers have no counterpart in the thesis, which leaves that question open (p. 154).

## Where the lesson differs from the book

- **Eq. 5.8 (p. 101):** the minimum field energy of 0.545 needs h·k = 1. With h = 2a and k = π/a the product is 2π, and the formula gives 0.03.
- **Eq. 6.2 (p. 104):** it squares Q/Q⊥ for the share of light lost upwards. Eqs. 6.1 and 6.3 give Q/Q⊥ without the square, and the lesson uses that.

## Not covered

Waveguide crossings (Chapter 3), strip waveguides and slabs without mirror symmetry (sections 5.5 and 4.7), the cavity in a 3D slab (section 6.4), and the numerical methods (Chapter 8).

## Changing it

Needs Node 20.11 or newer, with no packages to install.

```
cd src
node test.mjs     # checks the models against the thesis
node build.mjs    # writes ../index.html
```

Only redoing the band calculations needs Python with numpy and scipy. Each script in `src/calc/` says how to run it, and `make_data.py` collects the output into `data.mjs`.

| File | Holds |
|---|---|
| `src/text.en.mjs` | Every word on the page |
| `src/model.mjs`, `src/data.mjs` | The physics and its tables, with no drawing code |
| `src/labs.mjs` | Controls, results, worked steps and plots of each problem |
| `src/facts.mjs` | Calculated numbers that the text quotes |
| `src/figs.mjs` | The eight machines |
| `src/app.js` | What happens when a control moves |
| `src/page.css` | Page and figure styles |
| `src/calc/` | Band, cavity and disorder calculations |
| `src/kit/` | Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license |

The page loads nothing from the network.
