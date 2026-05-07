# Release Gates

This document is the product-readiness checklist for `bloxkit-ai` v2.

The goal is not "it worked once." The goal is "a new user can follow the docs, create a game, and get a reliable Roblox project without handholding."

## Internal Alpha

These are the minimum gates for the toolkit to count as an internal alpha:

- New experience creation works from one command.
- Project-local `setup`, `build`, `serve`, `doctor`, and `test` scripts work.
- Project-local `feature` and `place` scaffolding work.
- Rojo + Roblox Studio MCP setup is documented and tested.
- At least one proving-ground game has a live MCP-verified loop.
- Persistence bundle exists and is server-authoritative.
- Asset registry and doctor checks enforce basic governance.

Current status:

- Mostly met.
- Echo Hunt satisfies the strongest live-runtime proof today.
- Starter-project creation and command flows are now working.

## Private Beta

These gates should be true before external testers use the toolkit heavily:

- Two materially different example projects exist and both generate cleanly.
- StudioTestService harness validates runtime smoke for generated projects.
- Persistence has restart/rejoin proof and safe migration proof.
- Multi-place scaffolding works and at least one non-trivial place flow is validated.
- The docs are clear enough that a fresh tester can complete setup from scratch.
- The AI command flow does not require understanding toolkit internals.
- Runtime reports live in the repo, not only in chat history.

Current status:

- In progress.
- Echo Hunt is the first proving-ground game.
- Scrap Magnet Simulator is the second proving-ground game now being built.
- Portal Plaza Showcase is the third proving-ground game and is being used to harden multi-place specs plus place-flow UI validation.
- Scrap Magnet Simulator now has live MCP proof for collection, selling, daily rewards, upgrades, crates, zone unlock, and rebirth.
- Echo Hunt now has a real datastore-backed `studio_datastore` restart/rejoin proof pass.
- Scrap Magnet Simulator now also has a real datastore-backed `studio_datastore` restart/rejoin proof pass.
- The toolkit now generates a dedicated persistence proof runbook so future proof passes are deterministic instead of ad hoc.
- The generic UI runtime is now proven beyond HUDs through a live semantic simulator console screen.
- `npm run runtime` now generates `runtime-artifacts.json` in addition to the checklist and suite.

## Paid Launch

These gates should be true before selling the toolkit:

- Three example projects cover different Roblox archetypes.
- Fresh-machine onboarding is tested and repeatable.
- RobloxUI Engine prefabs generate polished screens without requiring Figma.
- Static preview is fast enough that users see UI before opening Studio.
- Core systems are proven across:
  - persistence
  - UI
  - place management
  - teleportation
  - inventory/equipment
  - progression
  - audio/asset governance
  - runtime validation
- Upgrade/migration notes exist for toolkit releases.
- Support boundaries are documented:
  - what is guaranteed
  - what is experimental
  - what is deferred
- Multiplayer status is explicit and not implied if still incomplete.
- The template can be used successfully without the original author nearby.

Current status:

- Not ready yet.
- The supported direction is now RobloxUI Engine first, with archived Figma research kept out of the product surface.

## Non-Negotiable Product Proof

Before launch, these should all be true:

1. A new user can create a game and press Play without startup errors.
2. A new user can add a feature and regenerate without breaking the project.
3. A new user can add a place and regenerate without breaking the project.
4. Runtime validation catches common drift before manual debugging starts.
5. Example projects prove the engine across more than one game shape.

## Deferred But Tracked

- Multiplayer is intentionally deferred and tracked separately in [MULTIPLAYER-BACKLOG.md](MULTIPLAYER-BACKLOG.md).
