# xamsadine-mobile — agent rules (workspace stub, 2026-12-13)

Expo/React Native app. **No backend here** — shares xamsadine's Convex
deployment. Source of truth for schema/functions: `../xamsadine/convex/`.
This repo's `convex/` holds only copied `_generated/` types — never edit by
hand; re-copy from web after backend changes (see xamsadine AGENTS.md).

## Verify
- `npm run type-check && npm test && npm run lint` (CI runs all three
  plus the `convex/_generated` drift diff against web)
- Start: `npm start` · builds: `npm run build:ios` / `build:android` (EAS)

Convex calls are NOT type-validated by `tsc`: `convex/_generated`
imports web modules that do not exist in this repo, so with
`skipLibCheck` the `api` object types collapse and even
`api.nonexistentModule.foo` compiles (verified 2026-12-14, exit 0).
A backend rename therefore fails at runtime, never in CI. The CI
drift diff catches stale copies of `_generated`, not renamed
functions. Accepted for now (issue #10, option b: honesty over a
false sense of safety); vendoring web's `convex/*.ts` as type-only
siblings is the alternative if this bites.

## Rules
- Branch + PR. Remaining seed gap: placeholder IDs (`app.json` EAS
  `projectId`, `eas.json` Apple IDs, issue #9). The earlier gaps
  (stale `_generated`, missing LICENSE, unconfigured lint, no CI or
  tests) are done.
- Avoid new `as any` on Convex calls — they're the type-drift symptom.
