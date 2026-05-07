---
name: persistence-proof
description: Prepare the persistence validation reports and build artifacts. Use when the user wants to run /persistence-proof from a Bloxkit repo or project.
---

# /persistence-proof

Use the shared Bloxkit workflow runner instead of rebuilding this flow manually.

Workflow:

1. Confirm you are in the current Bloxkit project root.
2. Run `node toolkit-v2/scripts/command-runner.mjs /persistence-proof` with any user arguments filled in.
3. Do not substitute lower-level scripts unless you are debugging the shared workflow.
4. Return the command summary, changed artifacts, and any remaining manual Studio or MCP steps.
