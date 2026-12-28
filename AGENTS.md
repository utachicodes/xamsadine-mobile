# xamsadine-mobile — agent rules (workspace stub, 2026-12-13)

Expo/React Native app. **No backend here** — shares xamsadine's Convex
deployment. Source of truth for schema/functions: `../xamsadine/convex/`.
This repo's `convex/` holds only copied `_generated/` types — never edit by
hand; re-copy from web after backend changes (see xamsadine AGENTS.md).

## Verify
- `bun run type-check && bun run test && bun run lint` (CI runs all three
  plus the `convex/_generated` drift diff and contract check against web)
- Start: `bun run start` · builds: `bun run build:ios` / `build:android` (EAS; EAS cloud builds may still resolve with npm if they ignore bun.lock — first real EAS build should confirm)

Convex calls are NOT type-validated by `tsc`: `convex/_generated`
imports web modules that do not exist in this repo, so with
`skipLibCheck` the `api` object types collapse and even
`api.nonexistentModule.foo` compiles (verified 2026-12-14, exit 0).
CI closes the
worst of that gap: `scripts/check-convex-contract.js` checks every
`api.module.fn` in app code against the web repo's `convex/` (exists,
public, right hook). Locally:
`node scripts/check-convex-contract.js ../xamsadine/convex` (web on
an up-to-date `main`). Argument and return shapes and auth provider
ids are still unchecked (issue #10); vendoring web's `convex/*.ts`
as type-only siblings is the alternative if that bites.

## Rules
- Branch + PR. Remaining seed gap: placeholder IDs (`app.json` EAS
  `projectId`, `eas.json` Apple IDs, issue #9). The earlier gaps
  (stale `_generated`, missing LICENSE, unconfigured lint, no CI or
  tests) are done.
- Avoid new `as any` on Convex calls — they're the type-drift symptom.
