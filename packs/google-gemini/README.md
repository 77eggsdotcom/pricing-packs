# @77eggs/google-gemini

Monthly USD estimate for Gemini API text inference using catalog presets or custom rates. Use separate uncached input and cache-hit token volumes. Cache hits use one quarter of the selected input rate, and eligible batch usage receives a 50% discount. Excludes cache storage, long-context surcharges, grounding, and multimodal charges.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:66e8b5d2f021445efc1ed0725387d0821f0a9f89b4ea48ac775cf6e126680d54`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `pricing_multiplier` | `1 [one]`, `0.5 [one]` |
| `input_rate` | `0.1 [usd]`, `1 [one]`, `0.3 [usd]`, `2 [one]`, `2.5 [usd]` |
| `input_cost` | `1000000 [token]` |
| `cached_input_cost` | `1000000 [token]`, `0.25 [one]` |
| `output_cost` | `1000000 [token]`, `0.4 [usd]`, `1 [one]`, `2.5 [usd]`, `2 [one]`, `15 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `model_tier` | `one` | `1` | 0 | 3 | Select 0 for Flash-Lite, 1 for Flash, 2 for Pro/Frontier, or 3 for Custom. |
| `input_tokens` | `token` | `0` | 0 | — | Monthly input tokens excluding those counted in cached input tokens. |
| `cached_input_tokens` | `token` | `0` | 0 | — | Monthly input tokens read from a context cache. |
| `output_tokens` | `token` | `0` | 0 | — | Monthly billable output tokens including any billed thinking tokens. |
| `input_rate_per_m` | `usd` | `0.3` | 0 | — | USD per million uncached input tokens in the Custom tier. Cache hits use 25% of this rate. |
| `output_rate_per_m` | `usd` | `2.5` | 0 | — | USD per million output tokens in the Custom tier. |
| `use_batch_api` | `one` | `0` | 0 | 1 | Set to 1 to halve the modeled charges for eligible batch tokens. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `pricing_multiplier` | `if(input(use_batch_api) = 1 [one], 0.5 [one], 1 [one])` |
| `input_rate` | `if(input(model_tier) = 0 [one], 0.1 [usd], if(input(model_tier) = 1 [one], 0.3 [usd], if(input(model_tier) = 2 [one], 2.5 [usd], input(input_rate_per_m))))` |
| `input_cost` | `(input(input_tokens) / 1000000 [token] * ref(input_rate)) * ref(pricing_multiplier)` |
| `cached_input_cost` | `(input(cached_input_tokens) / 1000000 [token] * (ref(input_rate) * 0.25 [one])) * ref(pricing_multiplier)` |
| `output_cost` | `(input(output_tokens) / 1000000 [token] * if(input(model_tier) = 0 [one], 0.4 [usd], if(input(model_tier) = 1 [one], 2.5 [usd], if(input(model_tier) = 2 [one], 15 [usd], input(output_rate_per_m))))) * ref(pricing_multiplier)` |
| `monthly_cost` | `ref(input_cost) + ref(cached_input_cost) + ref(output_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `input_cost` | `input_cost` | quantity | `usd` |
| `cached_input_cost` | `cached_input_cost` | quantity | `usd` |
| `output_cost` | `output_cost` | quantity | `usd` |

## Conformance cases in the package

- Flash charges $0.30 per million uncached input tokens, $0.075 per million cache-hit tokens, and $2.50 per million output tokens.
- Batch halves each charge, including cache hits.
- The Custom tier derives the cache-hit rate from the supplied uncached rate.

## Provider sources

- <https://ai.google.dev/gemini-api/docs/pricing>
