# @77eggs/aws-lambda-s3

Public USD rates in US East (N. Virginia) for x86 on-demand Lambda, S3 Standard storage, and internet egress. Enter usage for the billing pools so the Lambda free tier and AWS-wide 100 GB data transfer allowance apply once. S3 uses binary billing GB. S3 API requests, storage classes, free-plan credits, and negotiated rates are outside this estimate.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:79e1cb6decdd9bfe7a60e36fa36b2d36a0a351a5d1f7d61d7e9cfaa647948b47`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `lambda_cost` | `1000000 [request]`, `0.2 [usd]`, `400000 [gib_second]`, `6000000000 [gib_second]`, `1 [gib_second]`, `0.0000166667 [usd]`, `15000000000 [gib_second]`, `0.000015 [usd]`, `0.0000133334 [usd]` |
| `storage_cost` | `51200 [gib_month]`, `1 [gib_month]`, `0.023 [usd]`, `512000 [gib_month]`, `0.022 [usd]`, `0.021 [usd]` |
| `egress_cost` | `100 [gib]`, `10240 [gib]`, `1 [gib]`, `0.09 [usd]`, `51200 [gib]`, `0.085 [usd]`, `153600 [gib]`, `0.07 [usd]`, `0.05 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `monthly_requests` | `request` | `0` | 0 | — | Monthly x86 on-demand Lambda billed requests. Include payload units where AWS counts additional requests. |
| `lambda_gb_seconds` | `gib_second` | `0` | 0 | — | Monthly x86 on-demand Lambda duration in billed GB-seconds. Sum memory in binary GB times billed invocation duration. |
| `storage_gb` | `gib_month` | `0` | 0 | — | S3 Standard storage in average billed binary GB-month. One TB equals 1,024 billing GB. |
| `egress_gb` | `gib` | `0` | 0 | — | Monthly transfer to the public internet from the modeled AWS billing pool in binary GB. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `lambda_cost` | `max(0 [request], input(monthly_requests) - 1000000 [request]) / 1000000 [request] * 0.2 [usd] + (max(0 [gib_second], min(max(0 [gib_second], input(lambda_gb_seconds) - 400000 [gib_second]), 6000000000 [gib_second]) - 0 [gib_second]) / 1 [gib_second] * 0.0000166667 [usd] + max(0 [gib_second], min(max(0 [gib_second], input(lambda_gb_seconds) - 400000 [gib_second]), 15000000000 [gib_second]) - 6000000000 [gib_second]) / 1 [gib_second] * 0.000015 [usd] + max(0 [gib_second], max(0 [gib_second], input(lambda_gb_seconds) - 400000 [gib_second]) - 15000000000 [gib_second]) / 1 [gib_second] * 0.0000133334 [usd])` |
| `storage_cost` | `max(0 [gib_month], min(input(storage_gb), 51200 [gib_month]) - 0 [gib_month]) / 1 [gib_month] * 0.023 [usd] + max(0 [gib_month], min(input(storage_gb), 512000 [gib_month]) - 51200 [gib_month]) / 1 [gib_month] * 0.022 [usd] + max(0 [gib_month], input(storage_gb) - 512000 [gib_month]) / 1 [gib_month] * 0.021 [usd]` |
| `egress_cost` | `max(0 [gib], min(max(0 [gib], input(egress_gb) - 100 [gib]), 10240 [gib]) - 0 [gib]) / 1 [gib] * 0.09 [usd] + max(0 [gib], min(max(0 [gib], input(egress_gb) - 100 [gib]), 51200 [gib]) - 10240 [gib]) / 1 [gib] * 0.085 [usd] + max(0 [gib], min(max(0 [gib], input(egress_gb) - 100 [gib]), 153600 [gib]) - 51200 [gib]) / 1 [gib] * 0.07 [usd] + max(0 [gib], max(0 [gib], input(egress_gb) - 100 [gib]) - 153600 [gib]) / 1 [gib] * 0.05 [usd]` |
| `monthly_cost` | `ref(lambda_cost) + ref(storage_cost) + ref(egress_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `lambda_cost` | `lambda_cost` | quantity | `usd` |
| `storage_cost` | `storage_cost` | quantity | `usd` |
| `egress_cost` | `egress_cost` | quantity | `usd` |

## Conformance cases in the package

- One million Lambda requests, 400,000 Lambda GB-seconds, and 100 GB of egress fit within the included allowances.
- Additional Lambda compute is billed in tiers at 6 and 15 billion billable GB-seconds.
- S3 Standard crosses storage price bands at 50 and 500 TB, and paid egress at 10, 50, and 150 TB.

## Provider sources

- <https://aws.amazon.com/lambda/pricing/>
- <https://aws.amazon.com/s3/pricing/>
- <https://aws.amazon.com/ec2/pricing/on-demand/#Data_Transfer>
- <https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier.html>
