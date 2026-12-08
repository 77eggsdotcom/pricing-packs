---
name: repo-to-economics
description: Build a 77eggs cost, pricing, or margin model from a local repository and approved usage aggregates. Use when comparing architectures, projecting operating costs, or solving for a sustainable price.
---

# Turn a repository into an economics model

## Inspect inputs locally

1. Identify the app, environments, alternatives to compare, reporting currency, period, and decision target. Ask which workload and plan are in use where the repository cannot establish them.
2. Inspect only relevant nonsecret declarations in `wrangler.jsonc`, `wrangler.toml`, `package.json`, `vercel.json`, `fly.toml`, `Dockerfile`, `prisma/schema.prisma`, and `drizzle.config.*`. Use dependency names, deployment settings, service imports, and binding types to identify providers. Inspect configuration through an allowlisted local extraction that emits provider names, resource types, and safe settings. A package dependency or binding is evidence of wiring. Confirm whether the deployment uses it and on which billing plan.
3. Never read or upload raw API keys, `.env` or secret-file contents, raw customer or billing records, or identifiable usage logs. Never echo environment variables or whole configuration files. Ask for a sanitized manifest when a file mixes relevant configuration with secret values. Keep repository files and source-system access in the user's environment.
4. Derive Bring Your Own Aggregates locally from pre-aggregated telemetry, sanitized reports, or a trusted warehouse query returning totals. Use a monthly total for requests, storage, egress, token usage by provider and model, active seats, billed transactions, or revenue as needed. Retain each total's unit, period, population, measurement basis, and status as measured or estimated. Preserve the finer billing meter when a per-day cap, cache class, or peak matters. Send only the authorized aggregates and the minimum model assumptions. Make missing values visible and vary uncertain inputs within defensible bounds.

## Choose packs for the observed stack

| Local evidence | Official pack names |
| --- | --- |
| Cloudflare Workers, bindings, and observability settings | `@77eggs/cloudflare-workers`, `@77eggs/cloudflare-d1`, `@77eggs/cloudflare-r2`, `@77eggs/cloudflare-durable-objects`, `@77eggs/cloudflare-kv`, `@77eggs/cloudflare-queues`, `@77eggs/cloudflare-observability`, `@77eggs/cloudflare-workers-ai` |
| Vercel or Fly.io deployment | `@77eggs/vercel`, `@77eggs/fly-io` |
| Prisma or Drizzle with a confirmed hosted database | `@77eggs/supabase`, `@77eggs/neon-postgres`, `@77eggs/turso-sqlite`, `@77eggs/aws-rds` |
| External inference and GPU calls | `@77eggs/openai-api`, `@77eggs/anthropic-claude`, `@77eggs/google-gemini`, `@77eggs/modal-gpu` |
| Stripe Payments, Resend, or Clerk | `@77eggs/stripe-payments`, `@77eggs/resend-email`, `@77eggs/clerk-auth` |

Use `pack_search` with `arguments.scope` set to `"official"` and `pack_inspect` with the exact `arguments.package_hash`. Check the version, sources, rate effective dates, region, billing meters, and input and output port units. For credential-free discovery, the official JSON manifest lists packs, hashes, and stack presets. Docker and ORM manifests can narrow the possibilities. Ask which hosting or database service actually bills the deployment. [Official JSON manifest](https://77eggs.com/packs/manifest.json)

Use a stack only when all its components fit the workload. The following presets are available from `GET /v1/packs/stacks`.

| Preset ID | Billing scope |
| --- | --- |
| `cloudflare-full-stack` | Workers, D1, R2, Durable Objects, Queues, Observability |
| `nextjs-vercel-supabase-ai` | Vercel, Supabase, OpenAI, Resend, Stripe |
| `aws-serverless-saas` | Lambda, S3, CloudFront, DynamoDB, SES, Stripe |
| `mobile-app-monetization` | App Store, Google Play, RevenueCat, Workers, D1 |
| `ai-agent-saas` | Claude, OpenAI, Workers, R2, Stripe, Resend |
| `indie-fly-neon-stripe` | Fly.io, Neon, Upstash Redis, Resend, Stripe |
| `mobile-paywall-monetization` | Superwall, App Store, Google Play, Workers, D1 |
| `ai-usage-billing-stack` | Lago, Stripe, OpenAI, Workers, D1 |

Use individual packs for uncovered services. Bind a shared plan input where a subscription spans multiple products. Budget shared base fees and included allowances once per billing pool.

## Build and propose the model

1. Connect to `https://77eggs.com/mcp` with OAuth 2.1. Read `tools/list` for schemas and run `workspace_whoami` to identify `arguments.org_id`. Confirm the workspace and use `project_list` to select the project. If the user wants a new project, use `project_create` with `payload.title` and `payload.description`, then take the returned project ID. The workflow needs `models:read` and `models:write`, `runs:evaluate` for calculations, `projects:write` for project creation, and `snapshots:write` if saving a snapshot. [MCP setup](https://77eggs.com/agents#mcp-setup)
2. Draft a complete `ModelDocument` with a monthly timeline and declared dimensional units. Define candidates for the current and proposed choices, scenarios for demand uncertainty, a profile for starting assumptions, and a study with an explicit reference candidate. Classify each input as `decision` for a choice the team controls, `assumption` for an uncertain external driver, or `reference` for a fixed external rate or tariff. Record data origins separately. Use separate quantities for revenue, direct service costs, fixed overhead, and profit. Divide gross profit by revenue in a dimensionless margin metric that handles zero revenue explicitly. Use canonical decimal strings for economic values. Consult the advertised schemas and the modeling guide listed by MCP for required fields.
3. Send `payload.document` to `model_validate`. For a new model, call `model_create` with `payload.project_id` from step 1 and the validated `payload.document`. In an existing model, use `model_get` to read the current saved revision. Canonical calls take `arguments.org_id` and `arguments.payload`. Canonical mutations also take a 16–128 character `arguments.mutation_key`. Reuse that key only when retrying the same intent.
4. Propose a matching stack via `pack_apply_stack` using `arguments.model_id`, `arguments.base_revision_id`, and `arguments.preset_id`. Give separate installations distinct `arguments.namespace_prefix` values. For `pack_apply`, set `arguments.model_id`, `arguments.base_revision_id`, `arguments.namespace`, and the exact `arguments.package_hash`. Bind compatible drivers with `arguments.input_bindings` or `arguments.node_bindings` and connect cost outputs with `arguments.wire_outputs`. Use `arguments.target_candidate_id` for charges that apply to one choice. Use the returned stack cost node or expanded output port IDs when wiring totals.
5. Keep pack applications in proposal mode by default. Review each change with `changeset_preview` and the returned Workbench link. A pack proposal is based on a saved revision. If several dependent installations are needed, continue against the new saved head after approval of each change. For measured aggregate calibration, submit an authorized `SnapshotDocument` as `payload.document` to `snapshot_submit` and bind its returned snapshot identity and hash in the model profile.
6. Propose the final assumptions and formula wiring with `changeset_propose` on the current `payload.base_revision_id`. Supply `payload.model_id`, `payload.reason`, `payload.unlock_inputs` (empty unless approved), and either `payload.patch` or `payload.replacement`. Preserve the pack pins in the revised document. Use `changeset_preview` with `payload.changeset_id`, `payload.study_id`, and shared and candidate overrides (empty objects if unused). Inspect unknown values, feasibility, deltas, and the provenance behind cost and margin. Leave the final proposal for review unless the user has authorized commitment.

## Run and share the evidence

- On an approved saved revision, run `evaluation_create` with `payload.model_id`, `payload.revision_id`, `payload.study_id`, `payload.engine_version`, `payload.shared_overrides`, and `payload.candidate_overrides`. Discover the engine version from `GET /v1/capabilities`. Poll the receipt via `job_get` with `payload.job_id`. On success, use `job.result_id` as `payload.run_id` in `run_get`.
- Use `simulation_sensitivity` on one saved study cell with `payload.metric_id` and relevant `payload.inputs` to rank one-at-a-time swings. Call out `crosses_zero: true` as a break-even risk. Use `simulation_montecarlo` on that cell with `payload.metric_ids`, `payload.distributions` for upstream `assumption` inputs only, and a reproducible `payload.seed` to quantify joint uncertainty. Both take the model, revision, study, candidate, scenario, and profile IDs in the payload. Report modeled percentiles and feasibility alongside their assumptions. Never invent certainty or confidence percentages from input roles or evidence counts.
- Use `solve_create` with the same evaluation selection in `payload.evaluation`, a scalar price in `payload.variables` with `range.step: "0.01"`, a target in `payload.targets`, `payload.objective`, and `payload.require_all_cells: true`. Restrict to relevant candidate, scenario, and profile IDs. On success, use `job.result_id` as `payload.solve_id` in `solve_get`. Inspect the binding metric, cell, and signed slack. Test the adjacent cent when claiming a boundary and distinguish sampled feasibility from an exhaustive grid result.
- If report delivery is requested, get the pinned run or revision through `report_bundle_get` with `arguments.model_id` and the matching selection. Use `bundle.metric_provenance` to show the inputs and their evidence for each reported metric. Render the returned figures from `window.__EGGS77_REPORT_DATA__` with inline CSS, JavaScript, and SVG in a self-contained HTML file. Keep HTML free of remote resources, external URLs, and network calls. With approval to host the figures in the organization, call `report_publish` with the same selection, `arguments.revision_id`, `arguments.title`, `arguments.html`, and `arguments.mode: "hosted"`. Share the returned `result.workbench_url` with authorized readers. The sandbox URL is a short-lived private capability. Public or unlisted sharing is a separate permissioned action. Public shares redact tenant provenance and private or unlisted pack names from the injected bundle. Render links only when present and keep private metadata out of the authored HTML.

Return the exact Workbench review link with the decision, pack versions or hashes, key assumptions, unknowns, and any results from the approved revision. Use the returned `result.workbench_url` for pack proposals. For the raw changeset, use `https://77eggs.com/?org=<org-id>&model=<model-id>&view=document&docTab=changesets&changeset=<changeset-id>` with URL-encoded IDs from the response.
