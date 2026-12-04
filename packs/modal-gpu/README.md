# @77eggs/modal-gpu

Monthly USD estimate for Modal GPU, vCPU, and memory usage billed per second. Use metered allocation-seconds including any warm capacity that incurs charges. The regional multiplier applies to all compute and the Starter credit offsets the resulting gross cost. Excludes storage, transfer, plan fees, and enterprise discounts.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:95bf00061551904c824c61a70873dde3a795915cb2b0d64d781c2dcc9a755508`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `gpu_cost` | `1 [gpu_second]`, `0.000164 [usd]`, `1 [one]`, `0.000222 [usd]`, `2 [one]`, `0.000306 [usd]`, `3 [one]`, `0.000694 [usd]`, `4 [one]`, `0.001097 [usd]`, `5 [one]`, `0.001736 [usd]` |
| `compute_cost` | `1 [cpu_core_second]`, `0.0000131 [usd]`, `1 [gib_second]`, `0.00000222 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `gpu_tier` | `one` | `1` | 0 | 5 | Select 0 for T4, 1 for L4, 2 for A10G, 3 for A100-80GB, 4 for H100, or 5 for B200. |
| `gpu_seconds` | `gpu_second` | `0` | 0 | — | Monthly allocation in GPU count multiplied by billable seconds. |
| `cpu_core_seconds` | `cpu_core_second` | `0` | 0 | — | Monthly vCPU cores allocated multiplied by billable seconds. |
| `memory_gib_seconds` | `gib_second` | `0` | 0 | — | Monthly memory allocation in GiB multiplied by billable seconds. |
| `free_monthly_credit` | `usd` | `30` | 0 | — | USD of credits available to offset this account’s monthly compute. |
| `region_multiplier` | `one` | `1` | 0 | — | Factor applied to GPU, vCPU, and memory rates for the modeled region. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `gpu_cost` | `(input(gpu_seconds) / 1 [gpu_second] * if(input(gpu_tier) = 0 [one], 0.000164 [usd], if(input(gpu_tier) = 1 [one], 0.000222 [usd], if(input(gpu_tier) = 2 [one], 0.000306 [usd], if(input(gpu_tier) = 3 [one], 0.000694 [usd], if(input(gpu_tier) = 4 [one], 0.001097 [usd], if(input(gpu_tier) = 5 [one], 0.001736 [usd], 0.000222 [usd]))))))) * input(region_multiplier)` |
| `compute_cost` | `(input(cpu_core_seconds) / 1 [cpu_core_second] * 0.0000131 [usd] + input(memory_gib_seconds) / 1 [gib_second] * 0.00000222 [usd]) * input(region_multiplier)` |
| `gross_cost` | `ref(gpu_cost) + ref(compute_cost)` |
| `monthly_cost` | `max(0 [usd], ref(gross_cost) - input(free_monthly_credit))` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `gpu_cost` | `gpu_cost` | quantity | `usd` |
| `compute_cost` | `compute_cost` | quantity | `usd` |
| `gross_cost` | `gross_cost` | quantity | `usd` |

## Conformance cases in the package

- H100 GPU usage costs $0.001097 per GPU-second before adjustments.
- CPU and memory charges add to GPU charges before the monthly credit applies.
- The credit can reduce the bill to zero. Unspent credit never creates a negative charge.

## Provider sources

- <https://modal.com/pricing>
