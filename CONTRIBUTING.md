# Contributing pricing packs

1. Link the provider's published pricing or eligibility rules and state the effective reference dates.
2. Add or update the declarative pack. Include the units, adjustable inputs, cost formulas, and any eligibility or usage flags. Use exact decimal strings and an empty permissions array.
3. Include the defaults and relevant boundary cases in `conformance.json`. For rolling windows, include enough months to show a value crossing the threshold and then aging out.
4. Use a new pack version when changing published package bytes. Run `npm run build:docs` to regenerate the READMEs and `manifest.json` from the canonical JSON.
5. Run `npm test` and `node scripts/build_docs.mjs --check` and include the results in the change description.

Each fixture carries its `id`, `description`, number of monthly `periods`, and `inputs` object. An input override is a decimal string for every month or an array with one decimal string per month. `expected` contains one complete output-port map per month, with quantity values in their declared units and booleans as JSON booleans. The validator checks each result independently using 40-significant-digit decimal arithmetic and half-even rounding.

Keep `pack.json` in canonical JSON with recursively sorted object keys and no insignificant whitespace or trailing newline. The manifest hashes the bytes of this file, prefixed with `sha256:`.
