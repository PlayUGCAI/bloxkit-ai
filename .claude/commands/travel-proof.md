---
description: Prepare the multi-place travel validation reports and build artifacts.
argument-hint: ""
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /travel-proof`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/travel-proof`

Manual follow-up:

- Open the built .rbxl in Studio.
- Follow the travel proof runbook.
