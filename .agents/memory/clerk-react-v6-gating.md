---
name: Clerk @clerk/react v6 gating
description: How to gate routes with @clerk/react v6 — control components that do NOT exist, and where the host-based key helper lives.
---

# Clerk @clerk/react (v6) route gating

`@clerk/react` v6 does **NOT** export `SignedIn`, `SignedOut`, or `Protect` at the top
level (it does export `RedirectToSignIn`, `RedirectToSignUp`, `ClerkLoaded`,
`ClerkLoading`, `Show`, `useAuth`).

**Rule:** gate routes with the `useAuth()` hook, not control components.

```tsx
const { isLoaded, isSignedIn } = useAuth();
if (!isLoaded) return <Loader />;        // avoid flicker / premature redirect
if (!isSignedIn) return <RedirectToSignIn />;
return <Protected />;
```

**Why:** importing `SignedIn`/`SignedOut` from `@clerk/react` v6 fails typecheck
(`has no exported member`). They may live under `@clerk/react/experimental`, but the
hook form is simpler and works.

**Also:** `publishableKeyFromHost(hostname, envKey)` is imported from
`@clerk/react/internal` (used for Replit multi-host preview key resolution).
