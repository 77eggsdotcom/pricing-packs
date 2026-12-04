# @77eggs/stripe-payments

US Stripe card processing in USD with optional pay-as-you-go Billing, international card and currency conversion surcharges, no-code Stripe Tax, ACH Direct Debit, and received card disputes. Supply separate ACH volume and enter each card surcharge volume as a subset of gross card revenue. The model applies the ACH fee cap to pooled monthly volume. Excludes refund, payout, dispute response, and tax remittance amounts.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [2 executable fixtures](conformance.json) · `sha256:1f2bcf583e6ef9c98e665b1640cac10f4ba20049b3ada453e82a2c5c78df2291`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `international_fx_cost` | `0.015 [one]`, `0.01 [one]` |
| `tax_cost` | `0.005 [one]` |
| `ach_cost` | `0.008 [one]`, `5 [usd_per_transaction]` |
| `dispute_cost` | `15 [usd_per_transaction]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `gross_revenue` | `usd` | `0` | 0 | — | USD card payment volume before Stripe fees for the modeled month. |
| `transaction_count` | `transaction` | `0` | 0 | — | Monthly number of successfully charged card transactions. |
| `card_rate` | `one` | `0.029` | 0 | 1 | Fraction of gross card revenue charged as a processing fee. |
| `fixed_transaction_fee` | `usd_per_transaction` | `0.3` | 0 | — | USD processing fee per card transaction. |
| `billing_revenue` | `usd` | `0` | 0 | — | USD card revenue that also incurs Stripe Billing fees. Leave at zero if Billing is unused. Amounts are capped at gross card revenue. |
| `billing_rate` | `one` | `0.007` | 0 | 1 | Fraction of eligible volume charged for Stripe Billing on the pay-as-you-go plan. |
| `international_revenue` | `usd` | `0` | 0 | — | USD gross card volume from international cards. Amounts are capped at gross card revenue. |
| `fx_conversion_revenue` | `usd` | `0` | 0 | — | USD gross card volume requiring currency conversion. Amounts are capped at gross card revenue. |
| `tax_revenue` | `usd` | `0` | 0 | — | USD gross card volume eligible for Stripe Tax transaction fees. Amounts are capped at gross card revenue. |
| `ach_revenue` | `usd` | `0` | 0 | — | USD ACH Direct Debit volume. Exclude this volume from gross card revenue. |
| `ach_transactions` | `transaction` | `0` | 0 | — | Monthly count of ACH Direct Debit payments used to calculate the pooled fee cap. |
| `dispute_count` | `transaction` | `0` | 0 | — | Count of new card disputes received in the modeled month. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `processing_cost` | `input(gross_revenue) * input(card_rate) + input(transaction_count) * input(fixed_transaction_fee)` |
| `billing_cost` | `min(input(gross_revenue), input(billing_revenue)) * input(billing_rate)` |
| `international_fx_cost` | `min(input(gross_revenue), input(international_revenue)) * 0.015 [one] + min(input(gross_revenue), input(fx_conversion_revenue)) * 0.01 [one]` |
| `tax_cost` | `min(input(gross_revenue), input(tax_revenue)) * 0.005 [one]` |
| `ach_cost` | `min(input(ach_revenue) * 0.008 [one], input(ach_transactions) * 5 [usd_per_transaction])` |
| `dispute_cost` | `input(dispute_count) * 15 [usd_per_transaction]` |
| `monthly_cost` | `ref(processing_cost) + ref(billing_cost) + ref(international_fx_cost) + ref(tax_cost) + ref(ach_cost) + ref(dispute_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `processing_cost` | `processing_cost` | quantity | `usd` |
| `billing_cost` | `billing_cost` | quantity | `usd` |
| `international_fx_cost` | `international_fx_cost` | quantity | `usd` |
| `tax_cost` | `tax_cost` | quantity | `usd` |
| `ach_cost` | `ach_cost` | quantity | `usd` |
| `dispute_cost` | `dispute_cost` | quantity | `usd` |

## Conformance cases in the package

- Zero processing and zero Billing volume produce zero fees.
- Domestic card fees include both 2.9% of gross processed revenue and $0.30 per transaction.
- Stripe Billing adds 0.7% only to the designated Billing volume.
- International card and conversion surcharges add 1.5% and 1% on their respective card volumes. Stripe Tax adds 0.5% on eligible card volume.
- ACH fees are the lesser of 0.8% of ACH volume and $5 per ACH payment. Each received card dispute adds $15.

## Provider sources

- <https://stripe.com/pricing>
- <https://stripe.com/billing/pricing>
- <https://stripe.com/tax/pricing>
- <https://stripe.com/pricing/local-payment-methods>
