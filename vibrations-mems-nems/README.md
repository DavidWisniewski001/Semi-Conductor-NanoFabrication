# Vibrations of small structures

Ten problems built from *Vibrations of Elastic Systems: With Applications to MEMS and NEMS* by Edward B. Magrab (Springer, 2012). Each has a machine with sliders, a prediction, worked steps, plots and a check question. Page numbers are the printed ones.

The book has no exercises, so every problem is added and built from the equation, table or figure cited with it. Device sizes and material values from outside the book are marked as added in the lesson. For learning only: do not use it to design a real device.

| Part | Problems |
|---|---|
| What sets the frequency (Ch. 3, 4, 6) | Size, a support under the beam, added mass, film stress, round plates |
| What drains the energy (Ch. 2) | Damping and Q, squeezed air |
| Putting a resonator to work (Ch. 2) | Voltage tuning, two-resonator filter, piezoelectric harvester |

Not covered: vibration in liquids, atomic force microscopy, magnetic and two-mass harvesters, tapered and stepped beams, edge fields in electrostatic beams, thick-beam (Timoshenko) theory, rectangular plates, shells and carbon nanotubes. The book's biosensor section is left out on purpose.

## Where the lesson differs from the book

- **Quick estimate of Q (Ch. 2, p. 13):** the book says 1/(2ζ) is within 3% below ζ = 0.1. Its own equations give 3.1% at 0.1 and 3% at about 0.098.
- **Voltage switched on at once (Ch. 2, Fig. 2.14b, p. 36):** the plate survives a load of 0.13011 in the book. The model here finds the limit at 0.130106, a difference of 0.003%.
- **Filter ripple (Ch. 2, Fig. 2.34, p. 72):** the book gives 1.94 dB. The same equation gives 1.945 dB.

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
| `src/figs.mjs` | The ten machines |
| `src/lesson.mjs` | Controls, results and plots for each problem |
| `src/live.mjs` | What happens in the browser |
| `src/fmt.mjs` | Number formatting |
| `src/page.css` | Page styles |
| `src/kit/` | Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license |

The page uses the fonts already on the computer and works offline.
