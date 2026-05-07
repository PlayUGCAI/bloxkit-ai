# UI Quickstart

Bloxkit launch UI is prefab-first and Roblox-native.

Use these commands from a Bloxkit project root:

```text
/ui-add-shop
/ui-add-inventory
/ui-add-upgrade-menu
/ui-add-settings
/ui-add-daily-rewards
/ui-add-quest-log
/ui-add-hud
/ui-add-popup
/ui-preview [Screen.Shop]
/ui validate
/build
```

These commands write canonical UI specs, update the RobloxUI engine document, and emit preview artifacts under `reports/ui-preview/`.

Prompt-first UI generation and external design import are not part of the public launch surface.

The generated specs live in:

- `specs/ui-theme/`
- `specs/ui-component-map/`
- `specs/ui-screen/`
