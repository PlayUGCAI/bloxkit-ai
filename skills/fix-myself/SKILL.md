---
name: fix-myself
description: Diagnose toolchain, install, and generated-project issues, then run safe repairs. Use when the user wants to run /fix-myself from a Bloxkit repo or project.
---

# /fix-myself

Use the shared Bloxkit workflow runner instead of rebuilding this flow manually.

Workflow:

1. Confirm you are in the current Bloxkit project root.
2. Run `node toolkit-v2/scripts/command-runner.mjs /fix-myself [--dry-run]` with any user arguments filled in.
3. Do not substitute lower-level scripts unless you are debugging the shared workflow.
4. Return the command summary, changed artifacts, and any remaining manual Studio or MCP steps.
