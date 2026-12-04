# @77eggs/supabase

Monthly USD estimate for Supabase Free or Pro covering compute, authentication users, database and file storage, and egress. Pro applies one $10 monthly compute credit to the supplied compute cost. Enter cached and uncached egress separately. Free usage beyond its allowances is flagged. Backups, Edge Functions, realtime traffic, optional add-ons, and spend caps are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:f39a1d9486cf3c5ba48bba7a559b7c9e9524c7ed838975d32415287b02faf87f`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `base_and_compute_cost` | `1 [one]`, `25 [usd]`, `10 [usd]` |
| `overage_cost` | `1 [one]`, `100000 [mau]`, `1 [mau]`, `0.00325 [usd]`, `8 [gb_month]`, `1 [gb_month]`, `0.125 [usd]`, `100 [gb_month]`, `0.021 [usd]`, `250 [gb]`, `1 [gb]`, `0.09 [usd]`, `0.03 [usd]` |
| `exceeds_free_tier` | `50000 [mau]`, `0.5 [gb_month]`, `1 [gb_month]`, `5 [gb]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `plan_tier` | `one` | `1` | 0 | 1 | Select 0 for Free or 1 for Pro. |
| `compute_addon_cost` | `usd` | `10` | 0 | — | USD cost of all modeled compute instances before the Pro compute credit. The default is one Micro instance. |
| `mau` | `mau` | `0` | 0 | — | Monthly users counted by Supabase Auth. |
| `db_storage_gb` | `gb_month` | `0` | 0 | — | Monthly database disk usage in GB-month. |
| `file_storage_gb` | `gb_month` | `0` | 0 | — | Monthly object storage in GB-month. |
| `egress_gb` | `gb` | `0` | 0 | — | Monthly outgoing traffic excluding cached egress in GB. |
| `cached_egress_gb` | `gb` | `0` | 0 | — | Monthly outgoing traffic metered at the cached egress rate in GB. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `base_and_compute_cost` | `if(input(plan_tier) = 1 [one], 25 [usd] + max(0 [usd], input(compute_addon_cost) - 10 [usd]), 0 [usd])` |
| `overage_cost` | `if(input(plan_tier) = 1 [one], max(0 [mau], input(mau) - 100000 [mau]) / 1 [mau] * 0.00325 [usd] + max(0 [gb_month], input(db_storage_gb) - 8 [gb_month]) / 1 [gb_month] * 0.125 [usd] + max(0 [gb_month], input(file_storage_gb) - 100 [gb_month]) / 1 [gb_month] * 0.021 [usd] + max(0 [gb], input(egress_gb) - 250 [gb]) / 1 [gb] * 0.09 [usd] + max(0 [gb], input(cached_egress_gb) - 250 [gb]) / 1 [gb] * 0.03 [usd], 0 [usd])` |
| `exceeds_free_tier` | `input(mau) > 50000 [mau] OR input(db_storage_gb) > 0.5 [gb_month] OR input(file_storage_gb) > 1 [gb_month] OR input(egress_gb) > 5 [gb] OR input(cached_egress_gb) > 5 [gb]` |
| `monthly_cost` | `ref(base_and_compute_cost) + ref(overage_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `base_and_compute_cost` | `base_and_compute_cost` | quantity | `usd` |
| `overage_cost` | `overage_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- Pro costs $25 with one $10 Micro instance or with smaller modeled compute charges.
- A $15 instance adds $5 above the $25 Pro subscription.
- Cached and uncached egress each have a separate allowance and rate.

## Provider sources

- <https://supabase.com/pricing>
