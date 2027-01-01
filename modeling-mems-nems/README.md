# Forces in small machines

Nine problems from *Modeling MEMS and NEMS* by John A. Pelesko and David H. Bernstein (Chapman & Hall/CRC, 2003). Each has a machine with sliders, worked steps, a chart, a prediction and a check question. Page numbers are the printed ones.

Four problems are the book's exercises. The rest come from results worked out in its text, and say so. Values from outside the book are marked as added in the lesson. For learning only: do not use it to design a real device.

| Problem | In the book |
|---|---|
| The bubble that stays put | Section 3.2.5, pp. 77-78 |
| A heater that runs away | Sections 4.4-4.5, pp. 102-122 |
| A beam that buckles on purpose | Exercise 16, p. 208 (Section 6.5) |
| Hot side, cool side | Exercise 20, p. 209 (Section 6.6) |
| A drum that reads pressure | Section 5.7, pp. 168-170 |
| The plate that snaps shut | Section 7.3, pp. 221-228 |
| Holding on past the limit | Section 7.7, pp. 253-260 |
| Wires, sheets and magnets | Sections 8.3.1-8.3.2, pp. 273-276 |
| Air that acts like glue | Exercises 4-5, pp. 313-314 (Section 9.4) |

Not covered: thermopneumatic, bimetal and shape-memory actuators, vibration and resonance, beams and stiff plates pulled by voltage, the coil and membrane micropump, pipe flow and mixing, numerical methods, and Chapters 1, 2 and 10.

## Where the lesson differs from the book

- **Bubble (p. 78):** the book gives a break-free radius of about 3 mm. Its formula gives 2.4 mm. Its extra pressure of 1.5 × 10⁵ Pa is for a radius of 1 µm, not a diameter.
- **Heater (Sections 4.4-4.5):** the writing temperature is scaled with Celsius values. In kelvin it is 1.13, not 16.5. A factor δ is lost between equations 4.66 and 4.79, so the 2.25 V limit holds only for δ = 1.
- **Buckling (eqs. 6.77 and 6.78):** printed with L where L² is needed. Equation 6.80 uses L².
- **Series capacitor (eq. 7.116):** a sign error carries into equations 7.118 to 7.122. The snap point is (1 + q)/3 and full control needs q ≥ 2, not q ≥ 1.
- **Air film (Exercises 4-5):** the simple theory gives Q = 0.019, but its assumptions fail at these sizes. The book's full linear theory, equation 9.42, gives about 6,300. At this gap the fluid equations themselves are out of range.

The four exercises have no printed answers, so they are checked against the book's equations.

## Changing it

Needs Node 20.11 or newer, with no packages to install.

```
cd src
node test.mjs     # checks the models against the book
node build.mjs    # writes ../index.html
```

| File | Holds |
|---|---|
| `src/text.en.mjs` | Every word on the page. Copy it to add a language |
| `src/model.mjs` | The physics, with no drawing code |
| `src/labs.mjs` | Controls, results and charts |
| `src/figs.mjs` | The machines |
| `src/live.mjs` | What happens in the browser |
| `src/page.css` | Page styles |
| `src/kit/` | Drawing kit from [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan, MIT license |

Uses system fonts and works offline.
