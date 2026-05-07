# Persistence Foundation

`data_persistence` is now a canonical system bundle in Bloxkit AI v2.

Core rules:

- One profile per player
- Server-authoritative reads and writes only
- Explicit schema version
- Migration/repair before gameplay reads
- Safe Studio development mode
- Fallback to in-memory mode if DataStore access is unavailable

Important current reality:

- In a local `.rbxl` Studio session, the toolkit may run in `memory_fallback` mode instead of datastore-backed mode.
- When that happens, progress is still server-authoritative for the running session, but it resets when Play stops.
- The runtime now exposes the current mode through `ReplicatedStorage` attributes:
  - `BloxkitPersistenceMode`
  - `BloxkitPersistenceDiagnosticsCount`
- Example games can surface that state in their HUD so testers know when they are only seeing a local save preview.

Profile sections:

- `meta`
- `progression`
- `inventory`
- `equipment`
- `stats`
- `settings`
- `places`
- `featureFlags`

Generated modules:

- `PersistenceService`
- `ProfileSchema`
- `ProfileDefaults`
- `ProfileMigrations`

Expected usage:

1. Require `PersistenceService` from server systems.
2. Read the current profile with `GetProfile(player)`.
3. Change data through `UpdateProfile(player, mutator)`.
4. Let the service own save timing, shutdown flushes, and fallback behavior.

Recommended proof strategy:

1. Use local Studio sessions for fast iteration and gameplay correctness.
2. Treat `memory_fallback` as a useful preview, not final persistence proof.
3. Generate a literal runbook with `npm run persistence-proof`.
4. For real persistence verification, use a datastore-backed Studio setup or a published test experience.

Generated proof artifacts:

- `reports/persistence-proof.md`
- `reports/persistence-proof.json`

Those artifacts give you:

- inspect snippets for the current persistence mode
- client-safe gameplay-backed proof snippets for MCP during Play
- pass/fail expectations for restart/rejoin verification

Current proof status:

- Echo Hunt now has a real `studio_datastore` proof pass in a published Studio environment:
  - persisted stats loaded
  - gameplay updated them
  - stop/rejoin preserved the updated values
- Scrap Magnet Simulator now also has a real `studio_datastore` proof pass in a published Studio environment:
  - initial persisted values loaded
  - a gameplay-backed rebirth incremented long-term progress
  - stop/rejoin preserved the updated rebirth-backed state
  - the published HUD and leaderstats reloaded the persisted values cleanly

Do not:

- call `DataStoreService` directly from gameplay systems
- store gameplay-critical state only on the client
- invent a new profile shape per project

Echo Hunt integration:

- key collection increments lifetime key stats
- successful runs increment runs completed and points
- last place is tracked in the player profile
