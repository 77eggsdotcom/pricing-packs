# @77eggs/cloudflare-d1

Monthly USD estimate for D1 rows read and written, database storage, and database count on one account. Daily Free limits use the supplied peaks, and billed GB-month approximates Free stored GB. Workers subscription, per-database capacity limits, taxes, and negotiated pricing are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:e61f49abef74f602a07f8c1d3640e99de2e8f5d63a8eb40014d601870647913c`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `monthly_cost` | `1 [one]`, `25000000000 [row]`, `1000000 [row]`, `0.001 [usd]`, `50000000 [row]`, `1 [usd]`, `5 [gb_month]`, `1 [gb_month]`, `0.75 [usd]`, `100000 [database]`, `1 [database]`, `0.1 [usd]` |
| `exceeds_free_tier` | `5000000 [row]`, `100000 [row]`, `5 [gb_month]`, `10 [database]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `workers_paid_plan` | `one` | `1` | 0 | 1 | Set to 0 for Workers Free or 1 for Workers Paid. Bind the same account plan across Workers services. |
| `d1_rows_read` | `row` | `0` | 0 | — | Monthly rows scanned, including index scans billed by D1. |
| `d1_rows_written` | `row` | `0` | 0 | — | Monthly billable row writes, including affected indexes. |
| `d1_storage_gb` | `gb_month` | `0` | 0 | — | Account-level storage in GB-month. |
| `d1_databases` | `database` | `1` | 0 | — | Number of databases held for the billing month, including empty databases. |
| `peak_daily_reads` | `row` | `0` | 0 | — | Highest UTC-day row-read total in the month. |
| `peak_daily_writes` | `row` | `0` | 0 | — | Highest UTC-day row-write total in the month. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `monthly_cost` | `if(input(workers_paid_plan) = 1 [one], max(0 [row], input(d1_rows_read) - 25000000000 [row]) / 1000000 [row] * 0.001 [usd] + max(0 [row], input(d1_rows_written) - 50000000 [row]) / 1000000 [row] * 1 [usd] + max(0 [gb_month], input(d1_storage_gb) - 5 [gb_month]) / 1 [gb_month] * 0.75 [usd] + max(0 [database], input(d1_databases) - 100000 [database]) / 1 [database] * 0.1 [usd], 0 [usd])` |
| `exceeds_free_tier` | `input(peak_daily_reads) > 5000000 [row] OR input(peak_daily_writes) > 100000 [row] OR input(d1_storage_gb) > 5 [gb_month] OR input(d1_databases) > 10 [database]` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- Workers Paid has zero incremental D1 cost at the included usage and database counts.
- Each paid meter charges its own overage, including each database above 100,000.
- A Free account over its daily row, storage, or database quota is flagged and incurs no modeled D1 overage.

## Provider sources

- <https://developers.cloudflare.com/d1/platform/pricing/>
