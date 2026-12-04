# @77eggs/cloudflare-workers

Monthly USD estimate for one Workers account, including the Workers Paid subscription and metered request and CPU usage. The Free check uses peak daily requests, peak CPU per invocation, and a 30-day request allowance. Enter usage subject to the Workers meters. Other Cloudflare products, taxes, and negotiated pricing are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:7f0c2984d7d488978b163485b9465849c79c5c60525e32c170ca8fc1df41795a`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `base_cost` | `1 [one]`, `5 [usd]` |
| `overage_cost` | `1 [one]`, `10000000 [request]`, `1000000 [request]`, `0.3 [usd]`, `30000000 [cpu_ms]`, `1000000 [cpu_ms]`, `0.02 [usd]` |
| `exceeds_free_tier` | `3000000 [request]`, `100000 [request]`, `10 [cpu_ms]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `workers_paid_plan` | `one` | `1` | 0 | 1 | Set to 0 for Workers Free or 1 for Workers Paid. Bind the same account plan across Workers services. |
| `monthly_requests` | `request` | `0` | 0 | — | Monthly invocations metered as Workers requests. Exclude static asset requests that are exempt from the meter. |
| `cpu_ms` | `cpu_ms` | `0` | 0 | — | Monthly billable CPU milliseconds. |
| `peak_daily_requests` | `request` | `0` | 0 | — | Highest UTC-day request total in the month. Supply this to check the Free daily cap. |
| `peak_cpu_ms_per_request` | `cpu_ms` | `0` | 0 | — | Highest CPU milliseconds used by any single invocation in the month. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `base_cost` | `if(input(workers_paid_plan) = 1 [one], 5 [usd], 0 [usd])` |
| `overage_cost` | `if(input(workers_paid_plan) = 1 [one], max(0 [request], input(monthly_requests) - 10000000 [request]) / 1000000 [request] * 0.3 [usd] + max(0 [cpu_ms], input(cpu_ms) - 30000000 [cpu_ms]) / 1000000 [cpu_ms] * 0.02 [usd], 0 [usd])` |
| `monthly_cost` | `ref(base_cost) + ref(overage_cost)` |
| `exceeds_free_tier` | `input(monthly_requests) > 3000000 [request] OR input(peak_daily_requests) > 100000 [request] OR input(peak_cpu_ms_per_request) > 10 [cpu_ms]` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `base_cost` | `base_cost` | quantity | `usd` |
| `overage_cost` | `overage_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- Workers Paid charges the $5 subscription at zero usage and at the included usage boundaries.
- Eleven million requests and 31 million CPU milliseconds cost $5.32 on Workers Paid.
- A Free request or CPU limit is exceeded only above its stated boundary. Free incurs no subscription or overage charges.

## Provider sources

- <https://developers.cloudflare.com/workers/platform/pricing/>
