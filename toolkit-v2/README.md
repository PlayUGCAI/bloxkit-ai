# Bloxkit Toolkit

`toolkit-v2` contains the command registry, generators, schemas, docs, and agent surface generation for Bloxkit AI.

Primary entry points:

- `commands/` is the source of truth for slash workflows.
- `scripts/command-runner.mjs` executes commands for Codex, Claude Code, and Claude Desktop.
- `scripts/generate-agent-surfaces.mjs` writes `skills/`, `.claude/commands/`, Claude Desktop prompts, and command docs.
- `scripts/fix-myself.mjs` repairs common local setup problems.

Public workflows:

- `/new-game`
- `/adopt-project`
- `/setup`
- `/build`
- `/serve`
- `/doctor`
- `/test`
- `/runtime`
- `/persistence-proof`
- `/travel-proof`
- `/new-feature`
- `/new-place`
- `/fix-myself`
- `/ui`
- `/ui-add-shop`
- `/ui-add-inventory`
- `/ui-add-upgrade-menu`
- `/ui-add-settings`
- `/ui-add-daily-rewards`
- `/ui-add-quest-log`
- `/ui-add-hud`
- `/ui-add-popup`
- `/ui-preview`
- `/upgrade-project`

End-user docs live in `docs/user/`.
