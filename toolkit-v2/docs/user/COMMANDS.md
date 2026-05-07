# Agent Commands

Use these commands inside Codex, Claude Code, or the generated Claude Desktop package.

## /adopt-project

Add a safe Bloxkit sidecar to an existing Rojo project without replacing the project layout.

Syntax:

`/adopt-project ["Project Name"] [--repo-root ../existing-game] [--slug adopted-project]`

Example:

`/adopt-project "Factory Ops" --repo-root ../factory-ops`

Run from: repo-root

## /build

Rebuild the current project from specs and produce the latest .rbxl.

Example:

`/build`

Run from: project-root

## /doctor

Audit the current project and write the doctor report.

Example:

`/doctor`

Run from: project-root

## /fix-myself

Diagnose toolchain, install, and generated-project issues, then run safe repairs.

Syntax:

`/fix-myself [--dry-run]`

Example:

`/fix-myself --dry-run`

Run from: any

## /new-feature

Create a new feature spec and any starter UI scaffolds needed for it.

Syntax:

`/new-feature "Feature Name" [--systems ui,inventory] [--summary "One line summary"]`

Example:

`/new-feature "Inventory Upgrade Loop" --systems ui,inventory`

Run from: project-root

## /new-game

Create a standalone game repo and complete the full onboarding flow in one command.

Aliases: `/setup-new-game`

Syntax:

`/new-game "My First Game" [--slug my-first-game] [--output-root ../studio-games] [--template starter] [--skip-git-init]`

Example:

`/new-game "My First Game"`

Run from: repo-root

## /new-place

Add a new place spec and wire it into the project manifest.

Aliases: `/add-place`

Syntax:

`/new-place "Day 2 Factory" [--role gameplay] [--teleport-targets hub]`

Example:

`/new-place "Day 2 Factory" --role gameplay --teleport-targets hub`

Run from: project-root

## /persistence-proof

Prepare the persistence validation reports and build artifacts.

Example:

`/persistence-proof`

Run from: project-root

## /runtime

Prepare the runtime checklist and build artifacts for Studio validation.

Example:

`/runtime`

Run from: project-root

## /serve

Start live sync so Studio picks up generated and override changes.

Example:

`/serve`

Run from: project-root

## /setup

Rebuild and validate the current project so it is ready for Studio.

Example:

`/setup`

Run from: project-root

## /test

Validate the current project and build a fresh place file.

Aliases: `/run-tests`

Example:

`/test`

Run from: project-root

## /travel-proof

Prepare the multi-place travel validation reports and build artifacts.

Example:

`/travel-proof`

Run from: project-root

## /ui-add-daily-rewards

Add the built-in RobloxUI daily rewards prefab and immediately generate preview artifacts.

Syntax:

`/ui-add-daily-rewards [--theme simulator]`

Example:

`/ui-add-daily-rewards`

Run from: project-root

## /ui-add-hud

Add the built-in RobloxUI HUD prefab and immediately generate preview artifacts.

Syntax:

`/ui-add-hud [--theme simulator]`

Example:

`/ui-add-hud`

Run from: project-root

## /ui-add-inventory

Add the built-in RobloxUI inventory prefab and immediately generate preview artifacts.

Syntax:

`/ui-add-inventory [--theme simulator] [--prompt "weapon loadout with rarity tags"]`

Example:

`/ui-add-inventory`

Run from: project-root

## /ui-add-leaderboard

Add the built-in RobloxUI leaderboard prefab and immediately generate preview artifacts.

Syntax:

`/ui-add-leaderboard [--theme simulator] [--prompt "top players by kills"]`

Example:

`/ui-add-leaderboard`

Run from: project-root

## /ui-add-popup

Add the built-in RobloxUI popup prefab and immediately generate preview artifacts.

Syntax:

`/ui-add-popup [--theme simulator] [--prompt "confirm purchase"]`

Example:

`/ui-add-popup`

Run from: project-root

## /ui-add-quest-log

Add the built-in RobloxUI quest log prefab and immediately generate preview artifacts.

Syntax:

`/ui-add-quest-log [--theme simulator]`

Example:

`/ui-add-quest-log`

Run from: project-root

## /ui-add-settings

Add the built-in RobloxUI settings prefab and immediately generate preview artifacts.

Syntax:

`/ui-add-settings [--theme simulator]`

Example:

`/ui-add-settings`

Run from: project-root

## /ui-add-shop

Add the built-in RobloxUI shop prefab and immediately generate preview artifacts.

Syntax:

`/ui-add-shop [--theme simulator] [--prompt "premium pet shop"]`

Example:

`/ui-add-shop`

Run from: project-root

## /ui-add-upgrade-menu

Add the built-in RobloxUI upgrade menu prefab and immediately generate preview artifacts.

Syntax:

`/ui-add-upgrade-menu [--theme simulator]`

Example:

`/ui-add-upgrade-menu`

Run from: project-root

## /ui-preview

Render a fast static preview artifact for the current RobloxUI screen.

Syntax:

`/ui-preview [Screen.Shop]`

Example:

`/ui-preview`

Run from: project-root

## /ui

Validate and rebuild canonical Roblox UI specs from supported prefab workflows.

Syntax:

`/ui [validate] [build]`

Example:

`/ui validate`

Run from: project-root

## /upgrade-project

Refresh a game repo to a newer Bloxkit snapshot and write upgrade reports before gameplay validation.

Syntax:

`/upgrade-project [--source-repo ../bloxkit-ai]`

Example:

`/upgrade-project`

Run from: repo-root

