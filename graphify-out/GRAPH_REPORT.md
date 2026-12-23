# Graph Report - SkillDuel  (2026-12-23)

## Corpus Check
- 179 files · ~96,732 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: .example 1, (none) 1, .tsbuildinfo 1)

## Summary
- 1424 nodes · 2699 edges · 85 communities (75 shown, 10 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Cluster 0
- Cluster 1
- Cluster 2
- Cluster 3
- Cluster 4
- Cluster 5
- Cluster 6
- Cluster 7
- Cluster 8
- Cluster 9
- Cluster 10
- Cluster 11
- Cluster 12
- Cluster 13
- Cluster 14
- Cluster 15
- Cluster 16
- Cluster 17
- Cluster 18
- Cluster 19
- Cluster 20
- Cluster 21
- Cluster 22
- Cluster 23
- Cluster 24
- Cluster 25
- Cluster 26
- Cluster 27
- Cluster 28
- Cluster 29
- Cluster 30
- Cluster 31
- Cluster 32
- Cluster 33
- Cluster 34
- Cluster 35
- Cluster 36
- Cluster 37
- Cluster 38
- Cluster 39
- Cluster 40
- Cluster 41
- Cluster 42
- Cluster 43
- Cluster 44
- Cluster 45
- Cluster 46
- Cluster 47
- Cluster 48
- Cluster 49
- Cluster 50
- Cluster 51
- Cluster 52
- Cluster 53
- Cluster 54
- Cluster 55
- Cluster 56
- Cluster 57
- Cluster 58
- Cluster 59
- Cluster 60
- Cluster 61
- Cluster 62
- Cluster 63
- Cluster 64
- Cluster 65
- Cluster 66
- Cluster 67
- Cluster 68
- Cluster 69
- Cluster 70
- Cluster 71
- Cluster 72
- Cluster 73
- Cluster 74
- Cluster 75
- Cluster 76
- Cluster 78
- Cluster 79
- Cluster 80
- Cluster 81
- Cluster 82
- Cluster 83
- Cluster 84

## God Nodes (most connected - your core abstractions)
1. `getSqlClient()` - 50 edges
2. `ArenaSlug` - 32 edges
3. `next` - 29 edges
4. `RedisMatchmaker` - 25 edges
5. `DuelRoom` - 25 edges
6. `computeDivision()` - 17 edges
7. `LocalStorageProvider` - 17 edges
8. `loadMatchVerificationData()` - 16 edges
9. `compilerOptions` - 16 edges
10. `canonicalJson()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `docs/tokens.css (WCAG Tokens)` --implements--> `DESIGN.md (UI/UX System)`  [EXTRACTED]
  docs/tokens.css → DESIGN.md
- `docs/tokens.css (WCAG Tokens)` --references--> `BRAND.md (Swiss Chrono-Lab)`  [EXTRACTED]
  docs/tokens.css → BRAND.md
- `BRAND.md (Swiss Chrono-Lab)` --implements--> `Brand Kit & UI Mockups (docs/assets/)`  [EXTRACTED]
  BRAND.md → docs/assets/brandkit-board.png
- `POST()` --calls--> `ensureLocalDemoAccounts()`  [EXTRACTED]
  apps/web/src/app/api/auth/[...all]/route.ts → packages/auth/src/accounts.ts
- `DbMatchRow` --references--> `ArenaSlug`  [EXTRACTED]
  apps/web/src/app/api/og/rank-card/data.ts → packages/shared/src/domain.ts

## Import Cycles
- None detected.

## Communities (85 total, 10 thin omitted)

### Community 0 - "Cluster 0"
Cohesion: 0.06
Nodes (40): createRealtimeServer(), RealtimeServerHandle, RealtimeServerOptions, DEFAULT_COOLDOWN_SECONDS, EnqueuePlayerInput, EnqueueResult, getCooldownKey(), getGhostFallbackMs() (+32 more)

### Community 1 - "Cluster 1"
Cohesion: 0.07
Nodes (28): resolveLocalR2Dir(), createdMatchIds, createdUserIds, createTempUser(), sql, storage, archiveReplayEvents(), ArchiveReplayInput (+20 more)

### Community 2 - "Cluster 2"
Cohesion: 0.06
Nodes (44): dependencies, colyseus@^0.16.4, @colyseus/schema@^3.0.34, @colyseus/ws-transport@^0.16.4, cors@^2.8.5, dotenv@^16.5.0, express@^5.1.0, ioredis@^5.6.1 (+36 more)

### Community 3 - "Cluster 3"
Cohesion: 0.10
Nodes (33): ArtifactRegion, BASE_CORRECT_SCORE, buildPublicRoundDTO(), createSessionId(), createSessionSeed(), DAILY_ROUND_COUNT, DEFAULT_ROUND_DURATION_MS, deterministicScore() (+25 more)

### Community 4 - "Cluster 4"
Cohesion: 0.11
Nodes (15): Better Auth, Colyseus Real-Time Rooms, DuckDB-Wasm, E2B MicroVMs, PGlite (Postgres WASM), Pyodide WASM, Cloudflare R2, Stripe SetupIntent / Dodo (+7 more)

### Community 5 - "Cluster 5"
Cohesion: 0.06
Nodes (34): Arena, ArenaRating, ArenaRatingSchema, BugHuntPayloadSchema, DIVISIONS, DivisionSchema, GhostEvent, GhostEventSchema (+26 more)

### Community 6 - "Cluster 6"
Cohesion: 0.12
Nodes (27): lucide-react@^0.511.0, LoadedArenaBundle, ArenaWorkbenchProps, ForensicsRunner(), ForensicsRunnerProps, SessionRound, BugHuntTestInput, runBugHuntInWorker() (+19 more)

### Community 7 - "Cluster 7"
Cohesion: 0.17
Nodes (26): DemoPostSchema, dynamic, GET(), POST(), DEMO_ACCOUNTS, DemoAccountInfo, ensureLocalDemoAccounts(), LOCAL_DEV_PASSWORD (+18 more)

### Community 8 - "Cluster 8"
Cohesion: 0.09
Nodes (27): checkRedisPing(), __dirname, ensurePostgresDatabase(), loadEnvLocal(), main(), repoRoot, verifySeedCounts(), assert() (+19 more)

### Community 9 - "Cluster 9"
Cohesion: 0.13
Nodes (24): SeedPuzzle, PuzzlePayload, PuzzlePayloadSchema, canonicalizeBugHuntOutputs(), canonicalizeForensicsLabel(), CanonicalizeSqlOptions, canonicalizeSqlRows(), canonicalizeValue() (+16 more)

### Community 10 - "Cluster 10"
Cohesion: 0.09
Nodes (27): dependencies, openskill@^4.1.0, @skillduel/db@workspace:*, @skillduel/shared@workspace:*, zod@^3.24.2, devDependencies, tsx@^4.19.3, @types/node@^22.15.3 (+19 more)

### Community 11 - "Cluster 11"
Cohesion: 0.09
Nodes (26): dependencies, better-auth@^1.2.8, @skillduel/db@workspace:*, @skillduel/shared@workspace:*, zod@^3.24.2, devDependencies, tsx@^4.19.3, @types/node@^22.15.3 (+18 more)

### Community 12 - "Cluster 12"
Cohesion: 0.10
Nodes (25): dependencies, @skillduel/db@workspace:*, @skillduel/shared@workspace:*, zod@^3.24.2, devDependencies, tsx@^4.19.3, @types/node@^22.15.3, typescript@^5.8.3 (+17 more)

### Community 13 - "Cluster 13"
Cohesion: 0.09
Nodes (25): dependencies, zod@^3.24.2, devDependencies, tsx@^4.19.3, @types/node@^22.15.3, typescript@^5.8.3, vitest@^3.1.2, exports (+17 more)

### Community 14 - "Cluster 14"
Cohesion: 0.10
Nodes (25): dependencies, @skillduel/db@workspace:*, @skillduel/shared@workspace:*, zod@^3.24.2, devDependencies, tsx@^4.19.3, @types/node@^22.15.3, typescript@^5.8.3 (+17 more)

### Community 15 - "Cluster 15"
Cohesion: 0.14
Nodes (17): PNG_MAGIC, TEST_MATCH_ID, RFC-8410, closeDb(), buildKeyPairFromPrivateKey(), clearKeyCache(), computeKeyId(), ED25519_PKCS8_PREFIX (+9 more)

### Community 16 - "Cluster 16"
Cohesion: 0.12
Nodes (23): devDependencies, tailwindcss@^4.1.6, @tailwindcss/postcss@^4.1.6, tsx@^4.19.3, @types/node@^22.15.3, @types/qrcode@^1.5.5, @types/react@^19.1.4, @types/react-dom@^19.1.4 (+15 more)

### Community 17 - "Cluster 17"
Cohesion: 0.11
Nodes (23): dependencies, @skillduel/shared@workspace:*, zod@^3.24.2, devDependencies, tsx@^4.19.3, @types/node@^22.15.3, typescript@^5.8.3, vitest@^3.1.2 (+15 more)

### Community 18 - "Cluster 18"
Cohesion: 0.11
Nodes (23): dependencies, @electric-sql/pglite@^0.3.3, @skillduel/shared@workspace:*, devDependencies, tsx@^4.19.3, @types/node@^22.15.3, typescript@^5.8.3, vitest@^3.1.2 (+15 more)

### Community 19 - "Cluster 19"
Cohesion: 0.10
Nodes (22): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, environment (+14 more)

### Community 20 - "Cluster 20"
Cohesion: 0.16
Nodes (20): buildGhostTimeline(), runSeed(), createDefaultRating(), deriveMatchOutcome(), ELO_SCALE, MAX_DISPLAY_ELO, MIN_DISPLAY_ELO, rateMatchPair() (+12 more)

### Community 21 - "Cluster 21"
Cohesion: 0.13
Nodes (15): COMPARED_FIELDS, deriveKeyId(), safeHexEqual(), verifyMatchReceipt(), ArenaSchema, canonicalJson(), normalize(), GHOST_FALLBACK_MS (+7 more)

### Community 22 - "Cluster 22"
Cohesion: 0.21
Nodes (16): POST(), CreateIntroSchema, dynamic, GET(), POST(), getAuthenticatedUser(), getPrimaryLocalR2Dir(), getRecruiterOrg() (+8 more)

### Community 23 - "Cluster 23"
Cohesion: 0.12
Nodes (18): CardFormat, buildCardElement(), buildQrDataUri(), getDeltaStyle(), getDivisionStyle(), getSignatureLabel(), globalForOg, loadOgFonts() (+10 more)

### Community 24 - "Cluster 24"
Cohesion: 0.10
Nodes (20): devDependencies, turbo@^2.5.4, typescript@^5.8.3, engines, node, typescript, name, packageManager (+12 more)

### Community 25 - "Cluster 25"
Cohesion: 0.10
Nodes (20): dependencies, colyseus.js@^0.16.17, next@^15.3.2, qrcode@^1.5.4, @skillduel/auth@workspace:*, @skillduel/db@workspace:*, @skillduel/rating@workspace:*, @skillduel/receipts@workspace:* (+12 more)

### Community 26 - "Cluster 26"
Cohesion: 0.19
Nodes (18): DbMatchRow, extractReceiptEnvelope(), formatArenaBadge(), getDemoRankCardData(), getShortMatchCode(), isValidUuid(), loadMatchVerificationData(), ReceiptVerificationState (+10 more)

### Community 27 - "Cluster 27"
Cohesion: 0.14
Nodes (17): ArenaPhase, ArtifactRegion, ForensicsArena(), ForensicsArenaProps, ForensicsMode, ForensicsRound, ForensicsSession, ForensicsVerdict (+9 more)

### Community 28 - "Cluster 28"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 29 - "Cluster 29"
Cohesion: 0.13
Nodes (18): devDependencies, drizzle-kit@^0.31.1, tsx@^4.19.3, @types/node@^22.15.3, typescript@^5.8.3, vitest@^3.1.2, exports, ./client (+10 more)

### Community 30 - "Cluster 30"
Cohesion: 0.18
Nodes (14): dynamic, RespondSchema, CandidateProfilePreferences, getReplaySearchRoots(), LoiRecord, RadarQueryFilters, readReplayBufferFromLocalR2(), resolveRepoRoot() (+6 more)

### Community 31 - "Cluster 31"
Cohesion: 0.14
Nodes (10): RadarCandidateRow, RecruiterOrgSummary, formatClock(), formatShortSec(), InitialRadarProps, RadarClient(), ReelEvent, ReelResponse (+2 more)

### Community 32 - "Cluster 32"
Cohesion: 0.24
Nodes (6): main(), run_mirofish_swarm(), run_monte_carlo(), main(), run_mirofish_swarm(), run_monte_carlo()

### Community 33 - "Cluster 33"
Cohesion: 0.18
Nodes (11): nextConfig, ArenaPickerPage(), ARENAS, ARENA_CATALOG, HomePage(), PROTOCOL_STEPS, ARENA_OPTIONS, LandingHero() (+3 more)

### Community 34 - "Cluster 34"
Cohesion: 0.14
Nodes (8): dynamic, SettingsPage(), DemoAccountOption, ReplayOption, ScoutIntroItem, SessionUserClient, SettingsClient(), TalentProfileData

### Community 35 - "Cluster 35"
Cohesion: 0.13
Nodes (7): ADR-0001, DEFAULT_PYODIDE_INDEX_URL, DEFAULT_PYODIDE_VERSION, LazyPyodideLoader, PyodideLoaderConfig, PyodideRuntime, PyodideStatus

### Community 36 - "Cluster 36"
Cohesion: 0.12
Nodes (15): dependsOn, outputs, cache, cache, persistent, globalEnv, $schema, tasks (+7 more)

### Community 37 - "Cluster 37"
Cohesion: 0.19
Nodes (14): DbReceiptRow, MatchVerificationBundle, RFC-8032, buildCanonicalReceiptPayload(), CanonicalReceiptPayload, normalizeIntegrity(), ReceiptPayloadInput, ReceiptPayloadInputSchema (+6 more)

### Community 38 - "Cluster 38"
Cohesion: 0.19
Nodes (11): dynamic, POST(), SqlRequestSchema, CachedSqlDb, evictSchemaCache(), getOrInitDb(), makeSchemaCacheKey(), runSqlInSandbox() (+3 more)

### Community 39 - "Cluster 39"
Cohesion: 0.26
Nodes (14): BugHuntCodeBlock(), Fn(), ForensicsPreviewBlock(), Highlight(), Kw(), Line(), LiveArenaPreview(), LiveArenaPreviewProps (+6 more)

### Community 40 - "Cluster 40"
Cohesion: 0.28
Nodes (13): buildBugHuntWorkerSource(), buildNetworkBlockPrelude(), classifyError(), evaluateRawResults(), invalidEntryResult(), makeNetworkErrorMessage(), runBugHuntInSandbox(), runBugHuntInWorker() (+5 more)

### Community 41 - "Cluster 41"
Cohesion: 0.14
Nodes (13): compilerOptions, esModuleInterop, experimentalDecorators, forceConsistentCasingInFileNames, isolatedModules, module, moduleResolution, noEmit (+5 more)

### Community 42 - "Cluster 42"
Cohesion: 0.20
Nodes (12): accounts, arenaRatings, b2bOrgs, matchParticipants, matchReceipts, scoutIntros, sessions, talentProfiles (+4 more)

### Community 43 - "Cluster 43"
Cohesion: 0.15
Nodes (12): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, module, moduleResolution, noEmit, resolveJsonModule (+4 more)

### Community 44 - "Cluster 44"
Cohesion: 0.15
Nodes (12): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, module, moduleResolution, noEmit, resolveJsonModule (+4 more)

### Community 45 - "Cluster 45"
Cohesion: 0.23
Nodes (9): ArenaPageProps, ArenaSlugPage(), dynamic, resolveArenaSlug(), loadArenaBundle(), ArenaWorkbench(), getGuestId(), FORBIDDEN_CLIENT_KEYS (+1 more)

### Community 46 - "Cluster 46"
Cohesion: 0.26
Nodes (11): T01 Monorepo Local DB & Tokens, T02 Colyseus & 8s Ghost Engine, T03 WASM Sandboxes & Verifier, T04 Swiss Chrono-Lab Shell UI, T05 AI vs Real Visual Arena, T06 Anti-Cheat rrweb & OpenSkill, T07 Ed25519 Receipts & Satori Card, T08 Better Auth & B2B Radar (+3 more)

### Community 47 - "Cluster 47"
Cohesion: 0.20
Nodes (11): clampScore(), computeIntegrityScore(), computeStats(), IntegrityResult, IntegrityStatus, IntegrityTelemetry, IntegrityTelemetrySchema, ParsedIntegrityTelemetry (+3 more)

### Community 48 - "Cluster 48"
Cohesion: 0.17
Nodes (11): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, module, moduleResolution, noEmit, skipLibCheck (+3 more)

### Community 49 - "Cluster 49"
Cohesion: 0.17
Nodes (11): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, module, moduleResolution, noEmit, skipLibCheck (+3 more)

### Community 50 - "Cluster 50"
Cohesion: 0.23
Nodes (11): MatchOutcome, RatingSnapshot, RawArenaRatingRow, SettledParticipantResult, SettleMatchRatingsInput, SettleMatchRatingsResult, SettleParticipantInput, SqlClient (+3 more)

### Community 51 - "Cluster 51"
Cohesion: 0.17
Nodes (11): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, module, moduleResolution, noEmit, skipLibCheck (+3 more)

### Community 52 - "Cluster 52"
Cohesion: 0.17
Nodes (11): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, module, moduleResolution, noEmit, skipLibCheck (+3 more)

### Community 53 - "Cluster 53"
Cohesion: 0.21
Nodes (8): defaultPyodideLoader, handleSandboxWorkerMessage(), disposeSqlSandboxes(), BUG_HUNT_PUZZLES, SQL_PUZZLES, SANDBOX_TIMEOUT_MS, SandboxWorkerRequest, SandboxWorkerResponse

### Community 54 - "Cluster 54"
Cohesion: 0.17
Nodes (11): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, module, moduleResolution, noEmit, skipLibCheck (+3 more)

### Community 55 - "Cluster 55"
Cohesion: 0.17
Nodes (11): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, module, moduleResolution, noEmit, skipLibCheck (+3 more)

### Community 56 - "Cluster 56"
Cohesion: 0.22
Nodes (9): dynamic, GET(), dynamic, GET(), MatchIdSchema, MatchRow, ParticipantRow, ReceiptRow (+1 more)

### Community 57 - "Cluster 57"
Cohesion: 0.27
Nodes (8): formatSplitMs(), dynamic, generateMetadata(), LogoMark(), PageProps, VerifyMatchPage(), VerifyActions(), VerifyActionsProps

### Community 58 - "Cluster 58"
Cohesion: 0.22
Nodes (3): createSeededPGlite(), root, root

### Community 59 - "Cluster 59"
Cohesion: 0.22
Nodes (10): BLOCKED_NETWORK_GLOBALS, BlockedNetworkGlobal, BugHuntCaseResult, BugHuntTestCase, canonicalHashBrowserSafe(), normalizeSqlRows(), normalizeValue(), sha256HexBrowserSafe() (+2 more)

### Community 60 - "Cluster 60"
Cohesion: 0.20
Nodes (9): DEMO_USERS, GHOST_SEEDS, IDS, isDirectRun, makeBugPuzzle(), makeForensicsPuzzle(), makeSqlPuzzle(), SEED_PUZZLES (+1 more)

### Community 61 - "Cluster 61"
Cohesion: 0.22
Nodes (9): scripts, build, dev, start, test, test:b2b, test:forensics, test:og (+1 more)

### Community 62 - "Cluster 62"
Cohesion: 0.25
Nodes (7): dynamic, getPgErrorCode(), POST(), SettleRequestSchema, StageSubmissionSchema, MatchModeSchema, VerifySubmissionResult

### Community 63 - "Cluster 63"
Cohesion: 0.25
Nodes (8): FALLBACK_ARENAS, FALLBACK_GHOSTS, FALLBACK_STAGES, parseSchemaTables(), toClientStage(), arenas, matches, puzzles

### Community 64 - "Cluster 64"
Cohesion: 0.22
Nodes (9): dependencies, dotenv@^16.5.0, drizzle-orm@^0.43.1, postgres@^3.4.5, @skillduel/shared@workspace:*, dotenv, @skillduel/shared, drizzle-orm (+1 more)

### Community 65 - "Cluster 65"
Cohesion: 0.43
Nodes (7): derivePseudonym(), readCandidateProfilePrefs(), writeCandidateProfilePrefs(), dynamic, GET(), PATCH(), UpdateProfileSchema

### Community 66 - "Cluster 66"
Cohesion: 0.25
Nodes (5): bricolage, ibmPlexSans, jetbrainsMono, metadata, viewport

### Community 67 - "Cluster 67"
Cohesion: 0.29
Nodes (4): react@^19.1.0, ArenaTelemetrySnapshot, useArenaRrweb(), react

### Community 68 - "Cluster 68"
Cohesion: 0.43
Nodes (5): Brand Kit & UI Mockups (docs/assets/), BRAND.md (Swiss Chrono-Lab), DESIGN.md (UI/UX System), docs/tokens.css (WCAG Tokens), PRODUCT.md (Surface Modes)

### Community 69 - "Cluster 69"
Cohesion: 0.29
Nodes (4): db, getDatabaseUrl(), getDb(), globalForDb

### Community 70 - "Cluster 70"
Cohesion: 0.33
Nodes (3): @playwright/test@^1.52.0, @playwright/test, VIEWPORTS

### Community 71 - "Cluster 71"
Cohesion: 0.33
Nodes (3): dynamic, handlers, POST()

### Community 72 - "Cluster 72"
Cohesion: 0.33
Nodes (6): scripts, build, push, seed, test, typecheck

### Community 73 - "Cluster 73"
Cohesion: 0.50
Nodes (4): queryOptedInRadarCandidates(), B2bRadarPage(), dynamic, RadarPageProps

### Community 75 - "Cluster 75"
Cohesion: 0.33
Nodes (4): react-dom@^19.1.0, @skillduel/shared@workspace:*, @skillduel/shared, react-dom

## Knowledge Gaps
- **8 isolated node(s):** `v1-mvp-burst Unlazy GATES.md`, `PRODUCT.md (Surface Modes)`, `DuckDB-Wasm`, `Better Auth`, `Stripe SetupIntent / Dodo` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 549 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `Cluster 33` to `Cluster 3`, `Cluster 6`, `Cluster 7`, `Cluster 16`, `Cluster 22`, `Cluster 25`, `Cluster 26`, `Cluster 30`, `Cluster 31`, `Cluster 34`, `Cluster 38`, `Cluster 45`, `Cluster 56`, `Cluster 57`, `Cluster 62`, `Cluster 65`, `Cluster 66`, `Cluster 73`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **What connects `v1-mvp-burst Unlazy GATES.md`, `PRODUCT.md (Surface Modes)`, `DuckDB-Wasm` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Cluster 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05512016718913271 - nodes in this community are weakly interconnected._
- **Why does `getSqlClient()` connect `Cluster 56` to `Cluster 0`, `Cluster 1`, `Cluster 3`, `Cluster 7`, `Cluster 9`, `Cluster 15`, `Cluster 20`, `Cluster 22`, `Cluster 26`, `Cluster 30`, `Cluster 37`, `Cluster 38`, `Cluster 42`, `Cluster 50`, `Cluster 65`, `Cluster 69`, `Cluster 73`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `Cluster 1` be split into smaller, more focused modules?**
  _Cohesion score 0.06862745098039216 - nodes in this community are weakly interconnected._
- **Why does `ArenaSlug` connect `Cluster 0` to `Cluster 5`, `Cluster 6`, `Cluster 9`, `Cluster 26`, `Cluster 33`, `Cluster 37`, `Cluster 39`, `Cluster 45`, `Cluster 50`, `Cluster 62`, `Cluster 63`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `Cluster 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06060606060606061 - nodes in this community are weakly interconnected._