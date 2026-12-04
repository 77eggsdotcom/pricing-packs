# @77eggs/azure-container-apps

Monthly USD rates for Azure Container Apps Consumption workloads in East US, including idle minimum replicas. Model subscription-wide usage to apply one free grant of 180,000 vCPU-seconds and 360,000 GiB-seconds to active usage first, then idle usage, plus 2 million included HTTP requests. Dedicated, GPU, networking, and ancillary services are outside this estimate.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:8324c2b0f7527142edb2249633ab1bc0127fd65a5e1b27f5ad1fcd18536f0585`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `active_cost` | `180000 [vcpu_second]`, `1 [vcpu_second]`, `0.000024 [usd]`, `360000 [gib_second]`, `1 [gib_second]`, `0.000003 [usd]`, `2000000 [request]`, `1000000 [request]`, `0.4 [usd]` |
| `idle_cost` | `180000 [vcpu_second]`, `1 [vcpu_second]`, `0.000003 [usd]`, `360000 [gib_second]`, `1 [gib_second]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `vcpu_seconds` | `vcpu_second` | `0` | 0 | — | Monthly billable active vCPU allocation multiplied by active seconds across Consumption replicas. |
| `gib_seconds` | `gib_second` | `0` | 0 | — | Monthly billable active memory allocation in GiB multiplied by active seconds across Consumption replicas. |
| `monthly_requests` | `request` | `0` | 0 | — | Monthly Container Apps HTTP requests included in request metering. |
| `idle_vcpu_seconds` | `vcpu_second` | `0` | 0 | — | Monthly billable idle vCPU allocation multiplied by idle seconds across minimum Consumption replicas. |
| `idle_gib_seconds` | `gib_second` | `0` | 0 | — | Monthly billable idle memory allocation in GiB multiplied by idle seconds across minimum Consumption replicas. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `active_cost` | `max(0 [vcpu_second], input(vcpu_seconds) - 180000 [vcpu_second]) / 1 [vcpu_second] * 0.000024 [usd] + max(0 [gib_second], input(gib_seconds) - 360000 [gib_second]) / 1 [gib_second] * 0.000003 [usd] + max(0 [request], input(monthly_requests) - 2000000 [request]) / 1000000 [request] * 0.4 [usd]` |
| `idle_cost` | `max(0 [vcpu_second], input(idle_vcpu_seconds) - max(0 [vcpu_second], 180000 [vcpu_second] - input(vcpu_seconds))) / 1 [vcpu_second] * 0.000003 [usd] + max(0 [gib_second], input(idle_gib_seconds) - max(0 [gib_second], 360000 [gib_second] - input(gib_seconds))) / 1 [gib_second] * 0.000003 [usd]` |
| `monthly_cost` | `ref(active_cost) + ref(idle_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `active_cost` | `active_cost` | quantity | `usd` |
| `idle_cost` | `idle_cost` | quantity | `usd` |

## Conformance cases in the package

- All three meters are free at their monthly grant boundaries.
- Only usage beyond each grant is charged, and active compute and HTTP requests are prorated.
- Idle minimum replicas use the grant remaining after active compute, then incur reduced CPU and memory rates.

## Provider sources

- <https://azure.microsoft.com/en-us/pricing/details/container-apps/>
- <https://learn.microsoft.com/en-us/azure/container-apps/billing>
- <https://learn.microsoft.com/en-us/rest/api/cost-management/retail-prices/azure-retail-prices>
