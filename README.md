# Bloxkit AI

Bloxkit AI is a cross-platform Roblox developer template for building agent-native Rojo projects with Codex, Claude Code, and Claude Desktop.

The repo ships one command registry and generates every agent surface from it:

- Codex skills in `skills/`
- Claude Code slash commands in `.claude/commands/`
- Claude Desktop prompts in `toolkit-v2/claude-desktop/`

## Install

Requirements:

- Node.js 18 or newer
- npm
- Rokit
- Roblox Studio with the Rojo plugin for live Studio work

Then run:

```bash
npm install
npm run tools:verify
```

If anything fails, run the repair workflow:

```bash
npm run fix-myself -- --dry-run
npm run fix-myself
```

## First Game

From this repo root:

```text
/new-game "My First Game"
```

Bloxkit creates a standalone sibling game repo, installs its local toolkit snapshot, builds the generated Rojo project, and writes the next Studio steps.

## Existing Project

For an existing Rojo repo:

```text
/adopt-project --repo-root ../your-existing-game
```

Adoption creates a sidecar workspace under the existing repo without replacing your current source tree.

## Supported UI

Launch UI support is prefab-first:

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
```

Prompt-first and external design import UI are not part of the public launch surface.

## Studio Handoff

Agents can build the `.rbxl`, validate specs, and prepare reports. A human still opens Roblox Studio, connects Rojo, presses Play, and verifies runtime behavior unless a Studio MCP session is connected.

## Docs

- [User Docs](toolkit-v2/docs/user/README.md)
- [Getting Started](toolkit-v2/docs/user/GETTING-STARTED.md)
- [Existing Projects](toolkit-v2/docs/user/EXISTING-PROJECTS.md)
- [MCP Setup](toolkit-v2/docs/user/MCP-SETUP.md)
- [UI Quickstart](toolkit-v2/docs/user/UI-QUICKSTART.md)
- [Command Reference](toolkit-v2/docs/user/COMMANDS.md)

## Release Checks

Before publishing:

```bash
npm run tools:verify
npm run v2:generate-agent-surfaces
npm run v2:test:workflow-surface
npm run v2:list-commands
npm run security:scan
npm run v2:build:echohunt
```
