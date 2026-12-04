# @77eggs/cloudflare-queues

Monthly USD estimate for account-level queue operations and queue count. Enter billed operations after accounting for reads, writes, deletes, retries, and message sizes. The Free check uses peak daily operations and queue count. Workers subscription, message retention constraints, taxes, and negotiated pricing are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:7c7730b84261c4a6cb1a280f9627277cd161f5f96434dcdf1afe4fc6239e1337`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `monthly_cost` | `1 [one]`, `1000000 [operation]`, `0.4 [usd]`, `10000 [queue]`, `1 [queue]`, `0.1 [usd]` |
| `exceeds_free_tier` | `10000 [operation]`, `10000 [queue]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `workers_paid_plan` | `one` | `1` | 0 | 1 | Set to 0 for Workers Free or 1 for Workers Paid. Bind the same account plan across Workers services. |
| `queues_operations` | `operation` | `0` | 0 | — | Monthly billed operations including retries and usage from message chunks. |
| `queue_count` | `queue` | `1` | 0 | — | Number of queues held for the billing month. |
| `peak_daily_operations` | `operation` | `0` | 0 | — | Highest UTC-day billed operation total in the month. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `monthly_cost` | `if(input(workers_paid_plan) = 1 [one], max(0 [operation], input(queues_operations) - 1000000 [operation]) / 1000000 [operation] * 0.4 [usd] + max(0 [queue], input(queue_count) - 10000 [queue]) / 1 [queue] * 0.1 [usd], 0 [usd])` |
| `exceeds_free_tier` | `input(peak_daily_operations) > 10000 [operation] OR input(queue_count) > 10000 [queue]` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- Queues cost zero on Paid through one million operations and 10,000 queues.
- A quarter-million additional operations and one additional queue cost $0.20.
- More than 10,000 operations on a UTC day or more than 10,000 queues exceeds Free limits.

## Provider sources

- <https://developers.cloudflare.com/queues/platform/pricing/>
