# @77eggs/aws-s3

Monthly USD cost for S3 in US East (N. Virginia) covering Standard, Standard-IA, and Glacier Instant Retrieval storage, Standard PUT/COPY/POST/LIST and GET requests, and public internet egress. Apply the first 100 GB of internet egress once across the eligible AWS billing pool and omit transfers to CloudFront from this meter. Retrieval charges, storage class-specific API rates, early deletion, and replication are outside this estimate.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:69d05e03386f1d87e0dc733df5af0787b41bc235a41a6c55cd4f259efb6cb869`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `storage_cost` | `51200 [gib_month]`, `1 [gib_month]`, `0.023 [usd]`, `512000 [gib_month]`, `0.022 [usd]`, `0.021 [usd]`, `0.0125 [usd]`, `0.004 [usd]` |
| `request_cost` | `1000 [request]`, `0.005 [usd]`, `0.0004 [usd]` |
| `egress_cost` | `100 [gib]`, `10240 [gib]`, `1 [gib]`, `0.09 [usd]`, `51200 [gib]`, `0.085 [usd]`, `153600 [gib]`, `0.07 [usd]`, `0.05 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `storage_gb` | `gib_month` | `0` | 0 | — | Monthly billed Standard storage in binary GB-months. One TB equals 1,024 billing GB. |
| `ia_storage_gb` | `gib_month` | `0` | 0 | — | Monthly billed Standard-Infrequent Access storage in binary GB-months. |
| `glacier_ir_storage_gb` | `gib_month` | `0` | 0 | — | Monthly billed Glacier Instant Retrieval storage in binary GB-months. |
| `put_requests` | `request` | `0` | 0 | — | Total billed PUT, COPY, POST, and LIST requests for Standard storage. |
| `get_requests` | `request` | `0` | 0 | — | Total billed GET requests for Standard storage. |
| `egress_gb` | `gib` | `0` | 0 | — | Monthly billed transfer to the public internet in binary GB before the shared allowance. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `storage_cost` | `(max(0 [gib_month], min(input(storage_gb), 51200 [gib_month]) - 0 [gib_month]) / 1 [gib_month] * 0.023 [usd] + max(0 [gib_month], min(input(storage_gb), 512000 [gib_month]) - 51200 [gib_month]) / 1 [gib_month] * 0.022 [usd] + max(0 [gib_month], input(storage_gb) - 512000 [gib_month]) / 1 [gib_month] * 0.021 [usd]) + input(ia_storage_gb) / 1 [gib_month] * 0.0125 [usd] + input(glacier_ir_storage_gb) / 1 [gib_month] * 0.004 [usd]` |
| `request_cost` | `input(put_requests) / 1000 [request] * 0.005 [usd] + input(get_requests) / 1000 [request] * 0.0004 [usd]` |
| `egress_cost` | `max(0 [gib], min(max(0 [gib], input(egress_gb) - 100 [gib]), 10240 [gib]) - 0 [gib]) / 1 [gib] * 0.09 [usd] + max(0 [gib], min(max(0 [gib], input(egress_gb) - 100 [gib]), 51200 [gib]) - 10240 [gib]) / 1 [gib] * 0.085 [usd] + max(0 [gib], min(max(0 [gib], input(egress_gb) - 100 [gib]), 153600 [gib]) - 51200 [gib]) / 1 [gib] * 0.07 [usd] + max(0 [gib], max(0 [gib], input(egress_gb) - 100 [gib]) - 153600 [gib]) / 1 [gib] * 0.05 [usd]` |
| `monthly_cost` | `ref(storage_cost) + ref(request_cost) + ref(egress_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `storage_cost` | `storage_cost` | quantity | `usd` |
| `request_cost` | `request_cost` | quantity | `usd` |
| `egress_cost` | `egress_cost` | quantity | `usd` |

## Conformance cases in the package

- Standard storage changes rates at 50 and 500 TB, while each additional storage class uses its own flat rate.
- The first 100 GB of eligible internet egress are free. Graduated rates apply to paid usage at 10, 50, and 150 TB.

## Provider sources

- <https://aws.amazon.com/s3/pricing/>
