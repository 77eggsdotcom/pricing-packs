# 77eggs pricing pack specification

A pack is a versioned JSON document that prices one billing scope per modeled month. It identifies its `name`, `version`, `publisher`, `license`, `source_references`, reference dates, and `engine_compatibility`. Use `schema_version: "1.0.0"`, `kind: "pricing_pack"`, `execution: "declarative"`, and `permissions: []`. See the [Workers pack](packs/cloudflare-workers/pack.json) for a complete example.

## Inputs, outputs, and units

The `fragment` contains five keyed maps.

| Map | Contents |
| --- | --- |
| `units` | Each unit has a `dimension` map of base dimensions to integer exponents, a positive decimal `scale`, and a display `label`. |
| `inputs` | Each meter has a `unit`, title, definition, `role` (`decision`, `assumption`, or `reference`), and a shared scalar contract. Use `{ "kind": "scalar", "value": "0" }` for a default or `null` for an input that requires a value when used. Optional minimum, maximum, and locked settings constrain overrides. |
| `nodes` | Each node has a title, unit, `value_type` of `quantity` or `boolean`, tags, and an `expression` tree. |
| `output_ports` | Maps public names to node IDs. Each pack exposes a `monthly_cost` quantity. |
| `node_ports` | Use an empty object so the standalone evaluator can resolve every node in the pack. |

Multiply a quantity by its scale to get its value in base units. Additions and comparisons require compatible dimensions. Multiplication adds dimension exponents and division subtracts them. Use an empty dimension map for ratios. A rate per request can use `{ "currency": 1, "request": -1 }` so multiplying it by requests produces currency. Use canonical decimal strings for inputs, rates, quantities, and band thresholds. The evaluator rounds arithmetic to 40 significant digits with half-even ties and returns quantity strings in the output unit.

## Formula evaluation

`literal` reads `value` and `unit`, `input` reads `input_id`, and `ref` reads `node_id`. A formula can combine quantities with arithmetic, `min`, `max`, `ceil`, and `floor` or branch with comparisons and `if`. Same-month node references must form an acyclic graph. Each month uses its input overrides and the pack defaults. A scalar override applies to every month, and an array supplies one value per month.

A unit-scale `one` input with nonnegative whole-number minimum and maximum bounds is a selector when used exclusively in equality tests that enumerate its options. The last option may be the fallback branch. The standalone evaluator requires a whole number for selector defaults and overrides.

### Calendar periods and scheduled rates

Use a real `YYYY-MM-DD` date as the SDK's `options.start` or the CLI's `--start` to choose the first period. The first period starts on that date and ends at the first day of the following UTC month. Later periods cover full calendar months. SDK and CLI evaluations start on the first day of the current UTC month by default. `year()` (`{ "op": "year" }` in JSON) returns the UTC year of the period start as a dimensionless quantity.

`rate_schedule` takes a `unit` and 1–64 `entries` with strictly increasing `effective_from` dates and canonical decimal strings for `value`. A rate applies on its effective date and carries forward until the next rate. The first rate also applies before its effective date.

```json
{
  "op": "rate_schedule",
  "unit": "usd",
  "prorate": "days",
  "entries": [
    { "effective_from": "2026-12-01", "value": "0.015" },
    { "effective_from": "2027-03-15", "value": "0.0185" }
  ]
}
```

Place each `rate_schedule` in its own dedicated formula node with a distinct, descriptive `title` (for example `standard_storage_rate_new_payg` and `standard_storage_rate_existing_payg`), and reference it with `ref(...)` from conditional or arithmetic nodes. Ensure the pack’s `effective_until` date (when set) extends strictly beyond the latest scheduled `effective_from` date.

`prorate: "days"` is the default. For each segment of a period, multiply the rate by the number of UTC days it covers, then add those values and divide by the total days in the period. Each operation uses 40 significant digits and half-even rounding. The evaluator applies the unit scale to the resulting average. When there is no effective date inside the period, the period uses the rate active at its start without averaging. Use `prorate: "none"` to apply the period-start rate even when a new rate takes effect mid-period.

### Charge bands

A `charge` expression provides `quantity`, `included`, `base`, and `minimum` expressions, along with `quantity_unit`, `mode`, `bands`, and a unique `billing_key`. The billable amount is `max(0, quantity − included)`. The band `up_to` values measure billable quantity in `quantity_unit`. Use positive, strictly increasing finite bounds and one final `up_to: null` band. Each band’s `rate` expression has dimensions of money per unit of usage.

- `graduated` applies each rate to the billable amount within its band. For 120 billable units at 0.10 through 100 and 0.25 thereafter, the variable charge is 15.
- `volume` applies the first matching band’s rate to the entire billable amount. The same 120 units cost 30 at the second rate.
- To bill whole blocks, use `ceil(billable_usage / block_size)` as the quantity and price each block. Express bands in blocks and set `included` to zero if the allowance was already subtracted.

Add `base` to the variable charge, then apply the `minimum` as a floor. Reuse a shared charge through its node reference when several services draw from the same billing pool.

### Rolling and cumulative windows

`window_aggregate` reads one quantity `node_id` with `kind` set to `sum`, `avg`, `min`, or `max`. Set `window` to the number of months including the current one. Early months use the observations available so far. Omit `window` to include every observation from month one through the current month. Use a 12-month sum for a rolling annual eligibility threshold.

### Previous-period values

`previous` reads a quantity node `lag` months earlier. Set `lag` to an integer from 1 to 120 and provide an `initial` quantity with `value` and `unit` for months before that history is available. The initial unit must match the target node’s dimensions. Use this operator for balances and allowances that carry across billing periods.

## Hashes and conformance

Serialize `pack.json` with keys sorted recursively, array order preserved, and no whitespace outside strings or trailing newline. Hash the resulting UTF-8 bytes with SHA-256 and prefix the lowercase hexadecimal digest with `sha256:`. Use `canonicalJson` and `hashPack` to reproduce the manifest hash. Publish a new package version when the package bytes change.

In `conformance.json`, identify the pack and version and provide `cases` with `id`, `description`, monthly `periods`, `inputs`, and `expected`. Each expected map contains every output port for that month. Use decimal strings for quantities and JSON booleans for flags. Set an optional `start` date to test a scheduled change. Conformance cases and SDK diff samples default to `2026-12-01` so their results are reproducible. Exercise defaults, rate transitions, and any change in eligibility as observations enter or leave a window. Run `npm test` in the checkout. [Scheduled-rate conformance example](packs/cloudflare-r2/conformance.json)
