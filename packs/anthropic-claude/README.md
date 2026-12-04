# @77eggs/anthropic-claude

Monthly USD estimate for Claude text inference using catalog presets or custom rates. Enter distinct regular input, five-minute cache-write, cache-read, and output token volumes. Batch and US-only multipliers apply to all eligible token charges. Excludes one-hour cache writes, tools, and cloud-provider surcharges.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:c2de3b18b0eaf34abfe461e2f7081b9cc74d8d31503a5dbfdffa974dd9139fc9`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `pricing_multiplier` | `1 [one]`, `0.5 [one]`, `1.1 [one]` |
| `input_rate` | `0.8 [usd]`, `1 [one]`, `3 [usd]`, `2 [one]`, `15 [usd]` |
| `input_cost` | `1000000 [token]` |
| `cache_cost` | `1000000 [token]`, `1.25 [one]`, `0.1 [one]` |
| `output_cost` | `1000000 [token]`, `4 [usd]`, `1 [one]`, `15 [usd]`, `2 [one]`, `75 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `model_tier` | `one` | `1` | 0 | 3 | Select 0 for Haiku, 1 for Sonnet, 2 for Opus, or 3 for Custom. |
| `input_tokens` | `token` | `0` | 0 | — | Monthly input tokens excluding the tokens counted as cache writes or cache reads. |
| `cache_write_tokens` | `token` | `0` | 0 | — | Monthly tokens written to a five-minute prompt cache. |
| `cache_read_tokens` | `token` | `0` | 0 | — | Monthly tokens read from a prompt cache. |
| `output_tokens` | `token` | `0` | 0 | — | Monthly billable output tokens. |
| `input_rate_per_m` | `usd` | `3` | 0 | — | USD per million regular input tokens in the Custom tier. Cache-write and cache-read rates are derived from this amount. |
| `output_rate_per_m` | `usd` | `15` | 0 | — | USD per million output tokens in the Custom tier. |
| `use_batch_api` | `one` | `0` | 0 | 1 | Set to 1 to halve the modeled charges for eligible batch tokens. |
| `us_inference_only` | `one` | `0` | 0 | 1 | Set to 1 to multiply the modeled token charges by 1.1. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `pricing_multiplier` | `if(input(use_batch_api) = 1 [one], 0.5 [one], 1 [one]) * if(input(us_inference_only) = 1 [one], 1.1 [one], 1 [one])` |
| `input_rate` | `if(input(model_tier) = 0 [one], 0.8 [usd], if(input(model_tier) = 1 [one], 3 [usd], if(input(model_tier) = 2 [one], 15 [usd], input(input_rate_per_m))))` |
| `input_cost` | `(input(input_tokens) / 1000000 [token] * ref(input_rate)) * ref(pricing_multiplier)` |
| `cache_cost` | `(input(cache_write_tokens) / 1000000 [token] * (ref(input_rate) * 1.25 [one]) + input(cache_read_tokens) / 1000000 [token] * (ref(input_rate) * 0.1 [one])) * ref(pricing_multiplier)` |
| `output_cost` | `(input(output_tokens) / 1000000 [token] * if(input(model_tier) = 0 [one], 4 [usd], if(input(model_tier) = 1 [one], 15 [usd], if(input(model_tier) = 2 [one], 75 [usd], input(output_rate_per_m))))) * ref(pricing_multiplier)` |
| `monthly_cost` | `ref(input_cost) + ref(cache_cost) + ref(output_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `input_cost` | `input_cost` | quantity | `usd` |
| `cache_cost` | `cache_cost` | quantity | `usd` |
| `output_cost` | `output_cost` | quantity | `usd` |

## Conformance cases in the package

- Five-minute cache writes cost 1.25 times the selected input rate and cache reads cost 0.1 times that rate.
- Batch halves the input, cache, and output charges, with a further 1.1 multiplier for US-only inference when selected.

## Provider sources

- <https://platform.claude.com/docs/en/about-claude/pricing>
