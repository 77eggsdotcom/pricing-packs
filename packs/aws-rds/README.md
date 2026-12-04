# @77eggs/aws-rds

Monthly USD cost for on-demand RDS PostgreSQL in US East (N. Virginia) using selected instance presets, gp3 storage, and excess backup storage. Multi-AZ models one synchronous standby for each primary instance. Additional IOPS or throughput, burst CPU credits, transfers, reserved pricing, and optional services are outside this estimate.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:6ec64fc79a6a2b1b7faf665144a4c5b76820c1a9d8f0e31ae611338e37d37f7d`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `compute_cost` | `1 [instance]`, `1 [one]`, `2 [one]`, `1 [hour]`, `0.016 [usd]`, `0.065 [usd]`, `0.145 [usd]` |
| `storage_cost` | `1 [one]`, `2 [one]`, `1 [gib_month]`, `0.115 [usd]` |
| `backup_cost` | `1 [gib_month]`, `0.095 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `instance_tier` | `one` | `1` | 0 | 3 | Select 0 for db.t4g.micro, 1 for db.t4g.medium, 2 for db.m7g.large, or 3 for the custom hourly rate. |
| `instance_count` | `instance` | `1` | 0 | — | Number of primary instances with the same instance type and running hours. |
| `hours_per_month` | `hour` | `730` | 0 | — | Monthly billable runtime for each primary instance in hours. |
| `multi_az` | `one` | `0` | 0 | 1 | Select 1 to model one standby per primary or 0 for Single-AZ. |
| `storage_gb` | `gib_month` | `0` | 0 | — | Total monthly primary fleet gp3 storage in binary GB-months before adding any standby storage. |
| `backup_storage_gb` | `gib_month` | `0` | 0 | — | Total monthly billed backup storage in binary GB-months before the primary storage allowance. |
| `custom_hourly_rate` | `usd` | `0.065` | 0 | — | USD per primary instance-hour when the custom instance tier is selected. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `compute_cost` | `input(instance_count) / 1 [instance] * if(input(multi_az) = 1 [one], 2 [one], 1 [one]) * (input(hours_per_month) / 1 [hour] * if(input(instance_tier) = 0 [one], 0.016 [usd], if(input(instance_tier) = 1 [one], 0.065 [usd], if(input(instance_tier) = 2 [one], 0.145 [usd], input(custom_hourly_rate)))))` |
| `storage_cost` | `if(input(multi_az) = 1 [one], 2 [one], 1 [one]) * (input(storage_gb) / 1 [gib_month] * 0.115 [usd])` |
| `backup_cost` | `max(0 [gib_month], input(backup_storage_gb) - input(storage_gb)) / 1 [gib_month] * 0.095 [usd]` |
| `monthly_cost` | `ref(compute_cost) + ref(storage_cost) + ref(backup_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `compute_cost` | `compute_cost` | quantity | `usd` |
| `storage_cost` | `storage_cost` | quantity | `usd` |
| `backup_cost` | `backup_cost` | quantity | `usd` |

## Conformance cases in the package

- One db.t4g.medium running 730 hours costs $47.45 in compute before any Multi-AZ multiplier.
- Multi-AZ doubles compute and primary storage charges. Backup charges apply only above the total primary storage amount.

## Provider sources

- <https://aws.amazon.com/rds/postgresql/pricing/>
