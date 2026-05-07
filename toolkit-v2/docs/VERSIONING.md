# Versioning

`bloxkit-ai` v2 should be versioned like a product, not a loose template dump.

## Rules

- Bump `major` when the canonical spec contracts change incompatibly.
- Bump `minor` when new systems, commands, or spec fields are added compatibly.
- Bump `patch` for bug fixes, doc fixes, runtime hardening, and report changes.

## What counts as a contract

- JSON schemas under `toolkit-v2/schemas/`
- generated project command surface
- canonical system bundle behavior
- runtime suite/report structure
- persistence profile schema version

## Release notes must always call out

- changed schemas
- required migration steps
- new proving-ground coverage
- newly supported or still unsupported workflows

## Pre-release labels

- `internal-alpha`
- `private-beta`
- `launch-candidate`

Do not market a build as generally shippable without release notes and migration notes.
