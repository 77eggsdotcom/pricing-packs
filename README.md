# 77eggs Pricing Packs

Versioned declarative pricing models with exact decimal conformance fixtures and links to the provider pricing sources. Each pack defines the usage meters, allowances, rates, formulas, and output ports for its reference interval.

Run `node scripts/validate.mjs` with Node.js 24 or later to verify the pack hashes, schemas, and fixture results. The validator uses Node.js built-ins, so setup works offline.

## Agent Skills

Follow the [Agent Skills install guide](skills/README.md) to connect your coding agent to 77eggs.

- [repo-to-economics](skills/repo-to-economics/SKILL.md) — Turn local repository evidence and usage totals into a cost and margin model.
- [author-pricing-pack](skills/author-pricing-pack/SKILL.md) — Author a declarative pack from vendor rates and verify its conformance cases.
- [77eggs-plus-vantage-finops](skills/77eggs-plus-vantage-finops/SKILL.md) — Export an approved budget to Vantage and reforecast from monthly actuals.

## Official packs (41)

| Pack | Version | JSON | Conformance |
| --- | --- | --- | --- |
| [@77eggs/anthropic-claude](packs/anthropic-claude/README.md) | 1.0.0 | [Pack](packs/anthropic-claude/pack.json) | [Fixtures](packs/anthropic-claude/conformance.json) |
| [@77eggs/apple-app-store](packs/apple-app-store/README.md) | 1.0.0 | [Pack](packs/apple-app-store/pack.json) | [Fixtures](packs/apple-app-store/conformance.json) |
| [@77eggs/appstore-google-play](packs/appstore-google-play/README.md) | 1.0.0 | [Pack](packs/appstore-google-play/pack.json) | [Fixtures](packs/appstore-google-play/conformance.json) |
| [@77eggs/aws-cloudfront](packs/aws-cloudfront/README.md) | 1.0.0 | [Pack](packs/aws-cloudfront/pack.json) | [Fixtures](packs/aws-cloudfront/conformance.json) |
| [@77eggs/aws-dynamodb](packs/aws-dynamodb/README.md) | 1.0.0 | [Pack](packs/aws-dynamodb/pack.json) | [Fixtures](packs/aws-dynamodb/conformance.json) |
| [@77eggs/aws-lambda](packs/aws-lambda/README.md) | 1.0.0 | [Pack](packs/aws-lambda/pack.json) | [Fixtures](packs/aws-lambda/conformance.json) |
| [@77eggs/aws-lambda-s3](packs/aws-lambda-s3/README.md) | 1.0.0 | [Pack](packs/aws-lambda-s3/pack.json) | [Fixtures](packs/aws-lambda-s3/conformance.json) |
| [@77eggs/aws-rds](packs/aws-rds/README.md) | 1.0.0 | [Pack](packs/aws-rds/pack.json) | [Fixtures](packs/aws-rds/conformance.json) |
| [@77eggs/aws-s3](packs/aws-s3/README.md) | 1.0.0 | [Pack](packs/aws-s3/pack.json) | [Fixtures](packs/aws-s3/conformance.json) |
| [@77eggs/aws-ses](packs/aws-ses/README.md) | 1.0.0 | [Pack](packs/aws-ses/pack.json) | [Fixtures](packs/aws-ses/conformance.json) |
| [@77eggs/azure-container-apps](packs/azure-container-apps/README.md) | 1.0.0 | [Pack](packs/azure-container-apps/pack.json) | [Fixtures](packs/azure-container-apps/conformance.json) |
| [@77eggs/clerk-auth](packs/clerk-auth/README.md) | 1.0.0 | [Pack](packs/clerk-auth/pack.json) | [Fixtures](packs/clerk-auth/conformance.json) |
| [@77eggs/cloudflare-d1](packs/cloudflare-d1/README.md) | 1.0.0 | [Pack](packs/cloudflare-d1/pack.json) | [Fixtures](packs/cloudflare-d1/conformance.json) |
| [@77eggs/cloudflare-durable-objects](packs/cloudflare-durable-objects/README.md) | 1.0.0 | [Pack](packs/cloudflare-durable-objects/pack.json) | [Fixtures](packs/cloudflare-durable-objects/conformance.json) |
| [@77eggs/cloudflare-kv](packs/cloudflare-kv/README.md) | 1.0.0 | [Pack](packs/cloudflare-kv/pack.json) | [Fixtures](packs/cloudflare-kv/conformance.json) |
| [@77eggs/cloudflare-observability](packs/cloudflare-observability/README.md) | 1.0.0 | [Pack](packs/cloudflare-observability/pack.json) | [Fixtures](packs/cloudflare-observability/conformance.json) |
| [@77eggs/cloudflare-queues](packs/cloudflare-queues/README.md) | 1.0.0 | [Pack](packs/cloudflare-queues/pack.json) | [Fixtures](packs/cloudflare-queues/conformance.json) |
| [@77eggs/cloudflare-r2](packs/cloudflare-r2/README.md) | 1.0.0 | [Pack](packs/cloudflare-r2/pack.json) | [Fixtures](packs/cloudflare-r2/conformance.json) |
| [@77eggs/cloudflare-workers](packs/cloudflare-workers/README.md) | 1.0.0 | [Pack](packs/cloudflare-workers/pack.json) | [Fixtures](packs/cloudflare-workers/conformance.json) |
| [@77eggs/cloudflare-workers-ai](packs/cloudflare-workers-ai/README.md) | 1.0.0 | [Pack](packs/cloudflare-workers-ai/pack.json) | [Fixtures](packs/cloudflare-workers-ai/conformance.json) |
| [@77eggs/cloudflare-workers-d1-r2](packs/cloudflare-workers-d1-r2/README.md) | 1.0.0 | [Pack](packs/cloudflare-workers-d1-r2/pack.json) | [Fixtures](packs/cloudflare-workers-d1-r2/conformance.json) |
| [@77eggs/deepgram-speech](packs/deepgram-speech/README.md) | 1.0.0 | [Pack](packs/deepgram-speech/pack.json) | [Fixtures](packs/deepgram-speech/conformance.json) |
| [@77eggs/fly-io](packs/fly-io/README.md) | 1.0.0 | [Pack](packs/fly-io/pack.json) | [Fixtures](packs/fly-io/conformance.json) |
| [@77eggs/gcp-cloud-run](packs/gcp-cloud-run/README.md) | 1.0.0 | [Pack](packs/gcp-cloud-run/pack.json) | [Fixtures](packs/gcp-cloud-run/conformance.json) |
| [@77eggs/google-gemini](packs/google-gemini/README.md) | 1.0.0 | [Pack](packs/google-gemini/pack.json) | [Fixtures](packs/google-gemini/conformance.json) |
| [@77eggs/google-play](packs/google-play/README.md) | 1.0.0 | [Pack](packs/google-play/pack.json) | [Fixtures](packs/google-play/conformance.json) |
| [@77eggs/modal-gpu](packs/modal-gpu/README.md) | 1.0.0 | [Pack](packs/modal-gpu/pack.json) | [Fixtures](packs/modal-gpu/conformance.json) |
| [@77eggs/namecheap-domains](packs/namecheap-domains/README.md) | 1.0.0 | [Pack](packs/namecheap-domains/pack.json) | [Fixtures](packs/namecheap-domains/conformance.json) |
| [@77eggs/neon-postgres](packs/neon-postgres/README.md) | 1.0.0 | [Pack](packs/neon-postgres/pack.json) | [Fixtures](packs/neon-postgres/conformance.json) |
| [@77eggs/openai-api](packs/openai-api/README.md) | 1.0.0 | [Pack](packs/openai-api/pack.json) | [Fixtures](packs/openai-api/conformance.json) |
| [@77eggs/openrouter](packs/openrouter/README.md) | 1.0.0 | [Pack](packs/openrouter/pack.json) | [Fixtures](packs/openrouter/conformance.json) |
| [@77eggs/paddle-mor](packs/paddle-mor/README.md) | 1.0.0 | [Pack](packs/paddle-mor/pack.json) | [Fixtures](packs/paddle-mor/conformance.json) |
| [@77eggs/polar-payments](packs/polar-payments/README.md) | 1.0.0 | [Pack](packs/polar-payments/pack.json) | [Fixtures](packs/polar-payments/conformance.json) |
| [@77eggs/resend-email](packs/resend-email/README.md) | 1.0.0 | [Pack](packs/resend-email/pack.json) | [Fixtures](packs/resend-email/conformance.json) |
| [@77eggs/revenuecat](packs/revenuecat/README.md) | 1.0.0 | [Pack](packs/revenuecat/pack.json) | [Fixtures](packs/revenuecat/conformance.json) |
| [@77eggs/stripe-payments](packs/stripe-payments/README.md) | 1.0.0 | [Pack](packs/stripe-payments/pack.json) | [Fixtures](packs/stripe-payments/conformance.json) |
| [@77eggs/supabase](packs/supabase/README.md) | 1.0.0 | [Pack](packs/supabase/pack.json) | [Fixtures](packs/supabase/conformance.json) |
| [@77eggs/turso-sqlite](packs/turso-sqlite/README.md) | 1.0.0 | [Pack](packs/turso-sqlite/pack.json) | [Fixtures](packs/turso-sqlite/conformance.json) |
| [@77eggs/twilio-sms](packs/twilio-sms/README.md) | 1.0.0 | [Pack](packs/twilio-sms/pack.json) | [Fixtures](packs/twilio-sms/conformance.json) |
| [@77eggs/upstash-redis](packs/upstash-redis/README.md) | 1.0.0 | [Pack](packs/upstash-redis/pack.json) | [Fixtures](packs/upstash-redis/conformance.json) |
| [@77eggs/vercel](packs/vercel/README.md) | 1.0.0 | [Pack](packs/vercel/pack.json) | [Fixtures](packs/vercel/conformance.json) |

## Stack presets (6)

The [stack definitions](stacks/presets.json) describe which packs and shared inputs to apply together.

### Cloudflare Full Stack

Model Workers, D1, R2, Durable Objects, Queues, and Observability for one Cloudflare account. The Workers subscription is charged once.

[@77eggs/cloudflare-workers](packs/cloudflare-workers/README.md) · [@77eggs/cloudflare-d1](packs/cloudflare-d1/README.md) · [@77eggs/cloudflare-r2](packs/cloudflare-r2/README.md) · [@77eggs/cloudflare-durable-objects](packs/cloudflare-durable-objects/README.md) · [@77eggs/cloudflare-queues](packs/cloudflare-queues/README.md) · [@77eggs/cloudflare-observability](packs/cloudflare-observability/README.md)

### Next.js, Supabase, and AI

Budget a Next.js SaaS on Vercel with Supabase, OpenAI inference, Resend email, and Stripe payments.

[@77eggs/vercel](packs/vercel/README.md) · [@77eggs/supabase](packs/supabase/README.md) · [@77eggs/openai-api](packs/openai-api/README.md) · [@77eggs/resend-email](packs/resend-email/README.md) · [@77eggs/stripe-payments](packs/stripe-payments/README.md)

### AWS Serverless SaaS

Price Lambda, S3, CloudFront, DynamoDB, SES, and Stripe. Enter public S3 egress and CloudFront viewer traffic in their respective meters.

[@77eggs/aws-lambda](packs/aws-lambda/README.md) · [@77eggs/aws-s3](packs/aws-s3/README.md) · [@77eggs/aws-cloudfront](packs/aws-cloudfront/README.md) · [@77eggs/aws-dynamodb](packs/aws-dynamodb/README.md) · [@77eggs/aws-ses](packs/aws-ses/README.md) · [@77eggs/stripe-payments](packs/stripe-payments/README.md)

### Mobile App Monetization

Model App Store and Google Play commissions, RevenueCat fees, and a Workers and D1 backend on one account plan.

[@77eggs/apple-app-store](packs/apple-app-store/README.md) · [@77eggs/google-play](packs/google-play/README.md) · [@77eggs/revenuecat](packs/revenuecat/README.md) · [@77eggs/cloudflare-workers](packs/cloudflare-workers/README.md) · [@77eggs/cloudflare-d1](packs/cloudflare-d1/README.md)

### AI Agent SaaS

Budget Claude and OpenAI inference, Cloudflare Workers and R2, Stripe fees, and Resend email. Enter each provider’s token usage separately.

[@77eggs/anthropic-claude](packs/anthropic-claude/README.md) · [@77eggs/openai-api](packs/openai-api/README.md) · [@77eggs/cloudflare-workers](packs/cloudflare-workers/README.md) · [@77eggs/cloudflare-r2](packs/cloudflare-r2/README.md) · [@77eggs/stripe-payments](packs/stripe-payments/README.md) · [@77eggs/resend-email](packs/resend-email/README.md)

### Indie SaaS on Fly.io

Model Fly.io hosting, Neon Postgres, Upstash Redis, Resend email, and Stripe fees.

[@77eggs/fly-io](packs/fly-io/README.md) · [@77eggs/neon-postgres](packs/neon-postgres/README.md) · [@77eggs/upstash-redis](packs/upstash-redis/README.md) · [@77eggs/resend-email](packs/resend-email/README.md) · [@77eggs/stripe-payments](packs/stripe-payments/README.md)

## Publish at .well-known/pricing-pack.json

Host the file at `https://vendor.example/.well-known/pricing-pack.json` and serve it over HTTPS on port 443 without a redirect. The verifier also accepts the direct HTTPS JSON URL. Keep the decoded response at or below 512 KiB.

A vendor manifest uses `schema_version: "1.0.0"` and a `packs` array containing complete declarative package documents. Each pack has `execution: "declarative"` and `permissions: []`. The `vendor` string and `signatures` object are optional.

For one pack, you can instead return the raw package document or an envelope with `pack` and an optional `signature`.

To sign a pack, compute the SHA-256 digest of its canonical JSON and prefix the lowercase hexadecimal digest with `sha256:`. Sign the UTF-8 bytes of that full string with the Ed25519 key registered to the verified publisher of the pack namespace. Encode the 64-byte signature as unpadded base64url. In a multi-pack manifest use the canonical hash as the key in `signatures`.

A signature tied to a verified publisher establishes the signer of the exact package. Each pack includes the provider source links and the reference interval for checking the modeled rates.

## License

The pack documents and the validator are available under the [MIT License](LICENSE).
