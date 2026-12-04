# @77eggs/resend-email

Monthly USD estimate for Resend transactional email. The model selects Pro above the Free monthly or supplied peak daily quota. Enable Scale to select it directly. Paid overages use the catalog rate for each started block of 1,000 emails and assume pay-as-you-go is enabled. Enter add-ons that the account is eligible to purchase. Marketing subscriptions, add-on eligibility checks, and custom contracts are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:19dfd80057933fc580596c4127c58fbf166c1fa737299b91a0562f085d997cc7`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `exceeds_free_tier` | `100 [email]` |
| `base_cost` | `1 [one]`, `90 [usd]` |
| `overage_emails` | `1 [one]`, `100000 [email]` |
| `overage_cost` | `1000 [email]`, `1 [one]`, `0.6 [usd]` |
| `monthly_cost` | `1 [ip]`, `30 [usd]`, `1 [domain_pack]`, `20 [usd]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `monthly_emails` | `email` | `0` | 0 | — | Monthly quota usage counting each outbound recipient, including bounced sends, and each inbound email. |
| `free_tier_limit` | `email` | `3000` | 0 | — | Monthly quota for the $0 plan, which also has a 100-email daily cap. |
| `pro_base_fee` | `usd` | `20` | 0 | — | Monthly subscription fee above the Free quota. Defaults to Pro. |
| `pro_included_emails` | `email` | `50000` | 0 | — | Monthly email quota included in the paid plan base fee. Defaults to Pro. |
| `overage_per_1k_emails` | `usd` | `0.9` | 0 | — | USD charged for each started block of 1,000 emails above the paid quota. |
| `scale_tier_enabled` | `one` | `0` | 0 | 1 | Set to 1 to select Scale with its own base price, quota, and overage rate. |
| `peak_daily_emails` | `email` | `0` | 0 | — | Largest daily send volume in the month. Set to zero when a daily peak is unavailable. |
| `dedicated_ip_count` | `ip` | `0` | 0 | — | Number of eligible dedicated IP add-ons billed monthly. |
| `extra_domain_packs` | `domain_pack` | `0` | 0 | — | Number of eligible additional domain packs billed monthly. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `exceeds_free_tier` | `input(monthly_emails) > input(free_tier_limit) OR input(peak_daily_emails) > 100 [email]` |
| `base_cost` | `if(input(scale_tier_enabled) = 1 [one], 90 [usd], if(ref(exceeds_free_tier), input(pro_base_fee), 0 [usd]))` |
| `overage_emails` | `max(0 [email], input(monthly_emails) - if(input(scale_tier_enabled) = 1 [one], 100000 [email], input(pro_included_emails)))` |
| `overage_cost` | `ceil(ref(overage_emails) / 1000 [email]) * if(input(scale_tier_enabled) = 1 [one], 0.6 [usd], input(overage_per_1k_emails))` |
| `monthly_cost` | `ref(base_cost) + ref(overage_cost) + input(dedicated_ip_count) / 1 [ip] * 30 [usd] + input(extra_domain_packs) / 1 [domain_pack] * 20 [usd]` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `base_cost` | `base_cost` | quantity | `usd` |
| `overage_cost` | `overage_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- The Free tier costs $0 through 3,000 emails, and Pro costs $20 from 3,001 through 50,000 emails.
- At 50,001 emails the first overage block costs $0.90, making the total $20.90.
- At 75,000 emails the 25 overage blocks cost $22.50, making the total $42.50.
- A supplied peak above 100 emails per day exceeds Free and selects Pro even below the monthly quota.
- Scale costs $90 through 100,000 emails and adds $0.60 for each started block of 1,000 additional emails.
- Each dedicated IP adds $30 per month and each extra domain pack adds $20 per month.

## Provider sources

- <https://resend.com/pricing>
