# @77eggs/namecheap-domains

Amortizes annual domain fees over twelve equal months. Defaults use Namecheap’s regular USD .com registration, renewal, and ICANN fees. Override rates for other TLDs and enter any annual SSL or DNS add-on charge per active domain. Promotions, volume discounts, and taxes are outside this estimate.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:5c80c084a5cbff449c6792c4dc26c1bd6f59cc547e69d5cbaf67448ef219cfa1`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `monthly_cost` | `12 [one]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `active_domains` | `domain` | `0` | 0 | — | Total active domains whose annual costs are represented in the month. |
| `first_year_domains` | `domain` | `0` | 0 | — | Subset of active domains in their initial registration year. Amounts are capped at active domains. |
| `registration_price` | `usd_per_domain` | `15.98` | 0 | — | Regular first-year USD registration price per domain, before the ICANN fee. |
| `renewal_price` | `usd_per_domain` | `19.98` | 0 | — | Regular annual USD renewal price per domain, before the ICANN fee. |
| `icann_fee` | `usd_per_domain` | `0.2` | 0 | — | USD annual ICANN fee per domain. Set to zero for a TLD without this fee or a price that already includes it. |
| `annual_ssl_dns_add_on` | `usd_per_domain` | `0` | 0 | — | Combined annual USD cost of optional SSL and DNS services per active domain. Use an average for a mixed portfolio. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `monthly_cost` | `(min(input(active_domains), input(first_year_domains)) * input(registration_price) + (input(active_domains) - min(input(active_domains), input(first_year_domains))) * input(renewal_price) + input(active_domains) * (input(icann_fee) + input(annual_ssl_dns_add_on))) / 12 [one]` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |

## Conformance cases in the package

- Zero active domains produce zero monthly cost.
- Twelve .com renewals at $19.98 plus the annual $0.20 ICANN fee amortize to $20.18 per month.
- First-year domains receive the registration rate, and optional SSL or DNS fees apply to active domains.

## Provider sources

- <https://www.namecheap.com/support/knowledgebase/article.aspx/10840/2201/com-price-change-november-1-2026/>
- <https://www.namecheap.com/domains/full-tld-list/>
