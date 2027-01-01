# Micro and nano fabrication

Six problems from *Micro and Nano Fabrication: Tools and Processes* by Hans H. Gatzen, Volker Saile and Jürg Leuthold (Springer, 2015). These are the end-of-chapter exercises that ask for a number. Each has a machine with controls, a prediction, the theory, worked steps that follow your settings, a graph and a check question. Problems are restated in new words, with exercise and printed page numbers.

| Exercise | Problem | Machine |
|---|---|---|
| Ch. 3, 1.1 a, b (p. 194) | Mean free path and time to one layer of dirt | Vacuum evaporator |
| Ch. 3, 6.3 g (p. 196) | Free energy of silicon deposition at 1500 K | CVD reactor |
| Ch. 4, 1 c (p. 267) | Bond angle, extended to the etched pit it causes | KOH etch block |
| Ch. 5, 10 (p. 310) | How far 1 µm of oxide rises | Oxidation furnace |
| Ch. 6, 2 d (p. 389) | Narrowest line in 1 mm of resist | Mask aligner |
| Ch. 6, 2 e, f (p. 389) | Coherence factor and the finest pattern | Projection stepper |

The book prints no answers. The models are checked against its worked examples. Values from outside the book, such as the Deal–Grove growth constants, are marked in the lesson. For learning only: do not use it to set a real process.

## Where the lesson differs from the book

- **Monolayer time (p. 20):** 350 s is 5.8 minutes, not 9.7.
- **Speed of air (p. 17):** the root-mean-square speed is 508 m/s, not 382. It must be above the mean speed.
- **Eq. 3.125d (p. 133):** the hydrogen pressure should not be squared, since one H₂ molecule takes part.
- **Diffraction (p. 342):** a higher spatial frequency gives a larger angle, not a lower one.

## Not covered

The exercises that ask for sketches or explanations: pumps and gauges, sputtering, dry etching, doping, resists, LIGA, self-assembly, polishing and bonding, cleaning, and the worked device in chapter 11.

## Changing it

Needs Node 20.11 or newer, with no packages to install.

```
cd src
node test.mjs     # checks the models against the book
node build.mjs    # writes ../index.html
```

| File | Holds |
|---|---|
| `src/strings.mjs` | Every word on the page |
| `src/model.mjs` | The physics, with no drawing code |
| `src/figs.mjs` | The six machines |
| `src/app.mjs` | Controls, results, graphs |
| `src/build.mjs` | Page layout and equations |
| `src/page.css`, `src/fig.css` | Page and figure styles |
| `src/kit/` | Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license |

Fonts load from Google Fonts. Offline, the page falls back to system fonts.
