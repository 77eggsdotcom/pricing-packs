# @77eggs/cloudflare-observability

Monthly USD estimate for ingestion and storage across Cloudflare Observability datasets that share an account allowance, including Workers Logs and Traces. The Free check uses the supplied daily peak and a 30-day ingestion allowance. Legacy Log Explorer, retention modeling, Workers subscription, taxes, and negotiated pricing are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:d0317660f793b113484960be795fd183ea2354abadf2efceb6c3e5a108a8decc`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `monthly_cost` | `1 [one]`, `50 [gb]`, `1 [gb]`, `0.25 [usd]`, `10 [gb_month]`, `1 [gb_month]`, `0.1 [usd]` |
| `exceeds_free_tier` | `15 [gb]`, `0.5 [gb]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `workers_paid_plan` | `one` | `1` | 0 | 1 | Set to 0 for Workers Free or 1 for Workers Paid. Bind the same account plan across Workers services. |
| `observability_ingested_gb` | `gb` | `0` | 0 | — | Monthly uncompressed ingested GB across datasets sharing the account allowance. |
| `observability_storage_gb` | `gb_month` | `0` | 0 | — | Retained data in billed GB-month across the same datasets. |
| `peak_daily_ingested_gb` | `gb` | `0` | 0 | — | Highest UTC-day ingested GB total in the month. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `monthly_cost` | `if(input(workers_paid_plan) = 1 [one], max(0 [gb], input(observability_ingested_gb) - 50 [gb]) / 1 [gb] * 0.25 [usd] + max(0 [gb_month], input(observability_storage_gb) - 10 [gb_month]) / 1 [gb_month] * 0.1 [usd], 0 [usd])` |
| `exceeds_free_tier` | `input(observability_ingested_gb) > 15 [gb] OR input(peak_daily_ingested_gb) > 0.5 [gb]` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- Paid ingestion and storage each get their own allowance.
- Fifty-one GB ingested and 11 GB-month stored produce $0.35 in Paid overages.
- A Free account over 0.5 GB on a given day or its modeled 15 GB monthly cap is flagged.

## Provider sources

- <https://developers.cloudflare.com/observability/pricing/>
