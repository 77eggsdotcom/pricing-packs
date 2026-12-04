# @77eggs/aws-ses

Monthly USD cost for outbound Amazon SES in US East (N. Virginia) with À la Carte or first-band Essentials send rates, attachment traffic, and standard dedicated IPs. Essentials volume discounts, other plan tiers, managed IPs, inbound mail, and temporary free allowances are outside this estimate.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:7e4b4f678614e6d2f13fef7471f80611d978eeec8bcefb3f861285e981753c37`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `email_cost` | `1000 [message]`, `0.1 [usd]`, `0.16 [usd]` |
| `addon_cost` | `1 [gib]`, `0.12 [usd]`, `1 [ip]`, `24.95 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `plan_tier` | `one` | `1` | 0 | 1 | Select 0 for À la Carte or 1 for Essentials. |
| `monthly_emails` | `message` | `0` | 0 | — | Monthly billable outbound emails, counted separately per recipient. |
| `attachment_gb` | `gib` | `0` | 0 | — | Monthly billable attachment traffic in GB. Supply billed outbound message data if modeling the full data charge. |
| `dedicated_ip_count` | `ip` | `0` | 0 | — | Number of standard dedicated IP addresses billed for the month. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `email_cost` | `input(monthly_emails) / 1000 [message] * if(input(plan_tier) = 0 [one], 0.1 [usd], 0.16 [usd])` |
| `addon_cost` | `input(attachment_gb) / 1 [gib] * 0.12 [usd] + input(dedicated_ip_count) / 1 [ip] * 24.95 [usd]` |
| `monthly_cost` | `ref(email_cost) + ref(addon_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `email_cost` | `email_cost` | quantity | `usd` |
| `addon_cost` | `addon_cost` | quantity | `usd` |

## Conformance cases in the package

- One thousand outbound messages cost $0.10 on À la Carte or $0.16 on Essentials before add-ons.
- Both tiers add $0.12 per GB of outgoing attachments and $24.95 per standard dedicated IP per month.

## Provider sources

- <https://aws.amazon.com/ses/pricing/>
