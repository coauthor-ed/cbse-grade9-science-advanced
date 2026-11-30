## Step 1: Use the Inverse-Square Factor

For atomic hydrogen ($Z = 1$), every emitted line has wavenumber:

$$\bar{\nu} = R_E \left(\frac{1}{n_{\text{low}}^2} - \frac{1}{n_{\text{high}}^2}\right)$$

Because $R_E = 109677\text{ cm}^{-1}$ is the same positive constant for all four jumps, we only need to compare the fraction $\frac{1}{n_{\text{low}}^2} - \frac{1}{n_{\text{high}}^2}$ for each transition. Counting $n_{\text{high}} - n_{\text{low}}$ alone does not work, because the energy levels sit much closer together at higher $n$.

## Step 2: Compute the Fraction for Each Jump

- **Drop $5 \to 3$:** $\frac{1}{3^2} - \frac{1}{5^2} = \frac{1}{9} - \frac{1}{25} = \frac{16}{225} \approx 0.0711$
- **Drop $3 \to 2$:** $\frac{1}{2^2} - \frac{1}{3^2} = \frac{1}{4} - \frac{1}{9} = \frac{5}{36} \approx 0.1389$
- **Drop $4 \to 2$:** $\frac{1}{2^2} - \frac{1}{4^2} = \frac{1}{4} - \frac{1}{16} = \frac{3}{16} = 0.1875$
- **Drop $2 \to 1$:** $\frac{1}{1^2} - \frac{1}{2^2} = 1 - \frac{1}{4} = \frac{3}{4} = 0.7500$

## Step 3: Check with Actual Wavenumbers

Multiplying each fraction by $R_E = 109677\text{ cm}^{-1}$ confirms the exact order:

- $5 \to 3$: $\bar{\nu} \approx 7799.3\text{ cm}^{-1}$ (infrared Paschen line)
- $3 \to 2$: $\bar{\nu} \approx 15232.9\text{ cm}^{-1}$ (visible Balmer line)
- $4 \to 2$: $\bar{\nu} \approx 20564.4\text{ cm}^{-1}$ (visible Balmer line)
- $2 \to 1$: $\bar{\nu} \approx 82257.8\text{ cm}^{-1}$ (ultraviolet Lyman line)

Notice that $5 \to 3$ spans two steps yet gives a smaller wavenumber than $3 \to 2$ and $2 \to 1$, because $\frac{1}{n^2}$ shrinks rapidly as $n$ increases.

## Step 4: Final Order (Smallest to Largest)

**The emitted wavenumber increases in the order: $5 \to 3$, then $3 \to 2$, then $4 \to 2$, then $2 \to 1$.**
