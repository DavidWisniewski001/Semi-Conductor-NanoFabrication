# EUV lithography

Nine problems that follow the light through an extreme ultraviolet scanner, built from *EUV Lithography*, 2nd edition, edited by Vivek Bakshi (SPIE Press, 2018). Each has a drawing of the equipment, controls, a prediction, a plot, the theory, worked steps that follow your settings, and a check question. Page numbers are the printed ones.

The book has no exercises, so all nine problems are added, not from the book. They use its data and equations. Values from outside the book are marked as added in the lesson. For learning only: do not use it to set a real process or machine.

| Problem | Source in the book |
|---|---|
| Light from tin drops | Ch. 3A, eq. (3A.1), pp. 120–123 |
| One multilayer mirror | Ch. 5, Fig. 5.59 and eq. (5.54), pp. 299–303 |
| Light left after eleven mirrors | Ch. 9, p. 628; Ch. 3A, pp. 114–117 |
| Light cones at the mask | Ch. 5, pp. 241–244; Ch. 9, pp. 610–616 |
| Mask shadow | Ch. 7, eqs. (7.7) and (7.8), pp. 459–460 |
| Resolution and depth of focus | Ch. 9, eqs. (9.1) and (9.4), pp. 597–601 |
| Light absorbed in the resist | Ch. 8, p. 501; Ch. 10, p. 681 |
| Photon shot noise | Ch. 9, pp. 598–599; Ch. 5, eq. (5.5), p. 264 |
| Wafers per hour | Ch. 3A, Fig. 3A.7, p. 115; Ch. 9, eq. (9.7), p. 628 |

## Where the lesson differs from the book

- **Power at the wafer (Ch. 3A, p. 116):** the book asks for about 550 mW for 100 wafers an hour at 60% duty. Its own 16 J per wafer gives 740 mW. 550 mW fits a duty of about 80%.
- **Mirror curve (Ch. 5, Fig. 5.59, p. 299):** the wavelength plot is labelled 9°, but with the printed 6.91 nm period the peak sits at 13.5 nm only near 0°. At 9° it moves to about 13.3 nm. The angle plot beside it agrees with the model.
- **Width of the mirror peak (p. 299):** the book gives 0.6 nm. The model gives 0.7 nm, because it uses the 13.5 nm optical constants at every wavelength.
- **Angles at the mask (Ch. 7, p. 474):** for NA 0.45, 9° and 6 times reduction the book gives 4.3–13.7°. The geometry gives 4.7–13.3°. Its 4 times case matches.
- **Shadow equations (Ch. 7, p. 459):** printed as multiplied by the reduction factor M. That works only if M means 1/4. The straight line in Fig. 7.60 fits a 5° tilt, not the usual 6°.
- **Eleven mirrors (Ch. 9, p. 628):** 60% each gives 0.36%, which the book rounds to about 0.5%.
- **Wafers per hour:** light share, overhead and top speed are fitted to Fig. 3A.7, so matching that figure is not an independent check. The model gives 112 wafers an hour at 205 W, where p. 128 reports over 125 on the newer NXE:3400B.

## Not covered

History (Ch. 1 and 2), discharge and metrology sources (Ch. 4), illuminators and flare (Ch. 5), contamination (Ch. 6), mask making and repair (Ch. 7), resist chemistry (Ch. 8), overlay (Ch. 9), mask roughness and full stochastic models (Ch. 10).

## Changing it

Needs Node 20 or newer, with no packages to install.

```
cd src
node test.mjs     # checks the models against the book, and that every control moves its drawing
node build.mjs    # writes ../index.html
```

| File | Holds |
|---|---|
| `src/text.mjs` | Every word on the page. Add a language as a new key beside `en` |
| `src/model.mjs` | The physics, with no drawing code |
| `src/problems.mjs` | Controls, results, plots and limits |
| `src/figs.mjs` | The nine drawings |
| `src/kit/` | Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license |
| `src/app.mjs` | What happens in the browser |
| `src/page.html`, `src/page.css` | Page layout and styles |

Fonts load from Google Fonts. Offline, the page falls back to system fonts.
