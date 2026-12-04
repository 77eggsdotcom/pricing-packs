# @77eggs/polar-payments

Polar Merchant of Record fees in USD for Starter, Pro, Growth, Scale, and grandfathered Early Member accounts. Includes the international card surcharge and the Early Member subscription surcharge. Excludes payout, dispute, currency conversion, and tax amounts.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:6dd34fc5a94b282d431359603aa06eeecbacb75419694816da5b308a3fa182f5`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `base_cost` | `1 [one]`, `20 [usd]`, `2 [one]`, `100 [usd]`, `3 [one]`, `400 [usd]`, `4 [one]` |
| `transaction_cost` | `1 [one]`, `0.038 [one]`, `2 [one]`, `0.036 [one]`, `3 [one]`, `0.034 [one]`, `4 [one]`, `0.04 [one]`, `0.05 [one]`, `0.4 [usd_per_transaction]`, `0.35 [usd_per_transaction]`, `0.3 [usd_per_transaction]`, `0.5 [usd_per_transaction]`, `0.005 [one]` |
| `international_cost` | `0.015 [one]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `plan_tier` | `one` | `0` | 0 | 4 | 0 for Starter, 1 for Pro, 2 for Growth, 3 for Scale, or 4 for grandfathered Early Member pricing. |
| `gross_revenue` | `usd` | `0` | 0 | — | USD gross checkout revenue subject to Polar transaction fees in the modeled month. |
| `transaction_count` | `transaction` | `0` | 0 | — | Monthly count of payments charged the per-transaction fee. |
| `international_revenue` | `usd` | `0` | 0 | — | USD gross payment revenue from non-US cards. Amounts are capped at gross payment revenue. |
| `legacy_subscription_revenue` | `usd` | `0` | 0 | — | USD subscription revenue used for the Early Member surcharge. Amounts are capped at gross payment revenue. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `base_cost` | `if(input(plan_tier) = 1 [one], 20 [usd], if(input(plan_tier) = 2 [one], 100 [usd], if(input(plan_tier) = 3 [one], 400 [usd], if(input(plan_tier) = 4 [one], 0 [usd], 0 [usd]))))` |
| `transaction_cost` | `input(gross_revenue) * if(input(plan_tier) = 1 [one], 0.038 [one], if(input(plan_tier) = 2 [one], 0.036 [one], if(input(plan_tier) = 3 [one], 0.034 [one], if(input(plan_tier) = 4 [one], 0.04 [one], 0.05 [one])))) + input(transaction_count) * if(input(plan_tier) = 1 [one], 0.4 [usd_per_transaction], if(input(plan_tier) = 2 [one], 0.35 [usd_per_transaction], if(input(plan_tier) = 3 [one], 0.3 [usd_per_transaction], if(input(plan_tier) = 4 [one], 0.4 [usd_per_transaction], 0.5 [usd_per_transaction])))) + if(input(plan_tier) = 4 [one], min(input(legacy_subscription_revenue), input(gross_revenue)) * 0.005 [one], 0 [usd])` |
| `international_cost` | `min(input(international_revenue), input(gross_revenue)) * 0.015 [one]` |
| `monthly_cost` | `ref(base_cost) + ref(transaction_cost) + ref(international_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `base_cost` | `base_cost` | quantity | `usd` |
| `transaction_cost` | `transaction_cost` | quantity | `usd` |
| `international_cost` | `international_cost` | quantity | `usd` |

## Conformance cases in the package

- Starter charges 5% plus $0.50 per payment with no monthly base charge.
- Pro, Growth and Scale each combine a monthly plan fee with their lower per-payment rate.
- International card volume adds 1.5% on all tiers. Subscription volume adds 0.5% on Early Member only.

## Provider sources

- <https://polar.sh/resources/pricing>
- <https://polar.sh/blog/introducing-polar-plans>
