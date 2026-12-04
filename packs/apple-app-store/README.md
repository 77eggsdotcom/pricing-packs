# @77eggs/apple-app-store

Apple App Store commissions on a monthly timeline. Small Business eligibility compares prior-year proceeds plus the latest 12 months of gross revenue net of the configured Small Business rate to $1 million. Month-end eligibility sets the rate on the full month of first-year revenue. Later auto-renewals use 15% in every month. Excludes Apple’s fiscal-year and re-enrollment rules, regional terms, taxes, refunds, and other fees.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [4 executable fixtures](conformance.json) · `sha256:103a213ddfa783ff70d145bbb1abfe8a8057ea8c52d5d935757c43d4f14ec66a`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `trailing_12m_proceeds` | `1 [one]` |
| `small_business_eligible` | `1 [one]`, `1000000 [usd]` |
| `year2_plus_commission` | `0.15 [one]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `year1_gross_revenue` | `usd` | `0` | 0 | — | USD gross revenue subject to the first-year or standard App Store commission during the modeled month. |
| `year2_plus_sub_revenue` | `usd` | `0` | 0 | — | USD gross revenue from auto-renewals after the subscriber’s first paid year. |
| `small_business_enrolled` | `one` | `1` | 0 | 1 | Set to 1 to model an enrolled publisher, or 0 for the standard first-year rate. |
| `prior_year_proceeds` | `usd` | `0` | 0 | — | USD net proceeds from the prior year outside the modeled revenue history, including associated accounts when applicable. |
| `reduced_rate` | `one` | `0.15` | 0 | 1 | Fraction charged on eligible first-year revenue. The same rate estimates net proceeds for the eligibility check. |
| `standard_rate` | `one` | `0.3` | 0 | 1 | Fraction charged on first-year revenue when the publisher is ineligible or unenrolled. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `total_gross_revenue` | `input(year1_gross_revenue) + input(year2_plus_sub_revenue)` |
| `trailing_12m_proceeds` | `rolling_sum(total_gross_revenue, 12) * (1 [one] - input(reduced_rate))` |
| `small_business_eligible` | `input(small_business_enrolled) = 1 [one] AND input(prior_year_proceeds) + ref(trailing_12m_proceeds) <= 1000000 [usd]` |
| `year1_commission` | `input(year1_gross_revenue) * if(ref(small_business_eligible), input(reduced_rate), input(standard_rate))` |
| `year2_plus_commission` | `input(year2_plus_sub_revenue) * 0.15 [one]` |
| `monthly_cost` | `ref(year1_commission) + ref(year2_plus_commission)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `year1_commission` | `year1_commission` | quantity | `usd` |
| `year2_plus_commission` | `year2_plus_commission` | quantity | `usd` |
| `trailing_12m_proceeds` | `trailing_12m_proceeds` | quantity | `usd` |
| `small_business_eligible` | `small_business_eligible` | boolean | `one` |

## Conformance cases in the package

- Enrolled publishers at or below $1 million in modeled proceeds pay 15% on first-year revenue at default rates.
- Crossing $1 million in combined prior-year and rolling proceeds switches first-year revenue to 30% at default rates.
- Year-2-and-later auto-renewal revenue retains its 15% commission across eligibility changes and first-year rate overrides.

## Provider sources

- <https://developer.apple.com/app-store/small-business-program/>
- <https://developer.apple.com/app-store/subscriptions/>
