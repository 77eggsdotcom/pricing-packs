# @77eggs/openai-api

Monthly USD estimate for text token inference using OpenAI API catalog presets or custom rates. Supply uncached and cached input counts separately. Batch and data residency multipliers apply to all three meters when selected. Excludes tools, multimodal usage, storage, and other service tiers.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:d66249eeeab5dbc826279ea3db6a237a4742f70ef66131d8bdeaca838295343b`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `pricing_multiplier` | `1 [one]`, `0.5 [one]`, `1.1 [one]` |
| `input_cost` | `1000000 [token]`, `0.15 [usd]`, `1 [one]`, `2 [usd]`, `2 [one]`, `8 [usd]` |
| `cached_input_cost` | `1000000 [token]`, `0.0375 [usd]`, `1 [one]`, `0.5 [usd]`, `2 [one]`, `2 [usd]` |
| `output_cost` | `1000000 [token]`, `0.6 [usd]`, `1 [one]`, `8 [usd]`, `2 [one]`, `40 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `model_tier` | `one` | `1` | 0 | 3 | Select 0 for Budget/Mini, 1 for Workhorse, 2 for Frontier Reasoning, or 3 for Custom. |
| `input_tokens` | `token` | `0` | 0 | — | Monthly input tokens excluding those counted in cached input tokens. |
| `cached_input_tokens` | `token` | `0` | 0 | — | Monthly input tokens billed at the cache-hit rate. |
| `output_tokens` | `token` | `0` | 0 | — | Monthly billable output tokens including any billed reasoning tokens. |
| `input_rate_per_m` | `usd` | `2` | 0 | — | USD per million uncached input tokens when the Custom tier is selected. |
| `cached_rate_per_m` | `usd` | `0.5` | 0 | — | USD per million cache-hit tokens when the Custom tier is selected. |
| `output_rate_per_m` | `usd` | `8` | 0 | — | USD per million billable output tokens when the Custom tier is selected. |
| `use_batch_api` | `one` | `0` | 0 | 1 | Set to 1 to apply the modeled 50% discount to eligible batch token usage. |
| `data_residency_uplift` | `one` | `0` | 0 | 1 | Set to 1 to apply a 10% uplift to the modeled token charges. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `pricing_multiplier` | `if(input(use_batch_api) = 1 [one], 0.5 [one], 1 [one]) * if(input(data_residency_uplift) = 1 [one], 1.1 [one], 1 [one])` |
| `input_cost` | `(input(input_tokens) / 1000000 [token] * if(input(model_tier) = 0 [one], 0.15 [usd], if(input(model_tier) = 1 [one], 2 [usd], if(input(model_tier) = 2 [one], 8 [usd], input(input_rate_per_m))))) * ref(pricing_multiplier)` |
| `cached_input_cost` | `(input(cached_input_tokens) / 1000000 [token] * if(input(model_tier) = 0 [one], 0.0375 [usd], if(input(model_tier) = 1 [one], 0.5 [usd], if(input(model_tier) = 2 [one], 2 [usd], input(cached_rate_per_m))))) * ref(pricing_multiplier)` |
| `output_cost` | `(input(output_tokens) / 1000000 [token] * if(input(model_tier) = 0 [one], 0.6 [usd], if(input(model_tier) = 1 [one], 8 [usd], if(input(model_tier) = 2 [one], 40 [usd], input(output_rate_per_m))))) * ref(pricing_multiplier)` |
| `monthly_cost` | `ref(input_cost) + ref(cached_input_cost) + ref(output_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `input_cost` | `input_cost` | quantity | `usd` |
| `cached_input_cost` | `cached_input_cost` | quantity | `usd` |
| `output_cost` | `output_cost` | quantity | `usd` |

## Conformance cases in the package

- One million tokens in each of the three Workhorse meters costs $10.50 before adjustments.
- Batch halves each component and the selected residency uplift multiplies the discounted bill by 1.1.
- The Custom tier uses the supplied rates for all three meters.

## Provider sources

- <https://developers.openai.com/api/docs/pricing>
