# Bloxkit AI Agent Guide

These instructions apply to the `bloxkit-ai` template repo and to generated Bloxkit projects.

## Core Rules

- Work from the current repo root. Do not use hard-coded absolute paths.
- Prefer the shared workflow runner: `node toolkit-v2/scripts/command-runner.mjs /command`.
- Keep Codex, Claude Code, and Claude Desktop behavior aligned by updating `toolkit-v2/commands/` first, then running `npm run v2:generate-agent-surfaces`.
- Do not edit generated project output by hand unless you are debugging the generator. Change specs, overrides, or toolkit scripts, then rebuild.
- Treat `generated-project/`, `reports/`, `builds/`, `node_modules/`, `.rokit/`, and `.bloxkit/cache/` as generated or local runtime output.
- Never commit personal paths, local machine names, private emails, API keys, tokens, or generated dependency folders.

## Standard Setup

Run these before normal development:

```bash
npm install
npm run tools:verify
```

If setup fails, run:

```bash
npm run fix-myself -- --dry-run
npm run fix-myself
```

`/fix-myself` checks Node, npm, Rokit, Rojo, StyLua, Wally, Selene, and Lune. It runs safe install and validation steps, then reports any manual Studio or Rojo work that remains.

## Main Workflows

- New standalone game: `/new-game "Game Name"`
- Existing Rojo repo: `/adopt-project --repo-root ../your-existing-game`
- Existing Bloxkit project setup: `/setup`
- Validate a project: `/doctor`, `/test`, `/runtime`
- Build a project: `/build`
- Serve to Studio: `/serve`
- Add prefab UI: `/ui-add-shop`, `/ui-add-inventory`, `/ui-add-upgrade-menu`, `/ui-add-settings`, `/ui-add-daily-rewards`, `/ui-add-quest-log`, `/ui-add-hud`, `/ui-add-popup`
- Preview UI: `/ui-preview [Screen.Shop]`

## Validation

Before handing off template changes, run:

```bash
npm run tools:verify
npm run v2:generate-agent-surfaces
npm run v2:test:workflow-surface
npm run v2:list-commands
npm run security:scan
```

For a generated project, run:

```bash
npm run setup
npm run build
npm run doctor
```

## Studio Handoff

Agents can prepare projects and build `.rbxl` files. A human still needs to open Roblox Studio, connect Rojo, press Play, and verify visual or gameplay behavior unless a Studio MCP session is available.
