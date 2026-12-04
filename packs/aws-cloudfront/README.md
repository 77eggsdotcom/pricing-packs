# @77eggs/aws-cloudfront

Monthly USD cost for one CloudFront distribution serving US viewers on pay-as-you-go or flat-rate Pro or Business. Flat tiers include WAF features and have a modeled 50 TB egress allowance with no metered surcharge. The allowance output identifies scenarios that exceed this volume. Origin charges, flat-plan request eligibility, and bundled credits are outside this estimate.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:1e905658c32660e44e3ddd1c3f82ef2b291eb08068caccd1b55225e6e8d47837`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `egress_cost` | `1 [one]`, `2 [one]`, `1024 [gib]`, `10240 [gib]`, `1 [gib]`, `0.085 [usd]`, `51200 [gib]`, `0.08 [usd]`, `153600 [gib]`, `0.06 [usd]`, `0.04 [usd]` |
| `request_cost` | `1 [one]`, `2 [one]`, `10000000 [request]`, `1000000 [request]`, `1 [usd]` |
| `monthly_cost` | `1 [one]`, `15 [usd]`, `2 [one]`, `200 [usd]` |
| `exceeds_flat_plan_egress_allowance` | `1 [one]`, `2 [one]`, `51200 [gib]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `plan_tier` | `one` | `0` | 0 | 2 | Select 0 for pay-as-you-go, 1 for flat-rate Pro, or 2 for flat-rate Business. |
| `egress_gb` | `gib` | `0` | 0 | — | Monthly transfer to viewers in binary GB, with 1,024 GB per TB. |
| `https_requests` | `request` | `0` | 0 | — | Monthly HTTPS requests to this distribution. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `egress_cost` | `if(input(plan_tier) = 1 [one] OR input(plan_tier) = 2 [one], 0 [usd], max(0 [gib], min(max(0 [gib], input(egress_gb) - 1024 [gib]), 10240 [gib]) - 0 [gib]) / 1 [gib] * 0.085 [usd] + max(0 [gib], min(max(0 [gib], input(egress_gb) - 1024 [gib]), 51200 [gib]) - 10240 [gib]) / 1 [gib] * 0.08 [usd] + max(0 [gib], min(max(0 [gib], input(egress_gb) - 1024 [gib]), 153600 [gib]) - 51200 [gib]) / 1 [gib] * 0.06 [usd] + max(0 [gib], max(0 [gib], input(egress_gb) - 1024 [gib]) - 153600 [gib]) / 1 [gib] * 0.04 [usd])` |
| `request_cost` | `if(input(plan_tier) = 1 [one] OR input(plan_tier) = 2 [one], 0 [usd], max(0 [request], input(https_requests) - 10000000 [request]) / 1000000 [request] * 1 [usd])` |
| `monthly_cost` | `if(input(plan_tier) = 1 [one], 15 [usd], if(input(plan_tier) = 2 [one], 200 [usd], ref(egress_cost) + ref(request_cost)))` |
| `exceeds_flat_plan_egress_allowance` | `(input(plan_tier) = 1 [one] OR input(plan_tier) = 2 [one]) AND input(egress_gb) > 51200 [gib]` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `egress_cost` | `egress_cost` | quantity | `usd` |
| `request_cost` | `request_cost` | quantity | `usd` |
| `exceeds_flat_plan_egress_allowance` | `exceeds_flat_plan_egress_allowance` | boolean | `one` |

## Conformance cases in the package

- Pay-as-you-go includes 1,024 GB of egress and 10 million HTTPS requests each month.
- Pro and Business are fixed at $15 and $200 per month. More than 50 TB of egress flags the flat plan allowance.

## Provider sources

- <https://aws.amazon.com/cloudfront/pricing/>
- <https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/>
