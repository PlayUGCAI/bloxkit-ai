---
description: Add a safe Bloxkit sidecar to an existing Rojo project without replacing the project layout.
argument-hint: "[\"Project Name\"] [--repo-root ../existing-game] [--slug adopted-project]"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the bloxkit-ai repo root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /adopt-project $ARGUMENTS`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/adopt-project "Factory Ops" --repo-root ../factory-ops`

Manual follow-up:

- After adoption, open the target repo and run /doctor from that repo root.
- Then run /runtime from that repo root.
- Open the sidecar generated .rbxl in Studio when you are ready to validate.
