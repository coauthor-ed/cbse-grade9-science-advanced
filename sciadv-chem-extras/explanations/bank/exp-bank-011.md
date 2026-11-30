<!-- STEP -->
## Step 1: Why a Large Sample Gives Cascades

In Bohr's model, an electron emits one photon whenever it drops from a higher allowed orbit $n_{\text{high}}$ to any lower allowed orbit $n_{\text{low}}$.

A single atom starting at $n = 5$ can only follow one path down to $n = 1$, such as $5 \to 3 \to 1$. In a large sample of many atoms, every possible downward jump between orbits $1, 2, 3, 4,$ and $5$ occurs in different atoms at the same time.

<!-- STEP -->
## Step 2: List Every Downward Jump by Series

Group every downward jump ($1 \le n_{\text{low}} < n_{\text{high}} \le 5$) by the lower orbit it lands on:

- **Lyman series ($n_{\text{low}} = 1$):** $5 \to 1$, $4 \to 1$, $3 \to 1$, $2 \to 1$ ($4$ lines)
- **Balmer series ($n_{\text{low}} = 2$):** $5 \to 2$, $4 \to 2$, $3 \to 2$ ($3$ lines)
- **Paschen series ($n_{\text{low}} = 3$):** $5 \to 3$, $4 \to 3$ ($2$ lines)
- **Brackett series ($n_{\text{low}} = 4$):** $5 \to 4$ ($1$ line)

<!-- STEP -->
## Step 3: Verify All $10$ Lines Are Distinct

Each line's wavenumber is $\bar{\nu} = R_E \left(\frac{1}{n_{\text{low}}^2} - \frac{1}{n_{\text{high}}^2}\right)$ with $R_E = 109677\text{ cm}^{-1}$. Checking the fraction $\frac{1}{n_{\text{low}}^2} - \frac{1}{n_{\text{high}}^2}$ confirms no two jumps overlap:

- Brackett: $5 \to 4$ gives $0.0225$
- Paschen: $4 \to 3$ gives $0.0486$, and $5 \to 3$ gives $0.0711$
- Balmer: $3 \to 2$ gives $0.1389$, $4 \to 2$ gives $0.1875$, and $5 \to 2$ gives $0.2100$
- Lyman: $2 \to 1$ gives $0.7500$, $3 \to 1$ gives $0.8889$, $4 \to 1$ gives $0.9375$, and $5 \to 1$ gives $0.9600$

All $10$ fractions are strictly different, so all $10$ spectral lines are distinct.

<!-- STEP -->
## Step 4: Total Count

Adding the lines across all four series gives $4 + 3 + 2 + 1 = 10$, which matches the pair-counting formula $\frac{n(n - 1)}{2} = \frac{5 \times 4}{2} = 10$.

**A large sample of hydrogen atoms excited to $n = 5$ emits at most $10$ distinct spectral lines.**
