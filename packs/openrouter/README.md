# @77eggs/openrouter

Monthly USD estimate for routing text inference at configurable token rates. Credit-card and crypto fees apply to the modeled credits consumed. Bring-your-own-key mode estimates provider-billed inference at the same input rates and adds a 5% fee on list-price inference above the monthly allowance. Excludes payment fee minimums, per-request model fees, taxes, and enterprise terms.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:c803118b0a23a6d93a95b68663fdda12cd586ae86fa221f4c35d5117f0b088dc`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `token_cost` | `1000000 [token]` |
| `platform_fee_cost` | `1 [one]`, `0.05 [one]`, `2 [one]`, `0.055 [one]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `input_tokens` | `token` | `0` | 0 | — | Monthly input tokens excluding those counted in cached input tokens. |
| `cached_input_tokens` | `token` | `0` | 0 | — | Monthly cache-hit input tokens billed at the configured cached rate. |
| `output_tokens` | `token` | `0` | 0 | — | Monthly billable output tokens. |
| `input_rate_per_m` | `usd` | `2` | 0 | — | USD per million uncached input tokens for the modeled model and provider. |
| `cached_rate_per_m` | `usd` | `0.5` | 0 | — | USD per million cache-hit tokens for the modeled model and provider. |
| `output_rate_per_m` | `usd` | `8` | 0 | — | USD per million output tokens for the modeled model and provider. |
| `payment_mode` | `one` | `0` | 0 | 2 | Select 0 for credit card, 1 for crypto, or 2 for bring-your-own-key provider billing. |
| `byok_free_inference_usd` | `usd` | `25000` | 0 | — | Monthly list-price USD inference volume exempt from the BYOK platform fee. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `token_cost` | `input(input_tokens) / 1000000 [token] * input(input_rate_per_m) + input(cached_input_tokens) / 1000000 [token] * input(cached_rate_per_m) + input(output_tokens) / 1000000 [token] * input(output_rate_per_m)` |
| `platform_fee_cost` | `if(input(payment_mode) = 1 [one], ref(token_cost) * 0.05 [one], if(input(payment_mode) = 2 [one], max(0 [usd], ref(token_cost) - input(byok_free_inference_usd)) * 0.05 [one], ref(token_cost) * 0.055 [one]))` |
| `monthly_cost` | `ref(token_cost) + ref(platform_fee_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `token_cost` | `token_cost` | quantity | `usd` |
| `platform_fee_cost` | `platform_fee_cost` | quantity | `usd` |

## Conformance cases in the package

- A $10 token bill adds $0.55 in credit-card fees or $0.50 in crypto fees.
- At the default BYOK allowance, $25,000 of inference costs $25,000 with no OpenRouter platform fee.
- Only the inference value above the BYOK allowance incurs the 5% fee.

## Provider sources

- <https://openrouter.ai/pricing>
- <https://openrouter.ai/docs/guides/overview/auth/byok>
