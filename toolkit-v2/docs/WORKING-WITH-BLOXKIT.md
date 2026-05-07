# Working With Bloxkit

This is the short guide for how to use Bloxkit well.

## Core rule

The repo is the source of truth.

Inside the repo, `specs/` are the source of truth.

## What belongs where

- `specs/`
  - machine-readable truth
  - places
  - features
  - assets
  - canonical UI specs
- `overrides/`
  - handwritten gameplay logic that must survive regeneration
- `generated-project/`
  - emitted output
  - safe to replace
  - not the place to hand-edit important logic

## Best practices

- Start with specs first.
- Use `overrides/` only when generated output is not enough.
- Keep generated files disposable.
- Run `doctor`, `runtime`, `persistence-proof`, and `travel-proof` regularly.
- Use the built-in RobloxUI Engine and preview flow instead of external design sync.
- Prefer one small change at a time:
  - one feature
  - one place
  - one UI screen

## Recommended order when building

1. add or edit specs
2. regenerate
3. run doctor
4. run test
5. run runtime
6. verify in Studio with MCP

## Good habits

- keep feature scopes small
- make UI semantic and reusable
- move asset IDs into asset specs
- add place travel metadata before published teleport testing
- write runtime findings back into repo reports

## Bad habits

- hand-editing generated config
- burying core logic in generated files
- leaving asset permissions unknown
- skipping runtime proof for anything important
- assuming Rojo being connected means Studio is definitely fresh
