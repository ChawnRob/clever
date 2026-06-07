---
name: SSRF guard for user-supplied instance URLs
description: Any server-side fetch of a user-provided baseUrl (instance proxy / health check) must validate against private address ranges and disable redirects.
---

# SSRF protection for the instance proxy

Clever proxies user-configured self-hosted instances (n8n, Ollama) server-side using a
user-supplied `baseUrl`. **Every outbound fetch of a user-supplied URL must be guarded.**

**Rule:** before fetching, (1) allow only `http:`/`https:`, (2) reject hostnames that are
`localhost`/`*.local`/`*.internal`, (3) DNS-resolve the host and reject if **any**
resolved IP is loopback/private/link-local/CGNAT/multicast (incl. `169.254.169.254`
cloud metadata and IPv4-mapped IPv6), and (4) fetch with `redirect: "error"` so a
public host can't 30x-redirect into an internal target.

The single chokepoint is `timedFetch` in `instanceProxy.ts` — all health checks and
actions route through it, so guarding it there covers every path.

**Why:** without this, any authenticated user could make the backend probe internal
infrastructure / cloud metadata. Flagged as severe in code review.

**Also (paywall):** proxy endpoints that make outbound calls (health, action) must carry
`requireSubscription` server-side — a frontend paywall alone lets an unsubscribed user
with existing connections still drive outbound traffic.

**Entitlement gating must be uniform across the whole resource router, not per-route.**
Gating only create/proxy while leaving list/get/patch/delete open lets a non-subscribed
user still enumerate and modify/delete their stored connections. Apply `requireSubscription`
once via `router.use("/connections", requireAuth, requireSubscription)` rather than
sprinkling it on individual handlers — code review rejected the per-route approach twice.
