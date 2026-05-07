# End-to-End Alpha Test

Use this checklist for a fresh agent-driven proof pass.

## New Project

1. Run `/new-game "Alpha Test Game"`.
2. Confirm the command created a standalone sibling repo.
3. Open the generated `.rbxl` in Studio.
4. Run `/serve`.
5. Connect Rojo and `Roblox_Studio` MCP.
6. Run `/runtime`.

## UI Path

1. Run `/ui-add-shop` or `/ui-add-inventory`.
2. Run `/ui-preview [Screen.Shop]`.
3. Press Play and confirm the UI appears.

## Validation

- Run `/test`
- Run `/doctor`
- Run `/persistence-proof` when persistence is in scope
- Run `/travel-proof` when multi-place travel is in scope
- Run `/upgrade-project` from the game repo after the next Bloxkit release

## Existing Project Adoption

1. Open `bloxkit-ai`.
2. Run `/adopt-project --repo-root ../existing-rojo-game`.
3. Confirm `bloxkit/` was created without overwriting existing source.
4. Open the adopted repo.
5. Run `/doctor`.
6. Run `/runtime`.
7. Add one prefab with `/ui-add-shop` or `/ui-add-inventory`.
