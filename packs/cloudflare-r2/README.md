# @77eggs/cloudflare-r2

Monthly USD estimate for account-level R2 Standard and Infrequent Access storage and Class A and B operations. Standard receives the account allowances. Each class rounds billable usage up to whole GB-months or million-operation blocks. Direct egress is free. Infrequent Access data retrieval, bucket-count charges, taxes, and negotiated pricing are excluded. Enter Infrequent Access GB-months after applying any minimum storage duration.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:84f1c7cfc84312b6507a2082e9feefc58c660ca5c25e278ad7e9962d0a0480f6`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `standard_cost` | `10 [gb_month]`, `1 [gb_month]`, `0.015 [usd]`, `1000000 [operation]`, `4.5 [usd]`, `10000000 [operation]`, `0.36 [usd]` |
| `ia_cost` | `1 [gb_month]`, `0.01 [usd]`, `1000000 [operation]`, `9 [usd]`, `0.9 [usd]` |
| `exceeds_free_tier` | `10 [gb_month]`, `1000000 [operation]`, `10000000 [operation]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `storage_gb` | `gb_month` | `0` | 0 | — | Standard GB-month from measured daily peak storage. |
| `r2_class_a_operations` | `operation` | `0` | 0 | — | Monthly billed Standard Class A operations such as object writes. |
| `r2_class_b_operations` | `operation` | `0` | 0 | — | Monthly billed Standard Class B operations such as object reads. |
| `ia_storage_gb` | `gb_month` | `0` | 0 | — | Infrequent Access GB-month after applying the 30-day minimum storage duration. |
| `ia_class_a_operations` | `operation` | `0` | 0 | — | Monthly billed Infrequent Access Class A operations. |
| `ia_class_b_operations` | `operation` | `0` | 0 | — | Monthly billed Infrequent Access Class B operations. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `standard_cost` | `ceil(max(0 [gb_month], input(storage_gb) - 10 [gb_month]) / 1 [gb_month]) * 0.015 [usd] + ceil(max(0 [operation], input(r2_class_a_operations) - 1000000 [operation]) / 1000000 [operation]) * 4.5 [usd] + ceil(max(0 [operation], input(r2_class_b_operations) - 10000000 [operation]) / 1000000 [operation]) * 0.36 [usd]` |
| `ia_cost` | `ceil(input(ia_storage_gb) / 1 [gb_month]) * 0.01 [usd] + ceil(input(ia_class_a_operations) / 1000000 [operation]) * 9 [usd] + ceil(input(ia_class_b_operations) / 1000000 [operation]) * 0.9 [usd]` |
| `monthly_cost` | `ref(standard_cost) + ref(ia_cost)` |
| `exceeds_free_tier` | `input(storage_gb) > 10 [gb_month] OR input(r2_class_a_operations) > 1000000 [operation] OR input(r2_class_b_operations) > 10000000 [operation] OR input(ia_storage_gb) > 0 [gb_month] OR input(ia_class_a_operations) > 0 [operation] OR input(ia_class_b_operations) > 0 [operation]` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `standard_cost` | `standard_cost` | quantity | `usd` |
| `ia_cost` | `ia_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- Standard usage at its three allowance boundaries is free.
- A fraction of a paid block in any Standard or Infrequent Access meter incurs the whole block charge.
- Any metered Infrequent Access usage exceeds the Standard-only Free tier.

## Provider sources

- <https://developers.cloudflare.com/r2/pricing/>
