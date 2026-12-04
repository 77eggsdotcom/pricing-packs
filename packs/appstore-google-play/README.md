# @77eggs/appstore-google-play

Estimates Apple App Store and Google Play commissions for revenue cohorts using the classic 15% small-business and 30% standard rates. Supply eligible monthly gross revenue separately using the applicable program rules. Apple eligibility uses annual proceeds and Google Play schedules vary by program, market, and transaction type. Override the rates for your specific store agreement.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:b13aa88f5383af4c0edfd79c12861550116d291e02e1ac7056855d5b47101244`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `gross_revenue` | `usd` | `0` | 0 | — | Monthly USD revenue before the store deducts its commission. Enter only revenue in the store’s commission basis. |
| `eligible_gross_revenue` | `usd` | `0` | 0 | — | Subset classified for the reduced fee in the modeled month. Use zero for revenue entirely subject to the standard rate. |
| `small_business_rate` | `one` | `0.15` | 0 | 1 | Fraction charged against eligible gross revenue. |
| `standard_commission_rate` | `one` | `0.3` | 0 | 1 | Fraction charged against the rest of gross revenue. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `reduced_commission` | `min(input(gross_revenue), input(eligible_gross_revenue)) * input(small_business_rate)` |
| `standard_commission` | `(input(gross_revenue) - min(input(gross_revenue), input(eligible_gross_revenue))) * input(standard_commission_rate)` |
| `monthly_cost` | `ref(reduced_commission) + ref(standard_commission)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `reduced_commission` | `reduced_commission` | quantity | `usd` |
| `standard_commission` | `standard_commission` | quantity | `usd` |

## Conformance cases in the package

- Zero gross revenue produces zero commission.
- Eligible gross revenue is assessed at 15% and the remaining gross revenue at 30%.
- Eligible revenue is capped at total gross revenue and both rates support overrides.

## Provider sources

- <https://developer.apple.com/app-store/small-business-program/>
- <https://support.google.com/googleplay/android-developer/answer/112622>
- <https://support.google.com/googleplay/android-developer/answer/10632485>
