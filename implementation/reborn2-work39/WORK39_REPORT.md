# Work39 — common material boundary and authorized acquisition stop

2026-11-29 JST. Based on fixed Work38 `417778ea12ca25ad130200f38ebaaf7a481b89f9`, Main49 audit `553d1ec448260347260e03a00da8c8bed7069f64`, and Codex21 `fb16285be96b8b6d586a4f4fd15714fa2d9e6c14`. Fixed V48, 115 items and all eight stages unchanged. No old 1.6 logic, production change, database write, queue, FROZEN, deploy, paid API, target result, popularity or odds.

## Completed

- Added a strict shared material envelope. Immutable event identity is separate from a versioned current-condition revision and cutoff/start policy. A scheduled-post correction changes the revision and policy, not the race identity.
- Kept literal horse number and displayed name when a profile link is absent. Native ID/profile URL remain null with an explicit identity hold; no same-name identity claim or invented ID.
- Added per-document hash/time/version/permission reference, exact row/column dependencies, cross-document closure, target-result rejection and pre-cutoff checks.
- Added a narrow Codex21 projection matching its metadata-only `REBORN2_REAL_SUPPLY_MANIFEST_1`. Permission and custody evidence arrays remain empty, so Codex21 must return `HELD_REAL_ADMISSION`; Work39 does not open its release gate or generate an analysis packet.
- Added the normal pre-start acquisition procedure and exact owner actions. It distinguishes original bytes from screenshots, immutable event identity from corrections, current status from historical status, and capture from admission.

## Native controls

`node implementation/reborn2-work39/check-work39.mjs /path/to/codex21/implementation/reborn2-pilot/adapter.mjs` executes 11 focused contract checks: common envelope, Codex21 held projection, post correction without identity mutation, immutable identity rejection, blank-name rejection, invented-ID rejection, target-result rejection, after-cutoff rejection, extra market-field rejection, derived-result-field rejection and independently verified metadata still not self-admitting analysis. At the exact pinned Codex21 commit, native import stops before `inspectRealSupply`: `adapter.mjs` imports `research/reborn2-independent-engine/main47-integration/v43-generic.mjs`, but that file is absent from the pinned tree. Receipt records `PINNED_CODEX21_IMPORT_DEPENDENCY_MISSING`; Work39 does not substitute a later engine commit and does not claim runtime integration. This is contract testing, not a fabricated race or successful official acquisition.

## Explicitly not executed

No permitted future pre-start original or applicable written processing/retention permission was supplied. Live JRA/LOCAL acquisition, profile corroboration, correction-stream completeness, ACTIVE proof, independent denominator, Codex analysis invocation and formal Stage1 admission are all zero. Exact Codex21 native runtime replay is additionally blocked by its missing pinned import dependency. Repeating historical searches cannot resolve either blocker. Owner action is documented in `AUTHORIZED-PRESTART-ACQUISITION.md`; Codex must provide a self-contained pinned dependency closure (or a reviewed successor pin) before runtime execution.

## Stage decision

PARTIAL. Prior technical evidence is preserved and the Work/Codex boundary is materially narrower, but Stage1 is not passed. State: `OWNER_PERMISSION_REQUIRED` and `HELD_REAL_ADMISSION`. Production remains unchanged.
