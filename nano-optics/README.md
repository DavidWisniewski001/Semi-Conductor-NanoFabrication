# Light smaller than its wavelength

Nine problems from *Principles of Nano-Optics*, 2nd edition, by Lukas Novotny and Bert Hecht (Cambridge University Press, 2012). Each has a machine with sliders, plots, worked steps, a prediction and a check question. Page numbers are the printed ones.

The book's problems have few printed answers, so the models are checked against its equations, quoted values and plots. Where a section has numbers but no matching problem, the problem is marked as added. For learning only: do not use it to set up a laser or a process.

| Problem | Source in the book |
|---|---|
| Evanescent wave above glass | Added, from section 2.14 (pp. 32–35) |
| Light crossing an air gap | Problem 2.6 (p. 43) |
| Point-spread function and resolution | Added, from section 4.1 (pp. 89–91) |
| Light through an aperture probe | Problem 6.2 (p. 196) |
| Emitter near glass or aluminium | Problems 10.1, 10.3 and 10.4 (pp. 335–336) |
| Surface plasmon on gold and silver | Added, from section 12.3.1 (pp. 380–381) |
| Kretschmann coupling | Problem 12.4 (pp. 409–410) |
| Small gold sphere | Added, from section 12.4.1 (pp. 398–401) |
| Optical trap | Problem 14.1 (p. 471) |

Not covered: quantum emitters, photonic crystals and cavities, optical antennas, fluctuation forces, simulation methods, and the book's biological applications.

## Where the lesson differs from the book

- **Optical trap (Ch. 14, Eq. 14.72):** the printed polarizability leaves out the water's dielectric constant, which Eq. 12.62 states separately. With it, trapping a 100 nm bead takes 9.9 mW. As printed, 17.5 mW.
- **Aperture probe (Ch. 6, p. 173):** the simple model matches the loss from 100 to 50 nm. From 50 to 20 nm it loses 3.3 orders of magnitude, where the book's full calculation loses 5.7.
- **Taper angle (Ch. 6, p. 175):** the text says that going from 10° to 45° gains nine orders of magnitude. Its Eq. 6.10 with B = 3.6 gives 7.3.
- **Emitter lifetimes (Ch. 10, p. 322):** the aluminium and glass curves cross at 8.1 nm here and at 8.3 nm in the book.
- **Silver plasmon (Ch. 12, p. 381):** the field reaches 418 nm into the air here, 421 nm in the book.
- **Scattering plot (Ch. 12, Fig. 12.22):** the peak wavelengths agree, but the vertical scale could not be reproduced from Eq. 12.63.

## Changing it

Needs Node 20.11 or newer, with no packages to install.

```
cd src
node test.mjs     # checks the models against the book
node build.mjs    # writes ../index.html
```

| File | Holds |
|---|---|
| `src/text.en.js` | Every word on the page |
| `src/model.js` | The physics, with no drawing code |
| `src/figs.js` | The nine machines |
| `src/problems.js` | Controls, results, worked numbers and plots |
| `src/app.js`, `src/page.css` | Page behaviour and styles |
| `src/kit/` | Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license |

The page uses the reader's system fonts and loads nothing from the network.
