---
name: upgrade-project
description: Refresh a game repo to a newer Bloxkit snapshot and write upgrade reports before gameplay validation. Use when the user wants to run /upgrade-project from a Bloxkit repo or project.
---

# /upgrade-project

Use the shared Bloxkit workflow runner instead of rebuilding this flow manually.

Workflow:

1. Confirm you are in the `bloxkit-ai` repo root.
2. Run `node toolkit-v2/scripts/command-runner.mjs /upgrade-project [--source-repo ../bloxkit-ai]` with any user arguments filled in.
3. Do not substitute lower-level scripts unless you are debugging the shared workflow.
4. Return the command summary, changed artifacts, and any remaining manual Studio or MCP steps.
