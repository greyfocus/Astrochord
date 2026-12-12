# 0002. Browser-only static app, no backend

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Astrochord is a hobby inspiration toy, used mostly on iPhone and iPad. It needs
no accounts, shared data or server-side computation. Running cost and
operational effort should stay close to zero.

## Decision

Astrochord runs entirely in the browser and is deployed as static files. All
music logic, audio and state live on the client. State is saved on the device
only.

## Consequences

- No server to run, secure or pay for; free static hosting is enough.
- No sync between devices, no sharing beyond what fits on one device.
- Everything must perform acceptably on a phone.

## Alternatives considered

- A backend for accounts and sync: no need for it in a single-user toy.
- A native iOS app: more work, App Store overhead, and no desktop use.
