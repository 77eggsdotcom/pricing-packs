# @77eggs/paddle-mor

Paddle Merchant of Record standard pay-as-you-go Checkout fees in USD. Both fee rates can be overridden for contracted pricing. Excludes taxes collected from buyers, currency conversion, payouts, and special pricing for low-value or high-volume sales.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:0cd58c32ee254679e14a6d39f7e758d29128eb5e2927962b9826f404b8a24b7e`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `gross_revenue` | `usd` | `0` | 0 | — | USD monthly Checkout revenue on which Paddle charges a percentage fee. |
| `transaction_count` | `transaction` | `0` | 0 | — | Monthly count of Checkout transactions that incur a fixed fee. |
| `percentage_rate` | `one` | `0.05` | 0 | 1 | Fraction of gross Checkout revenue charged as a merchant-of-record fee. |
| `fixed_fee` | `usd_per_transaction` | `0.5` | 0 | — | USD fee per Checkout transaction. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `monthly_cost` | `input(gross_revenue) * input(percentage_rate) + input(transaction_count) * input(fixed_fee)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |

## Conformance cases in the package

- Zero revenue and transactions produce zero fees.
- At default rates, $1,000 from 20 Checkout transactions costs $60.

## Provider sources

- <https://www.paddle.com/pricing>
