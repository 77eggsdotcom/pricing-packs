# @77eggs/neon-postgres

Monthly USD estimate for one Neon Postgres project on Free or Launch. Launch meters compute, database and retained history storage, additional branches, and egress above its included transfer. Free flags excess compute, database storage, egress, and branches above the included branch count. Restore-window eligibility, other plans, and custom pricing are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:6275040c0f1f875e5971099bb325f4cbbd1b42a447be6fc91b628e8113fd7fa6`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `compute_cost` | `1 [one]`, `1 [cu_hour]`, `0.106 [usd]` |
| `storage_cost` | `1 [one]`, `1 [gb_month]`, `0.35 [usd]`, `0.2 [usd]` |
| `exceeds_free_tier` | `100 [cu_hour]`, `0.5 [gb_month]`, `5 [gb]` |
| `monthly_cost` | `1 [one]`, `1 [branch]`, `1.5 [usd]`, `500 [gb]`, `1 [gb]`, `0.09 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `plan_tier` | `one` | `1` | 0 | 1 | Select 0 for Free or 1 for usage-based Launch. |
| `cu_hours` | `cu_hour` | `0` | 0 | — | Monthly billed CU-hours summed across the project. |
| `storage_gb` | `gb_month` | `0` | 0 | — | Monthly database storage in GB-month. |
| `history_gb` | `gb_month` | `0` | 0 | — | Monthly retained change history in GB-month. |
| `extra_branches` | `branch` | `0` | 0 | — | Monthly billable branch equivalents beyond the included branch allowance. |
| `egress_gb` | `gb` | `0` | 0 | — | Monthly billed public network egress in GB. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `compute_cost` | `if(input(plan_tier) = 1 [one], input(cu_hours) / 1 [cu_hour] * 0.106 [usd], 0 [usd])` |
| `storage_cost` | `if(input(plan_tier) = 1 [one], input(storage_gb) / 1 [gb_month] * 0.35 [usd] + input(history_gb) / 1 [gb_month] * 0.2 [usd], 0 [usd])` |
| `exceeds_free_tier` | `input(cu_hours) > 100 [cu_hour] OR input(storage_gb) > 0.5 [gb_month] OR input(egress_gb) > 5 [gb] OR input(extra_branches) > 0 [branch]` |
| `monthly_cost` | `ref(compute_cost) + ref(storage_cost) + if(input(plan_tier) = 1 [one], input(extra_branches) / 1 [branch] * 1.5 [usd], 0 [usd]) + if(input(plan_tier) = 1 [one], max(0 [gb], input(egress_gb) - 500 [gb]) / 1 [gb] * 0.09 [usd], 0 [usd])` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `compute_cost` | `compute_cost` | quantity | `usd` |
| `storage_cost` | `storage_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- Launch has no modeled charge at zero usage.
- The first 500 GB of Launch egress is included. Each additional GB costs $0.09.
- Free reports an exceeded quota above 100 CU-hours, 0.5 GB of storage, 5 GB of egress, or with extra branches.

## Provider sources

- <https://neon.com/pricing>
