# @77eggs/revenuecat

RevenueCat Pro fees on gross monthly tracked revenue before store commissions and tax deductions. The free threshold and paid rate are adjustable. Above the threshold, the fee applies to the entire month’s tracked revenue. Excludes grace periods, custom terms, and payment processing or store fees.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:28a9661a7bd3d592bd15a7605a2131aa7e19472aa24a5c4f0865ecef20c99389`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `monthly_tracked_revenue` | `usd` | `0` | 0 | — | USD tracked revenue before store commissions and taxes in the modeled month. |
| `free_mtr_limit` | `usd` | `2500` | 0 | — | Highest USD monthly tracked revenue with a zero RevenueCat fee. |
| `paid_rate` | `one` | `0.01` | 0 | 1 | Fraction charged on all monthly tracked revenue once it crosses the free limit. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `exceeds_free_tier` | `input(monthly_tracked_revenue) > input(free_mtr_limit)` |
| `monthly_cost` | `if(ref(exceeds_free_tier), input(monthly_tracked_revenue) * input(paid_rate), 0 [usd])` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- At $2,500 in monthly tracked revenue the modeled fee is zero.
- At $2,600 in monthly tracked revenue the modeled fee is $26 at the default 1% rate.

## Provider sources

- <https://www.revenuecat.com/pricing>
- <https://www.revenuecat.com/docs/welcome/set-up-revenuecat/account-management>
