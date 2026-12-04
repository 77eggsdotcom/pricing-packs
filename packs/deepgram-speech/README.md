# @77eggs/deepgram-speech

Monthly USD estimate for Deepgram Nova-3 speech-to-text using catalog rates for batch and streaming audio in monolingual and multilingual modes. The optional Growth discount reduces both cost components. Excludes contract commitments, add-ons, text-to-speech, and other models.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:0f0982ee318a8075219b50531ab2757db6791a1750a38d4a3bbb011bd0c33cc8`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `pricing_multiplier` | `1 [one]`, `0.8 [one]` |
| `batch_cost` | `1 [audio_minute]`, `0.0043 [usd]`, `0.0052 [usd]` |
| `streaming_cost` | `1 [audio_minute]`, `0.0077 [usd]`, `0.0092 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `batch_mono_minutes` | `audio_minute` | `0` | 0 | — | Monthly billable monolingual audio minutes processed asynchronously. |
| `batch_multi_minutes` | `audio_minute` | `0` | 0 | — | Monthly billable multilingual audio minutes processed asynchronously. |
| `streaming_mono_minutes` | `audio_minute` | `0` | 0 | — | Monthly billable audio minutes streamed in monolingual mode. |
| `streaming_multi_minutes` | `audio_minute` | `0` | 0 | — | Monthly billable audio minutes streamed in multilingual mode. |
| `growth_discount` | `one` | `0` | 0 | 1 | Set to 1 for a 20% discount on all four catalog meters. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `pricing_multiplier` | `if(input(growth_discount) = 1 [one], 0.8 [one], 1 [one])` |
| `batch_cost` | `(input(batch_mono_minutes) / 1 [audio_minute] * 0.0043 [usd] + input(batch_multi_minutes) / 1 [audio_minute] * 0.0052 [usd]) * ref(pricing_multiplier)` |
| `streaming_cost` | `(input(streaming_mono_minutes) / 1 [audio_minute] * 0.0077 [usd] + input(streaming_multi_minutes) / 1 [audio_minute] * 0.0092 [usd]) * ref(pricing_multiplier)` |
| `monthly_cost` | `ref(batch_cost) + ref(streaming_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `batch_cost` | `batch_cost` | quantity | `usd` |
| `streaming_cost` | `streaming_cost` | quantity | `usd` |

## Conformance cases in the package

- Batch and streaming each charge distinct rates for monolingual and multilingual minutes.
- Enabling the modeled Growth discount multiplies each charge by 0.8.

## Provider sources

- <https://deepgram.com/pricing>
