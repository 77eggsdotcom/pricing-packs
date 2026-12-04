# @77eggs/upstash-redis

Monthly USD estimate for the Upstash Redis Free or Pay as You Go plan. PAYG charges commands and storage from the first unit and applies bandwidth and database allowances once to the modeled billing pool. Free flags usage outside its limits without a modeled surcharge. Fixed plans, read replicas, backups, and optional services are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:07540b05aa7764f55b91588e80d4a3ca6c07286420020354175b5c186d22f566`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `command_cost` | `1 [one]`, `100000 [command]`, `0.2 [usd]` |
| `storage_cost` | `1 [one]`, `1 [gb_month]`, `0.25 [usd]` |
| `exceeds_free_tier` | `500000 [command]`, `0.25 [gb_month]`, `10 [gb]`, `1 [database]` |
| `monthly_cost` | `1 [one]`, `200 [gb]`, `1 [gb]`, `0.03 [usd]`, `10 [database]`, `1 [database]`, `0.5 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `plan_tier` | `one` | `1` | 0 | 1 | Select 0 for Free or 1 for Pay as You Go. |
| `monthly_commands` | `command` | `0` | 0 | — | Monthly commands metered by Upstash. |
| `storage_gb` | `gb_month` | `0` | 0 | — | Monthly Redis storage in GB-month. |
| `bandwidth_gb` | `gb` | `0` | 0 | — | Monthly metered data transfer in GB. |
| `database_count` | `database` | `1` | 0 | — | Number of Redis databases billed in the account. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `command_cost` | `if(input(plan_tier) = 1 [one], input(monthly_commands) / 100000 [command] * 0.2 [usd], 0 [usd])` |
| `storage_cost` | `if(input(plan_tier) = 1 [one], input(storage_gb) / 1 [gb_month] * 0.25 [usd], 0 [usd])` |
| `exceeds_free_tier` | `input(monthly_commands) > 500000 [command] OR input(storage_gb) > 0.25 [gb_month] OR input(bandwidth_gb) > 10 [gb] OR input(database_count) > 1 [database]` |
| `monthly_cost` | `ref(command_cost) + ref(storage_cost) + if(input(plan_tier) = 1 [one], max(0 [gb], input(bandwidth_gb) - 200 [gb]) / 1 [gb] * 0.03 [usd], 0 [usd]) + if(input(plan_tier) = 1 [one], max(0 [database], input(database_count) - 10 [database]) / 1 [database] * 0.5 [usd], 0 [usd])` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `command_cost` | `command_cost` | quantity | `usd` |
| `storage_cost` | `storage_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- Free covers 500,000 commands, 0.25 GB of storage, 10 GB of bandwidth, and one database.
- On PAYG, 100,000 commands cost $0.20 with no free command grant.
- PAYG includes 200 GB of bandwidth and ten databases each month.

## Provider sources

- <https://upstash.com/pricing/redis>
