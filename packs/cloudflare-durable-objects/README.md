# @77eggs/cloudflare-durable-objects

Monthly USD estimate for SQLite-backed Durable Objects on one account. Paid compute overages round to whole million-unit blocks. The Free check uses peak daily requests and duration, and billed GB-month approximates Free stored GB. Free SQLite row quotas, legacy key-value storage, Workers subscription, taxes, and negotiated pricing are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:0e424fa25e58c85443758623c3f1e6007428f81056387ca64dbaa2c0c5db2c3d`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `compute_cost` | `1 [one]`, `1000000 [request]`, `0.15 [usd]`, `400000 [gb_second]`, `1000000 [gb_second]`, `12.5 [usd]` |
| `storage_cost` | `1 [one]`, `25000000000 [row]`, `1000000 [row]`, `0.001 [usd]`, `50000000 [row]`, `1 [usd]`, `5 [gb_month]`, `1 [gb_month]`, `0.2 [usd]` |
| `exceeds_free_tier` | `100000 [request]`, `13000 [gb_second]`, `5 [gb_month]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `workers_paid_plan` | `one` | `1` | 0 | 1 | Set to 0 for Workers Free or 1 for Workers Paid. Bind the same account plan across Workers services. |
| `do_requests` | `request` | `0` | 0 | — | Monthly metered requests, including relevant HTTP, RPC, alarm, and WebSocket events. |
| `do_duration_gb_s` | `gb_second` | `0` | 0 | — | Monthly billable GB-seconds based on allocated memory and non-hibernating wall-clock time. |
| `do_rows_read` | `row` | `0` | 0 | — | Monthly billed SQLite row reads. |
| `do_rows_written` | `row` | `0` | 0 | — | Monthly billed SQLite row writes. |
| `do_storage_gb` | `gb_month` | `0` | 0 | — | Account-level SQLite storage in billed GB-month. |
| `peak_daily_requests` | `request` | `0` | 0 | — | Highest UTC-day metered request total in the month. |
| `peak_daily_duration_gb_s` | `gb_second` | `0` | 0 | — | Highest UTC-day metered GB-second total in the month. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `compute_cost` | `if(input(workers_paid_plan) = 1 [one], ceil(max(0 [request], input(do_requests) - 1000000 [request]) / 1000000 [request]) * 0.15 [usd] + ceil(max(0 [gb_second], input(do_duration_gb_s) - 400000 [gb_second]) / 1000000 [gb_second]) * 12.5 [usd], 0 [usd])` |
| `storage_cost` | `if(input(workers_paid_plan) = 1 [one], max(0 [row], input(do_rows_read) - 25000000000 [row]) / 1000000 [row] * 0.001 [usd] + max(0 [row], input(do_rows_written) - 50000000 [row]) / 1000000 [row] * 1 [usd] + max(0 [gb_month], input(do_storage_gb) - 5 [gb_month]) / 1 [gb_month] * 0.2 [usd], 0 [usd])` |
| `monthly_cost` | `ref(compute_cost) + ref(storage_cost)` |
| `exceeds_free_tier` | `input(peak_daily_requests) > 100000 [request] OR input(peak_daily_duration_gb_s) > 13000 [gb_second] OR input(do_storage_gb) > 5 [gb_month]` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `compute_cost` | `compute_cost` | quantity | `usd` |
| `storage_cost` | `storage_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- Paid compute and SQLite meters cost zero at their included allowances.
- Excess requests and duration round up independently to whole million-unit blocks.
- Peak requests, duration, and modeled storage above the Free limits are flagged.

## Provider sources

- <https://developers.cloudflare.com/durable-objects/platform/pricing/>
