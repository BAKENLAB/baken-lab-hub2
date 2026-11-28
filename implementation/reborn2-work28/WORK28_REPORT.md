# Work28 — stage1 evidence and exact-code recovery

Status: PARTIAL. V48 unchanged; material acquisition only. No production DB writes, CLAIM/FROZEN/Cron/deploy/merge, old 1.6 scoring, rank, marks, decision thresholds, target outcomes or market values used in evidence. Eight-stage separation retained.

## Fixed provenance
- Main49 Work27 audit: cfff51cb32cc94fe5f4d39e10912c6404d5f8205, research/reborn2-canonical/REAL-RACING-STAGE1-WORK27-MAIN49-AUDIT-20261129.md.
- Work27 report: febddbf6fa3d20495e7a6554f4b30b32e634ae81.
- Recovered executed Work27 runner: 8d1c95e150eb89038672c2d0841efeee06e2fa31, SHA256 4ad0473c5403d48710e6a07ee616699138501fa9acdcf659d3aacf7e2e430c09.
- Recovered executed Work27 unified-layer: acf9b266566859cc2a22cbec873901cf4ffbf10c, SHA256 32acda5a4589995a221cb9af58d313b63d941607ac9b3f0a904554f4e8014f6b.
- Work28 run.mjs: e4a5dcdbb5523d937b82eb6c0e8f0f3f68245761, SHA256 c883e3b05d0583bf3fe1f5939923bc58daa65d1a67d14dd543d5b45f68021d66.
- Work28 stage1-evidence.mjs: 4ea55e4f5c1af747271c309676448f8bbd1f9ece, SHA256 e7de7b88a0ff739e65745e7af15b043eb2cf3ee681823865a1e2c861dbd58b59.
All four code files re-fetched and SHA256 checked against actual executed bytes. No mismatching code committed.

## Native execution
Work27 ZIP SHA256 d2a2ba51d26976ce03bd908a57d5d52ab05f7613b3b05b01c9f308b4d4339805. Five pinned files verified. Native replay with retained private dependencies reproduced receipt SHA256 7e5a47ce71dc3fd9ee60870e4aef2c434f2426a73e02957e6001ba35d7ce7c38 exactly. Prior audit CSV SHA256 c69bb5a357df47d7b13fca1926141c231ec48f922d63a779b578f2e85dc9076f.
Work28 ran twice, byte-identical receipts SHA256 cb484fcd7789871e4768cb886735b5c006e0360a317fb6c5b64dd948d1f8c290.
Command in retained native environment:
node /tmp/work28/exact/reborn2-work28/run.mjs /tmp/work25/legacy-native.mjs /tmp/work22 /tmp/work25 /tmp/work21_inventory.json /tmp/work27
Ten forbidden-field injection assertions on actual roster inputs passed. Recursive boundary checked on actual input and output; known-name denylist and existing allowlists, NOT universal semantic contamination proof. Actual prior finish is a fact, not an old model rank. No scoring executed.
Preservation: all compared prior metrics, perItem, perHorse, references, relations, conflicts, held rows, current evidence and baseline/restored audit fields unchanged for all 3 races. 31 runners; 111 histories; JRA 34 events/386 raw rows/336 ID-bound/50 held, 30 own matches; 29 reconciled race laps, 4 held, 1 absent. LOCAL 35 peer followups, 3 direct pairs, 2 race laps; 244 replicated current fact slots. No full starter field certified. Work27 candidate counts remain 638 all keys somewhere, 1308 partial, 1154 no required keys, 465 direct-limited; 2370 any candidate; 538 same-event all-listed. These are NOT formal item acceptance.

## Additional evidence
Source retrieval date recorded as 2026-11-29, retrospective relative to target races; exact retrieval timestamps and source byte hashes not captured, no prestart original replay certified. Minimal factual projections only; no raw third-party document republishing.
- Tokyo turf 2400m: JRA https://www.jra.go.jp/keiba/thisweek/2026/0425_1/race.html ; first turn approx 350m, finish straight 525.9m, climb 2m over 160m. Exact rail, whole-course elevation and target-day layout unconfirmed.
- Saga: https://www.sagakeiba.net/raceinfo/course/ ; right, 1100m circuit, straight total 250m / to finish 200m, width 19.2–24m, elevation range 1m. Corroboration https://www.keiba.go.jp/dirtgraderace/2026/0212_sagakinen/introduction.html and https://www.keiba.go.jp/special-2020/place/saga/ . Exact 1400m initial turn distance unconfirmed; general track geometry only, Saga8 target distance not established by this supplement.
- JRA class: https://www.jra.go.jp/keiba/program/2026/pdf/bangumi_ippan.pdf I.4(1),(3),(6), 2026 earned prize upper inclusive JPY 5/10/16m for 1/2/3 wins classes; separate flat/obstacle. Saga class: https://www.sagakeiba.net/wp-content/uploads/2026/04/2026bangumi_hensei.pdf printed p3, 2026-04 version, lower-inclusive upper-exclusive program prize A1 >=10m, A2 >=6m, B >=3m, C1 >=1.5m, C2 below1.5m. Different concepts; no cross-jurisdiction ability conversion, no individual prize or opponent quality certification.
- Sapporo10 2026-07-25: https://www.jra.go.jp/datafile/seiseki/report/2026/2026-1sapporo1.pdf file page5, visually inspected. All 11 archived finish/clock values and each stored ordinal within the published group bounds checked in native execution. Own matched past horse no4 (current no3), four labeled positions [6,6,2,2] attached. Not independent ID verification of all 11, not exact intra-group order from PDF, not all starter field certification. Prior event JRA-04-20260509-01 flat-class comparison explicitly NOT_APPLICABLE because obstacle class separate; original surface conflict held.
- 84 scoped fact entries = 24 Saga5 +58 Saga8 retained labeled position/label facts, +2 newly corroborated JRA own facts. 41 prior LOCAL runs +1 JRA run, not 84 new facts. LOCAL facts are pinned stored ID-bound evidence, not independent original replay here. Seven shared reference instances (six geometry/class references across 3 scopes, one documented finisher-field reference).
- Work28 stage1Evidence is a separate common-packet layer, rehashed; per-slot audit consumes layer and original index. No silently upgraded original index or altered decision criteria.

## Per-slot evidence status
| scope | at least one usable scoped fact | reference/candidate only | unresolved | direct limit | total |
|---|---:|---:|---:|---:|---:|
| Saga5 |175|391|134|105|805|
| Saga8 |420|324|456|180|1380|
| Tokyo9 |35|817|348|180|1380|
| total |630|1532|938|465|3565|

All formal=false. 630 does not mean all inputs or full criteria satisfied. Direct limitation precedence, indirect facts may still exist. Required key incidences (repeated across items): usable scoped 1224, partial reference 465, candidate 3273, blocked 542, not acquired 4602. NOT_APPLICABLE explicitly one event/key, not a full item N/A. Nonpublication only fixed direct-measure limitations; absence does not establish nonpublication. Blocked means verified obstacle to current acquisition/binding, not permanent impossibility.

## Remaining
Read-only DB checks: 34 prior JRA rows have no nonblank course_text/course_layout; 20 flat race_type, 14 null; corresponding pre-target jra_html_evidence metadata 0. Saga8 field fetched 2026-11-22T10:20:07.493Z after post 10:10Z, updated 13:50:04.871Z; not used as prestart evidence. Ten lab_next_horses partial pedigrees (5 JRA/5 LOCAL) have no nonblank horse_ref; no name-only join. Work27 60 held person slots and 11 conditional pedigree rows retained. Targeted JRA profile and prior result URL retrieval failed (cache miss); targeted NAR profile/training/incident/rating search yielded no eligible additional bound evidence. Not exhaustive; no new authenticated person ID/result, official pedigree, training, incident, rating or travel facts. Incidental search results containing target or market values were not transferred or used. Latest live acquisition state not rechecked here. Source limitations and retrospective reference scope remain. Opponent strength is not established by prize classes alone.

## Evidence bundle
work28-native-proof.zip SHA256 f01395e2c88bdb32e6963e9d0520b5a41740101bdc71d4541ccb60f0bb74cf4c; validated ZIP, 209389 bytes. work28-item-status.csv: 3565 rows, SHA256 f79726f7f07016c81522c86ad29f5d97b15b3c0b59b6168973356988f14ebe86. Bundle includes exact code, receipt, CSV, readme and manifest; not standalone without retained private inputs. No raw private dependencies uploaded to repository.
Supply digests: Saga5 c381f8b0310c206590711e91cf7b53e21c2c85ecd62bad3d7b7d10faea721e54; Saga8 4832466b1eb8531337021ba40f93f6fd18ffcc0a78dcb28b7f0febe6821b9f09; Tokyo9 6f1a9890759f4806811a9db5f871e2a65db30820d4c3208153f78cb2bcf05ebd.

Conclusion: stage1 remains incomplete. No stage2/3 scoring or production advancement. Never revert to 1.6; preserve REBORN 2 V48 common 100 + EYE15, five perspectives, current capability, win/strong-performance paths and SABC.
