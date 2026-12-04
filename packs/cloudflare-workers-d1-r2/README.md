# @77eggs/cloudflare-workers-d1-r2

Monthly USD estimate for one Workers Paid account with D1, R2 Standard, SQLite-backed Durable Objects, Queue operations, and Cloudflare Observability logs and traces. Use account-wide usage to apply each allowance and the $5 subscription once. R2 rounds excess usage to whole billing blocks. The estimate prorates Durable Object compute overages, which Cloudflare bills in whole blocks. Resource-count surcharges, R2 Infrequent Access, taxes, and negotiated pricing are outside this estimate.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:685476eb1ca68c2c5c7ed8a9b2f45e56c2f216ed6f65da0efd526dd23721b9d4`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `workers_cost` | `5 [usd]`, `10000000 [request]`, `1000000 [request]`, `0.3 [usd]`, `30000000 [cpu_ms]`, `1000000 [cpu_ms]`, `0.02 [usd]` |
| `d1_cost` | `25000000000 [row]`, `1000000 [row]`, `0.001 [usd]`, `50000000 [row]`, `1 [usd]`, `5 [gb_month]`, `1 [gb_month]`, `0.75 [usd]` |
| `r2_cost` | `1000000 [operation]`, `4.5 [usd]`, `10000000 [operation]`, `0.36 [usd]`, `10 [gb_month]`, `1 [gb_month]`, `0.015 [usd]` |
| `durable_objects_cost` | `1000000 [request]`, `0.15 [usd]`, `400000 [gb_second]`, `1000000 [gb_second]`, `12.5 [usd]`, `25000000000 [row]`, `1000000 [row]`, `0.001 [usd]`, `50000000 [row]`, `1 [usd]`, `5 [gb_month]`, `1 [gb_month]`, `0.2 [usd]` |
| `queues_cost` | `1000000 [operation]`, `0.4 [usd]` |
| `observability_cost` | `50 [gb]`, `1 [gb]`, `0.25 [usd]`, `10 [gb_month]`, `1 [gb_month]`, `0.1 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `monthly_requests` | `request` | `0` | 0 | — | Monthly billable Worker invocations. Exclude requests served solely by static assets. |
| `cpu_ms` | `cpu_ms` | `0` | 0 | — | Monthly billable CPU milliseconds used by Workers. |
| `d1_rows_read` | `row` | `0` | 0 | — | Monthly rows scanned by D1 queries, including rows read from indexes. |
| `d1_rows_written` | `row` | `0` | 0 | — | Monthly billable row writes, including writes to affected indexes. |
| `d1_storage_gb` | `gb_month` | `0` | 0 | — | D1 storage in billed GB-month across all databases in the account. |
| `r2_class_a_operations` | `operation` | `0` | 0 | — | Monthly billed Class A operations, such as object writes and listings. |
| `r2_class_b_operations` | `operation` | `0` | 0 | — | Monthly billed Class B operations, such as object reads. |
| `storage_gb` | `gb_month` | `0` | 0 | — | R2 Standard GB-month, calculated from the average of daily peak storage. |
| `do_requests` | `request` | `0` | 0 | — | Monthly billable Durable Object requests across HTTP, RPC, alarms, and metered WebSocket messages. |
| `do_duration_gb_s` | `gb_second` | `0` | 0 | — | Monthly metered GB-seconds based on allocated memory and billable wall-clock time. |
| `do_rows_read` | `row` | `0` | 0 | — | Monthly billable SQLite rows read across Durable Objects. |
| `do_rows_written` | `row` | `0` | 0 | — | Monthly billable SQLite rows written across Durable Objects. |
| `do_storage_gb` | `gb_month` | `0` | 0 | — | Monthly SQLite storage across Durable Objects in billed GB-month. |
| `queues_operations` | `operation` | `0` | 0 | — | Monthly billed writes, reads, and deletes across queues, including retries and any extra operations for larger messages. |
| `observability_ingested_gb` | `gb` | `0` | 0 | — | Monthly ingested Workers Logs and Traces in GB. Include other datasets that share the account allowance. |
| `observability_storage_gb` | `gb_month` | `0` | 0 | — | Monthly retained Observability data in billed GB-month across datasets that share the account allowance. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `workers_cost` | `5 [usd] + max(0 [request], input(monthly_requests) - 10000000 [request]) / 1000000 [request] * 0.3 [usd] + max(0 [cpu_ms], input(cpu_ms) - 30000000 [cpu_ms]) / 1000000 [cpu_ms] * 0.02 [usd]` |
| `d1_cost` | `max(0 [row], input(d1_rows_read) - 25000000000 [row]) / 1000000 [row] * 0.001 [usd] + max(0 [row], input(d1_rows_written) - 50000000 [row]) / 1000000 [row] * 1 [usd] + max(0 [gb_month], input(d1_storage_gb) - 5 [gb_month]) / 1 [gb_month] * 0.75 [usd]` |
| `r2_cost` | `ceil(max(0 [operation], input(r2_class_a_operations) - 1000000 [operation]) / 1000000 [operation]) * 4.5 [usd] + ceil(max(0 [operation], input(r2_class_b_operations) - 10000000 [operation]) / 1000000 [operation]) * 0.36 [usd] + ceil(max(0 [gb_month], input(storage_gb) - 10 [gb_month]) / 1 [gb_month]) * 0.015 [usd]` |
| `durable_objects_cost` | `max(0 [request], input(do_requests) - 1000000 [request]) / 1000000 [request] * 0.15 [usd] + max(0 [gb_second], input(do_duration_gb_s) - 400000 [gb_second]) / 1000000 [gb_second] * 12.5 [usd] + max(0 [row], input(do_rows_read) - 25000000000 [row]) / 1000000 [row] * 0.001 [usd] + max(0 [row], input(do_rows_written) - 50000000 [row]) / 1000000 [row] * 1 [usd] + max(0 [gb_month], input(do_storage_gb) - 5 [gb_month]) / 1 [gb_month] * 0.2 [usd]` |
| `queues_cost` | `max(0 [operation], input(queues_operations) - 1000000 [operation]) / 1000000 [operation] * 0.4 [usd]` |
| `observability_cost` | `max(0 [gb], input(observability_ingested_gb) - 50 [gb]) / 1 [gb] * 0.25 [usd] + max(0 [gb_month], input(observability_storage_gb) - 10 [gb_month]) / 1 [gb_month] * 0.1 [usd]` |
| `monthly_cost` | `ref(workers_cost) + ref(d1_cost) + ref(r2_cost) + ref(durable_objects_cost) + ref(queues_cost) + ref(observability_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `workers_cost` | `workers_cost` | quantity | `usd` |
| `d1_cost` | `d1_cost` | quantity | `usd` |
| `r2_cost` | `r2_cost` | quantity | `usd` |
| `durable_objects_cost` | `durable_objects_cost` | quantity | `usd` |
| `queues_cost` | `queues_cost` | quantity | `usd` |
| `observability_cost` | `observability_cost` | quantity | `usd` |

## Conformance cases in the package

- The Workers Paid base is $5 at zero usage and at the included allowance boundaries.
- Workers, D1, SQLite-backed Durable Objects, Queue operations, and Observability overages are prorated at their respective rates.
- A fraction of the first paid R2 billing block incurs the full block price.
- The total adds each product subtotal once. Zero usage on the new meters preserves the Workers, D1, and R2 estimate.

## Provider sources

- <https://developers.cloudflare.com/workers/platform/pricing/>
- <https://developers.cloudflare.com/durable-objects/platform/pricing/>
- <https://developers.cloudflare.com/d1/platform/pricing/>
- <https://developers.cloudflare.com/r2/pricing/>
- <https://developers.cloudflare.com/queues/platform/pricing/>
- <https://developers.cloudflare.com/workers/observability/logs/workers-logs/#pricing>
- <https://developers.cloudflare.com/observability/pricing/>
