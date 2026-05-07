# Upgrade A Game Repo

Standalone game repos and adopted repos upgrade intentionally through the vendored toolkit snapshot.

Run this from the game repo root:

```text
/upgrade-project
```

If auto-detection cannot find your local Bloxkit source repo, pass it explicitly:

```text
/upgrade-project --source-repo ../bloxkit-ai
```

The command:

- reads `.bloxkit/manifest.json`
- refreshes the vendored `toolkit-v2/` snapshot
- regenerates slash-command surfaces
- writes `reports/upgrade-plan.md`
- writes `reports/upgrade-diff-summary.md`

It does not silently overwrite `specs/`, `overrides/`, or handwritten game logic.

After upgrading, run:

```text
/setup
/test
/runtime
```
