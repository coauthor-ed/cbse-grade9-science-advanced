<!-- STEP -->
## Step 1: Write Hydrogen's First Balmer Line

For atomic hydrogen ($Z = 1$), the first Balmer line is the downward jump from $n_{\text{high}} = 3$ to $n_{\text{low}} = 2$:

$$\bar{\nu}_{\text{H}} = R_E (1)^2 \left(\frac{1}{2^2} - \frac{1}{3^2}\right) = R_E \left(\frac{1}{4} - \frac{1}{9}\right) = \frac{5}{36} R_E$$

With $R_E = 109677\text{ cm}^{-1}$, this wavenumber is about $15232.9\text{ cm}^{-1}$.

<!-- STEP -->
## Step 2: Set Up the Equation for $\text{He}^+$

The helium ion $\text{He}^+$ has $Z = 2$ and only $1$ electron, so the Rydberg formula applies with $Z^2 = 2^2 = 4$:

$$\bar{\nu}_{\text{He}^+} = 4 R_E \left(\frac{1}{n_{\text{low}}^2} - \frac{1}{n_{\text{high}}^2}\right)$$

Set $\bar{\nu}_{\text{He}^+} = \bar{\nu}_{\text{H}}$ and cancel $R_E$ from both sides:

$$4 \left(\frac{1}{n_{\text{low}}^2} - \frac{1}{n_{\text{high}}^2}\right) = \frac{1}{2^2} - \frac{1}{3^2}$$

<!-- STEP -->
## Step 3: Divide by $4 = 2^2$

Divide both sides by $4$, and absorb $4 = 2^2$ into both squared denominators:

$$\frac{1}{n_{\text{low}}^2} - \frac{1}{n_{\text{high}}^2} = \frac{1}{2^2 \cdot 2^2} - \frac{1}{2^2 \cdot 3^2} = \frac{1}{4^2} - \frac{1}{6^2} = \frac{1}{16} - \frac{1}{36} = \frac{5}{144}$$

This matches $n_{\text{low}} = 4$ and $n_{\text{high}} = 6$, which is the downward transition from $n = 6$ to $n = 4$.

<!-- STEP -->
## Step 4: Verify Against the Other Transitions

Checking $4\left(\frac{1}{n_{\text{low}}^2} - \frac{1}{n_{\text{high}}^2}\right)$ against $\frac{5}{36}$ confirms the unique match:

- **$6 \to 4$:** $4\left(\frac{1}{16} - \frac{1}{36}\right) = 4 \times \frac{5}{144} = \frac{5}{36}$ (exact match)
- **$3 \to 2$:** $4\left(\frac{1}{4} - \frac{1}{9}\right) = \frac{20}{36}$ ($4$ times too large)
- **$6 \to 3$:** $4\left(\frac{1}{9} - \frac{1}{36}\right) = \frac{1}{3} = \frac{12}{36}$ (too large)
- **$4 \to 2$:** $4\left(\frac{1}{4} - \frac{1}{16}\right) = \frac{3}{4} = \frac{27}{36}$ (matches hydrogen's $2 \to 1$ Lyman line instead)

**The $\text{He}^+$ transition from $n = 6$ to $n = 4$ emits the exact same wavenumber as hydrogen's $3 \to 2$ Balmer line.**
