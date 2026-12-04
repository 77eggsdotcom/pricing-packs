# @77eggs/clerk-auth

Monthly USD estimate for one Clerk application on Hobby, Pro, or Business, based on monthly retained users and billable enterprise SSO connections. Hobby usage above its modeled limits is flagged. Organizations, Directory Sync, volume discounts, and optional add-ons are excluded.

Version **1.0.0** · **MIT** · Reference dates 2026-12-01 to 2027-12-01.

[Canonical package](pack.json) · [3 executable fixtures](conformance.json) · `sha256:4cf2516370dbea2acea4388f9f6e91308c2709e0932da0bee927d2cecabb2818`

## Rate table

Nonzero constants in the published formulas include rates, allowances, thresholds, and tier selectors. Adjustable rates are listed among the inputs.

| Formula node | Literal values and units |
| --- | --- |
| `base_cost` | `1 [one]`, `25 [usd]`, `2 [one]`, `300 [usd]` |
| `mru_overage_cost` | `1 [one]`, `2 [one]`, `50000 [mru]`, `1 [mru]`, `0.02 [usd]` |
| `sso_cost` | `1 [one]`, `2 [one]`, `1 [sso_connection]`, `75 [usd]` |
| `exceeds_free_tier` | `50000 [mru]` |

## Inputs

| Input | Unit | Default | Minimum | Maximum | Description |
| --- | --- | --- | --- | --- | --- |
| `plan_tier` | `one` | `1` | 0 | 2 | Select 0 for Hobby, 1 for Pro, or 2 for Business. |
| `monthly_retained_users` | `mru` | `0` | 0 | — | Monthly users who return at least 24 hours after signing up, per Clerk’s retention rule. |
| `extra_sso_connections` | `sso_connection` | `0` | 0 | — | Billable enterprise SSO connections above the paid plan’s included connection. |

## Formulas

| Node | Infix formula |
| --- | --- |
| `base_cost` | `if(input(plan_tier) = 1 [one], 25 [usd], if(input(plan_tier) = 2 [one], 300 [usd], 0 [usd]))` |
| `mru_overage_cost` | `if(input(plan_tier) = 1 [one] OR input(plan_tier) = 2 [one], max(0 [mru], input(monthly_retained_users) - 50000 [mru]) / 1 [mru] * 0.02 [usd], 0 [usd])` |
| `sso_cost` | `if(input(plan_tier) = 1 [one] OR input(plan_tier) = 2 [one], input(extra_sso_connections) / 1 [sso_connection] * 75 [usd], 0 [usd])` |
| `exceeds_free_tier` | `input(monthly_retained_users) > 50000 [mru] OR input(extra_sso_connections) > 0 [sso_connection]` |
| `monthly_cost` | `ref(base_cost) + ref(mru_overage_cost) + ref(sso_cost)` |

## Output ports

| Port | Node | Type | Unit |
| --- | --- | --- | --- |
| `monthly_cost` | `monthly_cost` | quantity | `usd` |
| `base_cost` | `base_cost` | quantity | `usd` |
| `mru_overage_cost` | `mru_overage_cost` | quantity | `usd` |
| `sso_cost` | `sso_cost` | quantity | `usd` |
| `exceeds_free_tier` | `exceeds_free_tier` | boolean | `one` |

## Conformance cases in the package

- 50,000 monthly retained users are included on each modeled plan.
- At 50,001 retained users, Hobby is flagged and Pro adds $0.02 to its $25 monthly fee.
- Each supplied billable SSO connection beyond the included connection adds $75 on paid plans.

## Provider sources

- <https://clerk.com/pricing>
