# xamsadine-mobile — agent rules (workspace stub, 2026-12-13)

Expo/React Native app. **No backend here** — shares xamsadine's Convex
deployment. Source of truth for schema/functions: `../xamsadine/convex/`.
This repo's `convex/` holds only copied `_generated/` types — never edit by
hand; re-copy from web after backend changes (see xamsadine AGENTS.md).

## Verify
- `npm run type-check` (only gate today: no tests, no CI yet)
- Start: `npm start` · builds: `npm run build:ios` / `build:android` (EAS)

## Rules
- Branch + PR. Known seed gaps (fix in small PRs, in this order):
  1. stale `_generated` (lists removed `naboopay`, missing newer modules)
     + Convex SDK ^1.12 vs web ^1.41 — resync + align;
  2. placeholder IDs: `app.json` EAS `projectId`, `eas.json` Apple IDs;
  3. `LICENSE` file missing though README links it;
  4. `lint` script exists but eslint isn't installed/configured;
  5. add CI (type-check) and first tests.
- Avoid new `as any` on Convex calls — they're the type-drift symptom.
