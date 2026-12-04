# @77eggs/turso-sqlite

Monthly USD estimate for one Turso Free, Developer, or Scaler account using the catalog plans. Paid usage above the selected row and storage allowances incurs overages. The selected database count limit is reported separately because the model has no per-database overage price. Transfer, backups, and custom plan terms are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:9bae3d3eb5d751efc85409bb305fa62b08e8e1c171cbf8db42106c7074bcb91e`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `base_cost` | `1 [one]`, `4.99 [usd]`, `2 [one]`, `24.92 [usd]` |
| `overage_cost` | `1 [one]`, `2 [one]`, `2500000000 [row]`, `100000000000 [row]`, `500000000 [row]`, `1000000 [row]`, `0.001 [usd]`, `25000000 [row]`, `100000000 [row]`, `10000000 [row]`, `1 [usd]`, `9 [gb_month]`, `24 [gb_month]`, `5 [gb_month]`, `1 [gb_month]`, `0.75 [usd]` |
| `exceeds_free_tier` | `500000000 [row]`, `10000000 [row]`, `5 [gb_month]`, `500 [database]` |
| `exceeds_database_limit` | `1 [one]`, `1000 [database]`, `2 [one]`, `10000 [database]`, `500 [database]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `plan_tier` | `one` | `0` | 0 | 2 | Select 0 for Free, 1 for Developer, or 2 for Scaler. |
| `rows_read` | `row` | `0` | 0 | — | Monthly metered rows read across the account. |
| `rows_written` | `row` | `0` | 0 | — | Monthly metered rows written across the account. |
| `storage_gb` | `gb_month` | `0` | 0 | — | Monthly billed database storage in GB-month. |
| `database_count` | `database` | `1` | 0 | — | Total databases in the modeled account. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `base_cost` | `if(input(plan_tier) = 1 [one], 4.99 [usd], if(input(plan_tier) = 2 [one], 24.92 [usd], 0 [usd]))` |
| `overage_cost` | `if(input(plan_tier) = 1 [one] OR input(plan_tier) = 2 [one], max(0 [row], input(rows_read) - if(input(plan_tier) = 1 [one], 2500000000 [row], if(input(plan_tier) = 2 [one], 100000000000 [row], 500000000 [row]))) / 1000000 [row] * 0.001 [usd] + max(0 [row], input(rows_written) - if(input(plan_tier) = 1 [one], 25000000 [row], if(input(plan_tier) = 2 [one], 100000000 [row], 10000000 [row]))) / 1000000 [row] * 1 [usd] + max(0 [gb_month], input(storage_gb) - if(input(plan_tier) = 1 [one], 9 [gb_month], if(input(plan_tier) = 2 [one], 24 [gb_month], 5 [gb_month]))) / 1 [gb_month] * 0.75 [usd], 0 [usd])` |
| `exceeds_free_tier` | `input(rows_read) > 500000000 [row] OR input(rows_written) > 10000000 [row] OR input(storage_gb) > 5 [gb_month] OR input(database_count) > 500 [database]` |
| `exceeds_database_limit` | `input(database_count) > if(input(plan_tier) = 1 [one], 1000 [database], if(input(plan_tier) = 2 [one], 10000 [database], 500 [database]))` |
| `monthly_cost` | `ref(base_cost) + ref(overage_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `base_cost` | `base_cost` | quantity | `usd` |
| `overage_cost` | `overage_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |
| `exceeds_database_limit` | `exceeds_database_limit` | boolean | `one` |

## Conformance cases in the package

- Free usage is $0 and is flagged if it exceeds its row, storage, or database limits.
- At its included row and storage allowances, Developer costs $4.99 and Scaler costs $24.92.
- The database count limit can be exceeded without a modeled dollar charge.

## Provider sources

- <https://turso.tech/pricing>
