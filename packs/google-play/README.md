# @77eggs/google-play

Google Play commissions on a monthly timeline. For enrolled publishers, the first $1 million of rolling 12-month gross revenue qualifies eligible in-app purchases for the reduced rate. Current-month subscriptions consume the remaining allowance before in-app purchases. Subscriptions keep their reduced rate across the threshold. The split-fee scenario removes five percentage points by default. Excludes calendar-year resets, market- and install-specific service fees, third-party billing charges, and taxes.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:12e709cf3f7f5c3f40983ebc6f3b1e88388cfd70f81303fea1f53e54966c26d9`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `under_1m_tier` | `1 [one]`, `1000000 [usd]` |
| `reduced_iap_revenue` | `1 [one]`, `1000000 [usd]` |
| `applied_billing_discount` | `1 [one]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `iap_gross_revenue` | `usd` | `0` | 0 | — | USD gross revenue from in-app purchases excluding auto-renewing subscriptions. |
| `subscription_gross_revenue` | `usd` | `0` | 0 | — | USD gross subscription revenue in the modeled month. |
| `enrolled_15_percent` | `one` | `1` | 0 | 1 | Set to 1 to apply the reduced rate to qualifying in-app purchases, or 0 to use only the standard rate on those purchases. |
| `use_alternative_billing` | `one` | `0` | 0 | 1 | Set to 1 to remove the configured Google Play billing charge from modeled rates, or 0 to include it. |
| `iap_standard_rate` | `one` | `0.3` | 0 | 1 | Fraction charged on in-app purchase revenue outside the reduced tier, including the billing component. |
| `reduced_rate` | `one` | `0.15` | 0 | 1 | Fraction charged on eligible in-app purchases and on subscriptions, including the billing component. |
| `billing_fee_discount` | `one` | `0.05` | 0 | 1 | Fraction removed from applicable rates when alternative billing is enabled. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `total_gross_revenue` | `input(iap_gross_revenue) + input(subscription_gross_revenue)` |
| `trailing_12m_gross` | `rolling_sum(total_gross_revenue, 12)` |
| `under_1m_tier` | `input(enrolled_15_percent) = 1 [one] AND ref(trailing_12m_gross) <= 1000000 [usd]` |
| `reduced_iap_revenue` | `if(input(enrolled_15_percent) = 1 [one], min(input(iap_gross_revenue), max(0 [usd], 1000000 [usd] - (ref(trailing_12m_gross) - input(iap_gross_revenue)))), 0 [usd])` |
| `applied_billing_discount` | `if(input(use_alternative_billing) = 1 [one], input(billing_fee_discount), 0 [one])` |
| `effective_reduced_rate` | `max(0 [one], input(reduced_rate) - ref(applied_billing_discount))` |
| `iap_commission` | `ref(reduced_iap_revenue) * ref(effective_reduced_rate) + (input(iap_gross_revenue) - ref(reduced_iap_revenue)) * max(0 [one], input(iap_standard_rate) - ref(applied_billing_discount))` |
| `subscription_commission` | `input(subscription_gross_revenue) * ref(effective_reduced_rate)` |
| `monthly_cost` | `ref(iap_commission) + ref(subscription_commission)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `iap_commission` | `iap_commission` | quantity | `usd` |
| `subscription_commission` | `subscription_commission` | quantity | `usd` |
| `trailing_12m_gross` | `trailing_12m_gross` | quantity | `usd` |
| `under_1m_tier` | `under_1m_tier` | boolean | `one` |

## Conformance cases in the package

- For enrolled publishers, in-app purchase volume is split across the 15% and 30% rates when the rolling window crosses $1 million.
- Auto-renewing subscriptions pay 15% at the default rate, including months above $1 million.
- Alternative billing removes five percentage points from each applicable rate at the default discount.

## Provider sources

- <https://support.google.com/googleplay/android-developer/answer/112622?hl=en>
