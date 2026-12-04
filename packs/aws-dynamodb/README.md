# @77eggs/aws-dynamodb

Monthly USD budget for DynamoDB Standard tables in US East (N. Virginia) using catalog on-demand rates of $1.25 per million write request units and $0.25 per million read request units. The first 25 GB of eligible Standard storage are included. Provisioned capacity, Standard-IA, global tables, backup, and streams are outside this estimate.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:e0db235250d5affcaf07a6e4bfe1ceb300b2ef2b72e32bcc54d7d31de685009a`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `write_cost` | `1000000 [wru]`, `1.25 [usd]` |
| `read_cost` | `1000000 [rru]`, `0.25 [usd]` |
| `storage_cost` | `25 [gib_month]`, `1 [gib_month]`, `0.25 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `write_request_units` | `wru` | `0` | 0 | — | Monthly billed write request units after accounting for item size and transactional writes. |
| `read_request_units` | `rru` | `0` | 0 | — | Monthly billed read request units after accounting for item size and read consistency. |
| `storage_gb` | `gib_month` | `0` | 0 | — | Monthly billed Standard storage in binary GB-months across the eligible billing pool. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `write_cost` | `input(write_request_units) / 1000000 [wru] * 1.25 [usd]` |
| `read_cost` | `input(read_request_units) / 1000000 [rru] * 0.25 [usd]` |
| `storage_cost` | `max(0 [gib_month], input(storage_gb) - 25 [gib_month]) / 1 [gib_month] * 0.25 [usd]` |
| `monthly_cost` | `ref(write_cost) + ref(read_cost) + ref(storage_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `write_cost` | `write_cost` | quantity | `usd` |
| `read_cost` | `read_cost` | quantity | `usd` |
| `storage_cost` | `storage_cost` | quantity | `usd` |

## Conformance cases in the package

- Each million write request units costs $1.25 and each million read request units costs $0.25 at catalog rates.
- Storage at or below 25 GB is included, and each additional GB-month costs $0.25.

## Provider sources

- <https://aws.amazon.com/dynamodb/pricing/>
