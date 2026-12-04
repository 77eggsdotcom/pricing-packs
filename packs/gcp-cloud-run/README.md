# @77eggs/gcp-cloud-run

Monthly USD cost for a request-based Cloud Run service at US Tier 1 rates. Apply one monthly billing-account free grant to active CPU, active memory, and requests. Meter idle CPU and memory for warm minimum instances separately. Instance-based billing, Jobs, GPUs, egress, and committed use discounts are outside this estimate.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:2722e29acea50e5809a75b92a24279a3270e166b17f5e09f1b5d031987a08603`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `active_cost` | `180000 [vcpu_second]`, `1 [vcpu_second]`, `0.000024 [usd]`, `360000 [gib_second]`, `1 [gib_second]`, `0.0000025 [usd]` |
| `idle_cost` | `1 [vcpu_second]`, `0.0000025 [usd]`, `1 [gib_second]` |
| `request_cost` | `2000000 [request]`, `1000000 [request]`, `0.4 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `vcpu_seconds` | `vcpu_second` | `0` | 0 | — | Monthly allocated vCPUs multiplied by billable active seconds across the modeled instances. |
| `gib_seconds` | `gib_second` | `0` | 0 | — | Monthly allocated GiB of memory multiplied by billable active seconds across the modeled instances. |
| `monthly_requests` | `request` | `0` | 0 | — | Monthly billable requests served by Cloud Run. |
| `idle_vcpu_seconds` | `vcpu_second` | `0` | 0 | — | Monthly allocated vCPUs multiplied by billable idle seconds across warm minimum instances. |
| `idle_gib_seconds` | `gib_second` | `0` | 0 | — | Monthly allocated GiB of memory multiplied by billable idle seconds across warm minimum instances. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `active_cost` | `max(0 [vcpu_second], input(vcpu_seconds) - 180000 [vcpu_second]) / 1 [vcpu_second] * 0.000024 [usd] + max(0 [gib_second], input(gib_seconds) - 360000 [gib_second]) / 1 [gib_second] * 0.0000025 [usd]` |
| `idle_cost` | `input(idle_vcpu_seconds) / 1 [vcpu_second] * 0.0000025 [usd] + input(idle_gib_seconds) / 1 [gib_second] * 0.0000025 [usd]` |
| `request_cost` | `max(0 [request], input(monthly_requests) - 2000000 [request]) / 1000000 [request] * 0.4 [usd]` |
| `monthly_cost` | `ref(active_cost) + ref(idle_cost) + ref(request_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `active_cost` | `active_cost` | quantity | `usd` |
| `idle_cost` | `idle_cost` | quantity | `usd` |
| `request_cost` | `request_cost` | quantity | `usd` |

## Conformance cases in the package

- Up to 180,000 active vCPU-seconds, 360,000 active GiB-seconds, and two million requests are included each month.
- Warm minimum instances incur idle CPU and memory charges even in a month with no requests.

## Provider sources

- <https://cloud.google.com/run/pricing>
