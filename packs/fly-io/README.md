# @77eggs/fly-io

Monthly USD estimate for selected Fly.io Machines, additional RAM, volumes, snapshots, dedicated IPv4 addresses, and public egress priced at the North America and Europe catalog rates. Supply aggregate monthly usage across Machines. Other sizes, regional price differences, private traffic, and managed services are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:2e6a232c80d40c1d181209dc4322b718dd467f0e8e8e6eb9402db1444cfc9299`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `compute_cost` | `1 [hour]`, `0.003 [usd]`, `0.0092 [usd]`, `0.0452 [usd]`, `0.0904 [usd]`, `1 [gb_month]`, `6 [usd]` |
| `storage_cost` | `1 [gb_month]`, `0.15 [usd]`, `10 [gb_month]`, `0.08 [usd]` |
| `network_cost` | `1 [ipv4]`, `2 [usd]`, `1 [gb]`, `0.02 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `shared_1x_256_hours` | `hour` | `0` | 0 | — | Monthly runtime hours across shared-cpu-1x Machines with 256 MB RAM. |
| `shared_1x_1gb_hours` | `hour` | `0` | 0 | — | Monthly runtime hours across shared-cpu-1x Machines with 1 GB RAM. |
| `performance_1x_2gb_hours` | `hour` | `0` | 0 | — | Monthly runtime hours across performance-1x Machines with 2 GB RAM. |
| `performance_2x_4gb_hours` | `hour` | `0` | 0 | — | Monthly runtime hours across performance-2x Machines with 4 GB RAM. |
| `extra_ram_gb` | `gb_month` | `0` | 0 | — | GB-month of RAM added above the selected Machine presets. |
| `volume_gb` | `gb_month` | `0` | 0 | — | Monthly provisioned volume storage in GB-month. |
| `snapshot_gb` | `gb_month` | `0` | 0 | — | Monthly size of retained volume snapshots in GB-month. |
| `dedicated_ipv4_count` | `ipv4` | `0` | 0 | — | Number of dedicated IPv4 addresses billed for the month. |
| `egress_gb` | `gb` | `0` | 0 | — | Monthly outgoing internet data from the modeled North American or European region in GB. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `compute_cost` | `input(shared_1x_256_hours) / 1 [hour] * 0.003 [usd] + input(shared_1x_1gb_hours) / 1 [hour] * 0.0092 [usd] + input(performance_1x_2gb_hours) / 1 [hour] * 0.0452 [usd] + input(performance_2x_4gb_hours) / 1 [hour] * 0.0904 [usd] + input(extra_ram_gb) / 1 [gb_month] * 6 [usd]` |
| `storage_cost` | `input(volume_gb) / 1 [gb_month] * 0.15 [usd] + max(0 [gb_month], input(snapshot_gb) - 10 [gb_month]) / 1 [gb_month] * 0.08 [usd]` |
| `network_cost` | `input(dedicated_ipv4_count) / 1 [ipv4] * 2 [usd] + input(egress_gb) / 1 [gb] * 0.02 [usd]` |
| `monthly_cost` | `ref(compute_cost) + ref(storage_cost) + ref(network_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `compute_cost` | `compute_cost` | quantity | `usd` |
| `storage_cost` | `storage_cost` | quantity | `usd` |
| `network_cost` | `network_cost` | quantity | `usd` |

## Conformance cases in the package

- 730 hours of Shared 1x with 256 MB costs $2.19.
- The first 10 GB-month of volume snapshots is included while provisioned volume storage is billed separately.
- Dedicated IPv4 and outbound transfer add to network cost independently of Machine usage.

## Provider sources

- <https://docs.fly.io/about/pricing>
