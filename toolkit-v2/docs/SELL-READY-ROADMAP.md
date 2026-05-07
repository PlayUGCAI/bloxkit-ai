# Sell-Ready RobloxUI Roadmap

This document is the commercialization roadmap for `bloxkit-ai`.

Target audience order:

1. indie Roblox developers
2. Roblox Studios and larger teams

Product goal:

- a developer can describe a feature
- the agent generates or updates the game safely
- the developer sees a fast preview before Studio
- the project builds cleanly
- the result is verified in Roblox Studio through a deterministic validation loop

## Product direction

The supported UI path is now the internal `RobloxUI Engine`.

That means:

- prefab commands are the default entry point
- `/ui-add-custom` is constrained to allowlisted composition
- static preview is part of the default loop
- Figma research is archived and not part of the supported `main` workflow

## Phase 0: Repo reset and archive

- preserve the Figma/Make work in a dedicated archive branch and tag
- remove Figma commands, docs, skills, generated surfaces, schemas, and tests from `main`
- rewrite public docs so RobloxUI Engine is the only supported UI path

## Phase 1: Core RobloxUI engine hardening

- replace loose UI screen handling with the stricter RobloxUI document contract
- enforce an allowlisted component library
- validate and auto-fix common LLM mistakes
- centralize responsive behavior, motion intents, tokens, and assets
- make the compiler the shared source of truth for preview and runtime

## Phase 2: Premium visual system

- ship a reusable skin kit with 9-slice panel shells, button skins, badges, slot frames, and icon atlases
- move premium Roblox polish out of ad hoc gradients and into asset-backed variants
- ship theme profiles for major Roblox genres

## Phase 3: Prefab coverage

Ship production-quality prefabs for:

- shop
- inventory
- upgrade menu
- settings
- daily rewards
- quest log
- HUD
- popup/modal

Every prefab should:

- render well with placeholder-safe content
- generate preview artifacts immediately
- fit common desktop/mobile/tablet layouts
- pass build and runtime smoke validation

## Phase 4: Preview and validation loop

- generate a static preview after every UI command
- keep preview composition aligned with runtime composition
- add runtime smoke, parity, and golden visual tests
- make fresh-machine onboarding and live Studio validation repeatable

## Phase 5: Sell-ready product layer

- polished docs and examples
- support boundaries and release gates
- pricing/packaging guidance
- support-ready templates for bugs and customer reports
- upgrade and migration policy

## Phase 6: Roblox Studios readiness

- stronger policy controls
- auditability of generated UI changes
- team-safe generated-project workflows
- validation on larger, multi-place projects

## Definition of done for paid alpha

The indie paid-alpha bar is:

- prefab-first UI feels polished enough to ship in a real Roblox game
- custom UI requests stay within supported boundaries and are explained clearly
- preview is fast and trustworthy
- build, serve, and Studio verification are stable
- a new customer can onboard without the original author nearby

## Source of truth for execution

The ordered GitHub backlog is the execution list.

Issue titles are prefixed by priority and order:

- `[P0-*]` blocker / launch-critical
- `[P1-*]` next-wave productization
- `[P2-*]` later-stage Roblox Studios hardening
