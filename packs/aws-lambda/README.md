# @77eggs/aws-lambda

Monthly USD cost for on-demand AWS Lambda in US East (N. Virginia). Model one billing pool on ARM64 or x86 and apply the recurring free request and compute grants once. Provisioned Concurrency, extra ephemeral storage, networking, and temporary credits are outside this estimate.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:82721aa31a0d31ac6d5a16cad98d5d59564b2489a4b9cc28ba0e4234adeb07b8`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `request_cost` | `1000000 [request]`, `0.2 [usd]` |
| `compute_cost` | `1 [one]`, `400000 [gib_second]`, `7500000000 [gib_second]`, `1 [gib_second]`, `0.0000133334 [usd]`, `18750000000 [gib_second]`, `0.000012 [usd]`, `0.0000106667 [usd]`, `6000000000 [gib_second]`, `0.0000166667 [usd]`, `15000000000 [gib_second]`, `0.000015 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `use_arm64` | `one` | `1` | 0 | 1 | Select 1 for ARM64 (Graviton2) or 0 for x86. |
| `monthly_requests` | `request` | `0` | 0 | — | Monthly billed Lambda requests, including any additional request units from payload metering. |
| `lambda_gb_seconds` | `gib_second` | `0` | 0 | — | Monthly memory allocation in binary GB multiplied by billed invocation seconds. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `request_cost` | `max(0 [request], input(monthly_requests) - 1000000 [request]) / 1000000 [request] * 0.2 [usd]` |
| `compute_cost` | `if(input(use_arm64) = 1 [one], max(0 [gib_second], min(max(0 [gib_second], input(lambda_gb_seconds) - 400000 [gib_second]), 7500000000 [gib_second]) - 0 [gib_second]) / 1 [gib_second] * 0.0000133334 [usd] + max(0 [gib_second], min(max(0 [gib_second], input(lambda_gb_seconds) - 400000 [gib_second]), 18750000000 [gib_second]) - 7500000000 [gib_second]) / 1 [gib_second] * 0.000012 [usd] + max(0 [gib_second], max(0 [gib_second], input(lambda_gb_seconds) - 400000 [gib_second]) - 18750000000 [gib_second]) / 1 [gib_second] * 0.0000106667 [usd], max(0 [gib_second], min(max(0 [gib_second], input(lambda_gb_seconds) - 400000 [gib_second]), 6000000000 [gib_second]) - 0 [gib_second]) / 1 [gib_second] * 0.0000166667 [usd] + max(0 [gib_second], min(max(0 [gib_second], input(lambda_gb_seconds) - 400000 [gib_second]), 15000000000 [gib_second]) - 6000000000 [gib_second]) / 1 [gib_second] * 0.000015 [usd] + max(0 [gib_second], max(0 [gib_second], input(lambda_gb_seconds) - 400000 [gib_second]) - 15000000000 [gib_second]) / 1 [gib_second] * 0.0000133334 [usd])` |
| `monthly_cost` | `ref(request_cost) + ref(compute_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `request_cost` | `request_cost` | quantity | `usd` |
| `compute_cost` | `compute_cost` | quantity | `usd` |

## Conformance cases in the package

- One million requests and 400,000 GB-seconds fit within their monthly grants on either architecture.
- Paid ARM64 and x86 compute use separate graduated rates and tier boundaries.

## Provider sources

- <https://aws.amazon.com/lambda/pricing/>
