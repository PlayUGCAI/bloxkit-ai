# Existing Projects

Use this path when your studio already has a **Rojo-first Roblox repo** and you want to bring Bloxkit in gradually.

## Recommended adoption model

Run this from the `bloxkit-ai` repo root:

```text
/adopt-project --repo-root ../your-existing-game
```

That creates a **non-destructive sidecar**:

- `bloxkit/specs/`
- `bloxkit/overrides/`
- `bloxkit/generated-project/`
- `bloxkit/reports/`
- `.bloxkit/manifest.json`
- `toolkit-v2/` at the repo root for the local Bloxkit runtime

This does **not** rewrite your existing source paths on first adoption.

## What to do next

After the sidecar has been installed, open the existing repo itself and then run:

1. Run `/doctor`
2. Run `/runtime`
3. Run `/ui-add-shop` or `/ui-add-inventory`
4. Run `/build` or `/setup`
5. Open the Bloxkit sidecar `.rbxl` from `bloxkit/generated-project/builds/`
6. Connect Rojo and `Roblox_Studio` MCP

## Why this is safe

- your current repo layout stays intact
- Bloxkit output lives in `bloxkit/`
- generated output is isolated from your current game source
- you can validate the sidecar before doing any deeper migration

## When to convert more deeply

Only move more logic into Bloxkit after the sidecar proves useful.

Typical order:

1. doctor and runtime reports
2. one UI prefab or UI spec
3. one feature spec
4. one place spec
5. only then consider migrating more of the repo into the Bloxkit model
