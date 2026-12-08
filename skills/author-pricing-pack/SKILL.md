---
name: author-pricing-pack
description: Translate published vendor prices into a permissionless 77eggs pricing pack with dimensional formulas and conformance cases. Use when adding a vendor meter or revising an existing rate card.
---

# Author a declarative pricing pack

## Read the vendor rates

Open the authoritative pricing page and any referenced billing or plan documentation. Record the plan, region, currency, effective dates, exact table rows, included quantities, billing cadence, minimums, and rounding or exclusivity rules. Keep the public source URLs in `author.source_references`. Mark undocumented bounds or negotiated prices as explicit assumptions or exclusions. For an update, use `pack_inspect` to obtain the pinned old document, version, and hash before editing.

## Model the actual billing rules

- Classify each input as `decision` for a choice the team controls, `assumption` for uncertain external behavior such as usage, or `reference` for a published tariff or other fixed external rate. Record the data source separately from the role.
- Specify one billable population per input. Define units with dimensions and scales. A price per request has dimension `{ "currency": 1, "request": -1 }` when request counts use `{ "request": 1 }`. Declare the billed currency and make any exchange-rate assumption explicit. Keep decimal quantities and rates as canonical strings.
- Use `charge(...)` for included quantity, base, minimum, and bands. Select graduated or volume mode according to the rate schedule and encode any block rounding at the billed meter. Give shared plan fees one billing pool. Use separate meters when the vendor bills cache hits and misses, or ingress and egress, at different rates.
- Use `op: "rate_schedule"` (and `op: "year"` when rules key on the UTC calendar year) for published future vendor rate changes. Give every `rate_schedule` its own dedicated formula node whose `title` clearly identifies the plan, tier, or cohort (for example `standard_storage_rate_new_payg` vs. `standard_storage_rate_existing_payg`), and reference those nodes via `ref(...)` inside any conditional selector node—never inline two `rate_schedule` expressions inside a single `if` node. Set `effective_until` strictly past the latest scheduled `effective_from` date, and include multi-month conformance cases with explicit `start` dates covering the transition month (and day-proration when a change takes effect mid-month).
- Use the `op: "window_aggregate"` expression for rolling ceilings or trailing totals, such as the result of `rolling_sum(eligible_revenue, 12)` in a monthly study. Specify whether the cliff applies at equality, in the crossing period, or from the next period. Use `previous(...)` when prior-period state matters. Expose a boolean node and port such as `output_ports.exceeds_free_tier` for violations. Supply quantity ports for costs and other billable measurements.
- Choose an owned package namespace and a new version for changed content. Common integration fields include `author.units`, `author.inputs`, `author.node_ports`, `author.nodes` with infix `formula`, and `author.output_ports` mapping output IDs to nodes. Use `kind: "pricing_pack"` and `license: "MIT"` for a contributed rate card. Use MCP resource discovery to find the pricing packs and formulas and rollups references for live examples and operator syntax.

## Verify with the engine

1. Connect to `https://77eggs.com/mcp` and call `workspace_whoami` to choose an organization with `models:write`. Call `pack_author` with `arguments.org_id` and `arguments.author`. Include executable fixtures as objects in `author.conformance_cases`. Each has a `description` and `fixture.expected_outputs` keyed by output port, with `fixture.inputs` and `fixture.node_ports` as applicable. Check values just below, at, and just above each threshold, zero usage, minimum charges, billed-block rounding, and the first overage. Expected quantities are exact decimal strings in the output unit. Expected flags are booleans.
2. Each authoring fixture evaluates one period. For rolling windows and delayed cliff changes, retain multi-period conformance samples alongside the pack. Each sample in the `cases` array supplies an `id`, `inputs` (decimal strings or one string per period), `periods`, and exact `expected` outputs. Include the period before a threshold crossing and the period when the allowance resets.
3. Save the returned package document and canonical hash. The infix authoring path compiles a permissionless JSON `PackageDocument`. If submitting JSON directly, use `arguments.document` and set `execution: "declarative"` and `permissions: []`. Keep executable conformance inputs in the authoring fixtures and repository tests since the returned package retains their descriptions. Use `pack_inspect` to verify the saved private release and its exact built formulas.
4. For a standalone catalog pack, compare the published and proposed documents with the pricing pack SDK. Run the example from the pricing packs checkout using Node.js 24 or later. Review structural changes and exact period and port deltas. Explain interface changes and thresholds crossed in the review.

   ```sh
   node --input-type=module <<'NODE'
   import { readFileSync } from 'node:fs';
   import { diffPacks } from '@77eggs/pricing-packs';

   const read = path => JSON.parse(readFileSync(path, 'utf8'));
   const samples = read('conformance.json').cases.map(({ id, inputs, periods }) => ({ id, inputs, months: periods }));
   const report = diffPacks(read('before.json'), read('after.json'), { samples });
   console.log(JSON.stringify(report, null, 2));
   NODE
   ```

When you report the pack's impact in a model, get a bundle with `report_bundle_get` and read `bundle.metric_provenance` to identify the rates and inputs behind each result. Quote exact Tornado swings and call out `crosses_zero: true` as a break-even risk. Sample upstream `assumption` inputs in Monte Carlo and test tariff changes explicitly in what-if or Tornado runs. Use engine results for probability statements and keep invented certainty or confidence percentages out of the report.

For hosted HTML, render data from `window.__EGGS77_REPORT_DATA__`. Public shares redact tenant provenance and private or unlisted pack names from that bundle. Render links only when present and keep private names, identifiers, and URLs out of the authored HTML.

## Prepare distribution

- **Repository contribution.** Prepare a PR with the new pack document, source links, hashes, fixtures, and before/after evidence in the standalone pricing packs checkout. Run `node scripts/validate.mjs` from that checkout. Use its contributor guide for file layout and metadata. Submit the PR when authorized. [77eggs pricing packs repository](https://github.com/77eggsdotcom/pricing-packs)
- **Vendor-hosted manifest.** With the vendor's approval, serve the final declarative document over HTTPS at `/.well-known/pricing-pack.json` without redirects, within the verifier's 512 KiB limit. The manifest uses `schema_version: "1.0.0"`, a `packs` array, and an optional `signatures` map keyed by canonical package hash. A vendor with a verified publisher can sign the UTF-8 hash including its `sha256:` prefix locally with Ed25519 and encode the signature as unpadded base64url. Keep the signing key local. Check the public manifest, hash, and signature with the verifier before any promotion. For registry publication, `pack_publish` with `scope: "verified_vendor"` takes `arguments.publisher_handle`, `arguments.package_hash`, and `arguments.signature_ed25519`. Require permission for publication. [Verify external pack](https://77eggs.com/packs?tab=verify) · [Declarative packs guide](https://77eggs.com/docs/packs)

Return the exact pack name, version, hash, passing fixtures, modeled coverage, and the review or verification link.
