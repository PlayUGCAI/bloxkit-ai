# Getting Started

Use this path for a brand-new standalone Roblox game repo.

## Install Bloxkit

From the `bloxkit-ai` repo root:

```bash
npm install
npm run tools:verify
```

If a tool is missing or a command fails, run:

```bash
npm run fix-myself -- --dry-run
npm run fix-myself
```

## Create A Game

Run this from the `bloxkit-ai` repo root in Codex, Claude Code, or Claude Desktop:

```text
/new-game "My First Game"
```

Alias:

```text
/setup-new-game "My First Game"
```

The command creates a separate sibling Git repo by default. It does not put the new game inside `bloxkit-ai`.

The new repo contains:

- `specs/` for machine-readable source files
- `overrides/` for handwritten game logic
- `generated-project/` for emitted Rojo output and `.rbxl`
- `reports/` for validation artifacts
- `toolkit-v2/` for the vendored Bloxkit snapshot
- `.bloxkit/manifest.json` for upgrade metadata

## Open Studio

From the new game repo root:

1. Open the generated `.rbxl` in Roblox Studio.
2. Run `/serve`.
3. Connect the Rojo plugin.
4. Press Play once.
5. Connect `Roblox_Studio` MCP in Codex or Claude when available.

## First UI

Use a prefab:

```text
/ui-add-shop
/ui-preview [Screen.Shop]
/build
```
