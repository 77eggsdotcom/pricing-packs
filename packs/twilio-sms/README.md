# @77eggs/twilio-sms

Monthly USD estimate for US local long-code SMS with separate inbound and outbound segment counts. The adjustable A2P 10DLC pass-through estimate applies to outbound segments. Includes local number rental. Excludes registration and campaign fees, inbound carrier charges, MMS, international messaging, and volume discounts.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:c9adae7641ae50bd028ad122f888cc97424d52c3ce39cdb2fab6a0b23872463d`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `base_sms_cost` | `1 [segment]`, `0.0083 [usd]` |
| `number_cost` | `1 [phone_number]`, `1.15 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `outbound_segments` | `segment` | `0` | 0 | — | Monthly billed outbound segment count after message encoding and segmentation. |
| `inbound_segments` | `segment` | `0` | 0 | — | Monthly billed inbound segment count after message encoding and segmentation. |
| `carrier_fee_per_segment` | `usd_per_segment` | `0.004` | 0 | — | Estimated average A2P 10DLC carrier pass-through in USD per outbound segment. |
| `local_numbers` | `phone_number` | `0` | 0 | — | Number of US local phone numbers rented throughout the month. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `base_sms_cost` | `(input(outbound_segments) + input(inbound_segments)) / 1 [segment] * 0.0083 [usd]` |
| `carrier_surcharge_cost` | `input(outbound_segments) * input(carrier_fee_per_segment)` |
| `number_cost` | `input(local_numbers) / 1 [phone_number] * 1.15 [usd]` |
| `monthly_cost` | `ref(base_sms_cost) + ref(carrier_surcharge_cost) + ref(number_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `base_sms_cost` | `base_sms_cost` | quantity | `usd` |
| `carrier_surcharge_cost` | `carrier_surcharge_cost` | quantity | `usd` |
| `number_cost` | `number_cost` | quantity | `usd` |

## Conformance cases in the package

- One thousand outbound segments cost $12.30 at the default base and carrier rates, before number rental.
- Inbound segments incur only the modeled base charge, and local numbers add $1.15 each per month.

## Provider sources

- <https://www.twilio.com/en-us/sms/pricing/us>
