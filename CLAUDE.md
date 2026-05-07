# Bloxkit AI Claude Guide

Claude Code and Claude Desktop should use the same workflow registry as Codex.

## Use The Shared Runner

Run Bloxkit commands through:

```bash
node toolkit-v2/scripts/command-runner.mjs /command
```

Do not recreate command logic in global Claude files. If a command needs to change, edit `toolkit-v2/commands/*.yaml`, then regenerate surfaces:

```bash
npm run v2:generate-agent-surfaces
```

Generated Claude Code commands live in `.claude/commands/`. Codex skills live in `skills/`. Claude Desktop prompt packaging lives in `toolkit-v2/claude-desktop/`.

## Setup And Repair

Start with:

```bash
npm install
npm run tools:verify
```

If tools or paths are broken, run:

```bash
node toolkit-v2/scripts/command-runner.mjs /fix-myself --dry-run
node toolkit-v2/scripts/command-runner.mjs /fix-myself
```

`/fix-myself` verifies Node, npm, Rokit, Rojo, StyLua, Wally, Selene, and Lune, then runs safe repairs for the repo or current generated project.

## Public UI Surface

Launch UI support is prefab-first:

- `/ui-add-shop`
- `/ui-add-inventory`
- `/ui-add-upgrade-menu`
- `/ui-add-settings`
- `/ui-add-daily-rewards`
- `/ui-add-quest-log`
- `/ui-add-hud`
- `/ui-add-popup`
- `/ui-preview`

Do not document or recommend prompt-first UI generation for launch.

## Privacy Rule

Never write personal paths, local user names, private emails, tokens, or checked-in dependency folders into repo files. Run `npm run security:scan` before publishing.
