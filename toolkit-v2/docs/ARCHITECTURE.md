# v2 Architecture

## Operating Model

- `Codex/Claude` owns architecture, specs, multi-file edits, and generated artifacts.
- `Roblox Studio MCP` is required for live hierarchy inspection, runtime testing, playtest automation, and console harvesting.
- `Rojo` remains the sync layer between repository and Studio.
- `Creator Hub` and `ReflectionService` provide API freshness.
- `RobloxUI Engine` is the supported UI authoring path in `main`.

## Non-Negotiable Rules

1. No feature is implemented without a feature spec.
2. No place is added without a place spec.
3. No asset ID is hard-coded directly into gameplay logic without an asset record.
4. No system is invented ad hoc if a canonical system bundle already exists.
5. If runtime evidence disproves a planned architecture decision, the template is updated first and the feature is rebuilt on top of the template.

## Generated Artifacts

The generator emits:

- Rojo config
- bootstrap order
- remote manifest
- system manifest
- place manifest
- test manifest
- Luau manifest modules for runtime lookup

Those generated artifacts are intended to replace manually curated files that tend to drift.

## Generated Plus Overrides

v2 supports a two-layer model for examples and future templates:

- `specs/` describe what must exist
- generated output creates the deterministic project skeleton
- optional `overrides/` reapply handwritten implementations after generation

This is the current path for Echo Hunt. The generator owns placement, manifests, and stubs. The override layer owns the real gameplay systems that have already been proven useful enough to keep. This avoids the old failure mode where a regeneration wipes out the only working implementation.

## Runtime Validation

Runtime validation should happen in layers:

1. doctor checks repository structure and generator contracts
2. Rojo build checks DataModel mapping health
3. StudioTestService verifies generated remotes, module presence, and required world instances
4. Roblox Studio MCP should inspect the live hierarchy, capture console output, and exercise playflows

The generated Studio test harness now validates both remote contracts and generated module contracts so template drift shows up before a user starts debugging gameplay behavior by hand.

## RobloxUI Engine

The supported UI stack is:

- slash commands and agent prompts
- deterministic RobloxUI document + screen specs
- compiler and runtime generation
- static preview artifacts
- Studio verification through Rojo and Roblox Studio MCP

The archived Figma/Make work is retained only for research and is not part of the supported `main` product surface.
