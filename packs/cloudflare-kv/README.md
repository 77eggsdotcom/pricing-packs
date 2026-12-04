# @77eggs/cloudflare-kv

Monthly USD estimate for account-level Workers KV reads, writes, deletes, list requests, stored data, and namespaces. Daily Free limits use the supplied peaks, and billed GB-month approximates Free stored GB. Workers subscription, per-key capacity limits, taxes, and negotiated pricing are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:6505113a57499fb9a015f19396e2c815c243f182a176f88128fa7277049dfbb3`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `monthly_cost` | `1 [one]`, `10000000 [operation]`, `1000000 [operation]`, `0.5 [usd]`, `5 [usd]`, `1 [gb_month]`, `1000 [namespace]`, `1 [namespace]`, `0.1 [usd]` |
| `exceeds_free_tier` | `100000 [operation]`, `1000 [operation]`, `1 [gb_month]`, `1000 [namespace]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `workers_paid_plan` | `one` | `1` | 0 | 1 | Set to 0 for Workers Free or 1 for Workers Paid. Bind the same account plan across Workers services. |
| `kv_reads` | `operation` | `0` | 0 | — | Monthly billable keys read, including individual keys in bulk requests. |
| `kv_writes` | `operation` | `0` | 0 | — | Monthly billable keys written. |
| `kv_deletes` | `operation` | `0` | 0 | — | Monthly billable keys deleted. |
| `kv_lists` | `operation` | `0` | 0 | — | Monthly billable list requests. |
| `kv_storage_gb` | `gb_month` | `0` | 0 | — | Account-level stored data in GB-month. |
| `kv_namespaces` | `namespace` | `1` | 0 | — | Number of namespaces held for the billing month. |
| `peak_daily_reads` | `operation` | `0` | 0 | — | Highest UTC-day key-read total in the month. |
| `peak_daily_writes` | `operation` | `0` | 0 | — | Highest UTC-day key-write total in the month. |
| `peak_daily_deletes` | `operation` | `0` | 0 | — | Highest UTC-day key-deletion total in the month. |
| `peak_daily_lists` | `operation` | `0` | 0 | — | Highest UTC-day list-request total in the month. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `monthly_cost` | `if(input(workers_paid_plan) = 1 [one], max(0 [operation], input(kv_reads) - 10000000 [operation]) / 1000000 [operation] * 0.5 [usd] + max(0 [operation], input(kv_writes) - 1000000 [operation]) / 1000000 [operation] * 5 [usd] + max(0 [operation], input(kv_deletes) - 1000000 [operation]) / 1000000 [operation] * 5 [usd] + max(0 [operation], input(kv_lists) - 1000000 [operation]) / 1000000 [operation] * 5 [usd] + max(0 [gb_month], input(kv_storage_gb) - 1 [gb_month]) / 1 [gb_month] * 0.5 [usd] + max(0 [namespace], input(kv_namespaces) - 1000 [namespace]) / 1 [namespace] * 0.1 [usd], 0 [usd])` |
| `exceeds_free_tier` | `input(peak_daily_reads) > 100000 [operation] OR input(peak_daily_writes) > 1000 [operation] OR input(peak_daily_deletes) > 1000 [operation] OR input(peak_daily_lists) > 1000 [operation] OR input(kv_storage_gb) > 1 [gb_month] OR input(kv_namespaces) > 1000 [namespace]` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- Each KV operation type, storage, and namespace count receives its own Paid allowance.
- Each daily Free operation limit is checked against its own peak, along with storage and namespace count.
- The pack adds no subscription charge and incurs no overage charges on Free.

## Provider sources

- <https://developers.cloudflare.com/kv/platform/pricing/>
