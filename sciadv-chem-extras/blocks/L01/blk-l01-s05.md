## Five families on one ruler

The bright lines on <!-- CUE:focus.series-ruler -->hydrogen's line ruler are not evenly spaced; they crowd toward the short-wavelength end in five **spectral series**. Pick Balmer on the <!-- CUE:focus.series-picker -->series picker to watch its visible lines <!-- CUE:focus.balmer-bunch -->crowd toward a limit.

| Series | Region | $n_{\text{low}}$ | $n_{\text{high}}$ |
|---|---|---|---|
| Lyman | Ultraviolet | $1$ | $2, 3, 4, \dots$ |
| Balmer | Visible | $2$ | $3, 4, 5, \dots$ |
| Paschen | Infrared | $3$ | $4, 5, 6, \dots$ |
| Brackett | Infrared | $4$ | $5, 6, 7, \dots$ |
| Pfund | Infrared | $5$ | $6, 7, 8, \dots$ |

<!-- STEP -->
## The Rydberg wavenumber rule

One formula gives every hydrogen line's **wavenumber** $\bar{\nu}$ (waves in $1\text{ cm}$, in $\text{cm}^{-1}$) on the <!-- CUE:focus.series-ruler -->ruler:

$$\bar{\nu} = R_E \left(\frac{1}{n_{\text{low}}^2} - \frac{1}{n_{\text{high}}^2}\right)$$

The **Rydberg constant** $R_E = 109{,}677\text{ cm}^{-1}$ is a wavenumber, not energy in joules. On the <!-- CUE:focus.rydberg-calc -->calculator, putting $n_{\text{low}}$ first keeps $\bar{\nu}$ positive. For one-electron ions like $\text{He}^+$, a $Z^2$ factor scales by the atomic number $Z$ ($Z = 1$ for hydrogen).

<!-- STEP -->
## Checking Balmer's first line

Test the <!-- CUE:focus.rydberg-calc -->calculator with $n_{\text{low}} = 2$ and $n_{\text{high}} = 3$: computing $\frac{1}{2^2} - \frac{1}{3^2} = \frac{1}{4} - \frac{1}{9} = \frac{5}{36}$ and multiplying $\frac{5}{36} \times 109{,}677$ gives $15{,}233\text{ cm}^{-1}$. That value lands right on <!-- CUE:focus.balmer-first-line -->Balmer's red line on the <!-- CUE:focus.series-ruler -->ruler. **The formula predicts every hydrogen line, but cannot explain why only whole-number positions appear.**
