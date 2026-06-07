---
name: Stripe Replit connector + billing
description: Non-obvious facts about the Replit-managed Stripe connector payload and deterministic plan selection.
---

# Stripe Replit connector + billing

## Live connector settings key names
The live Replit Stripe connector payload (`/api/v2/connection?include_secrets=true&connector_names=stripe`)
exposes settings keys: `account_id, secret, publishable, mcp, claim_url`.

- The secret key is `settings.secret` — NOT `settings.secret_key` (the stripe skill
  template documents the wrong name).
- There is no `webhook_secret` in the payload; webhooks are managed internally by
  `stripe-replit-sync` via `findOrCreateManagedWebhook`.

**How to apply:** every Stripe client that reads the connector must use
`settings.secret ?? settings.secret_key`. There are TWO such clients in this repo
(runtime `src/lib/stripeClient.ts` AND `scripts/stripeClient.ts`) — fix both in lockstep.

## stripe-replit-sync migrations
`runMigrations({ databaseUrl })` takes NO `schema` arg (creates the `stripe` schema itself).
If startup is interrupted mid-migration, the `stripe` schema can exist with zero tables,
and `findOrCreateManagedWebhook` then fails with `relation "stripe.accounts" does not exist`.
Re-running `runMigrations` completes the tables. Running TS scripts: no `tsx` installed —
bundle with esbuild to a temp `.mjs` (see build.mjs pattern) then `node` it.

## Deterministic plan selection (billing correctness)
**Why:** selecting "the cheapest active monthly price across all products" lets a stray
test/legacy price hijack checkout and charge the wrong amount.
**How to apply:** scope the plan query to the canonical product (name = "Clever Pro")
and expected currency, order by `created DESC`. Also assert `unit_amount`/`currency`
match the expected constants in `/billing/checkout` before creating the session.
