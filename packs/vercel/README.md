# @77eggs/vercel

Monthly USD estimate for one Vercel Hobby or Pro team at the catalog rates. Pro applies its modeled $20 usage credit per deploying seat to overages only. Hobby reports whether usage exceeds its modeled limits and has no usage charges. Fast origin transfer, other product meters, regional premiums, add-ons, and taxes are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:facb34074f05f4e6594fd157cca00e07bcf7fce47b897008a7a40f62d8ca5f97`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `seat_cost` | `1 [one]`, `1 [seat]`, `20 [usd]` |
| `usage_overage_cost` | `1 [one]`, `1000 [gb]`, `1 [gb]`, `0.15 [usd]`, `10000000 [request]`, `1000000 [request]`, `2 [usd]`, `4 [cpu_hour]`, `1 [cpu_hour]`, `0.128 [usd]`, `360 [gb_hour]`, `1 [gb_hour]`, `0.0106 [usd]`, `0.6 [usd]` |
| `exceeds_hobby_tier` | `100 [gb]`, `1000000 [request]`, `4 [cpu_hour]`, `360 [gb_hour]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `plan_tier` | `one` | `1` | 0 | 1 | Select 0 for Hobby or 1 for Pro. |
| `team_seats` | `seat` | `1` | 0 | — | Number of seats charged monthly and earning modeled usage credit on Pro. |
| `fast_data_transfer_gb` | `gb` | `0` | 0 | — | Monthly data transfer to end users in GB. |
| `edge_requests` | `request` | `0` | 0 | — | Monthly metered requests reaching the edge network. |
| `fluid_active_cpu_hours` | `cpu_hour` | `0` | 0 | — | Monthly active CPU hours used by Fluid compute functions. |
| `fluid_memory_gb_hours` | `gb_hour` | `0` | 0 | — | Monthly provisioned function memory in GB-hours. |
| `function_invocations` | `request` | `0` | 0 | — | Monthly metered function invocations. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `seat_cost` | `if(input(plan_tier) = 1 [one], input(team_seats) / 1 [seat] * 20 [usd], 0 [usd])` |
| `usage_overage_cost` | `if(input(plan_tier) = 1 [one], max(0 [usd], max(0 [gb], input(fast_data_transfer_gb) - 1000 [gb]) / 1 [gb] * 0.15 [usd] + max(0 [request], input(edge_requests) - 10000000 [request]) / 1000000 [request] * 2 [usd] + max(0 [cpu_hour], input(fluid_active_cpu_hours) - 4 [cpu_hour]) / 1 [cpu_hour] * 0.128 [usd] + max(0 [gb_hour], input(fluid_memory_gb_hours) - 360 [gb_hour]) / 1 [gb_hour] * 0.0106 [usd] + max(0 [request], input(function_invocations) - 1000000 [request]) / 1000000 [request] * 0.6 [usd] - ref(seat_cost)), 0 [usd])` |
| `exceeds_hobby_tier` | `input(fast_data_transfer_gb) > 100 [gb] OR input(edge_requests) > 1000000 [request] OR input(fluid_active_cpu_hours) > 4 [cpu_hour] OR input(fluid_memory_gb_hours) > 360 [gb_hour] OR input(function_invocations) > 1000000 [request]` |
| `monthly_cost` | `ref(seat_cost) + ref(usage_overage_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `seat_cost` | `seat_cost` | quantity | `usd` |
| `usage_overage_cost` | `usage_overage_cost` | quantity | `usd` |
| `exceeds_hobby_tier` | `exceeds_hobby_tier` | boolean | `one` |

## Conformance cases in the package

- Two Pro seats cost $40 and cover up to $40 of modeled usage overages each month.
- Once the credit is exhausted, only excess usage charges are added to the seat bill.
- Hobby has no modeled charge and flags usage above its transfer, request, and function limits.

## Provider sources

- <https://vercel.com/docs/plans/hobby>
- <https://vercel.com/docs/plans/pro-plan>
- <https://vercel.com/docs/functions/usage-and-pricing>
