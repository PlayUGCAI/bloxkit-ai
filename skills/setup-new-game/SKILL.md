---
name: setup-new-game
description: Create a standalone game repo and complete the full onboarding flow in one command. Use when the user wants to run /setup-new-game from a Bloxkit repo or project.
---

# /setup-new-game

Use the shared Bloxkit workflow runner instead of rebuilding this flow manually.

Workflow:

1. Confirm you are in the `bloxkit-ai` repo root.
2. If the user did not provide required arguments, ask for them before doing anything else.
3. Run `node toolkit-v2/scripts/command-runner.mjs /setup-new-game "My First Game" [--slug my-first-game] [--output-root ../studio-games] [--template starter] [--skip-git-init]` with the user arguments filled in.
4. Do not substitute lower-level scripts unless you are debugging the shared workflow.
5. Return the command summary, changed artifacts, and any remaining manual Studio or MCP steps.
