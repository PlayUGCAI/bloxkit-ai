# Upgrade Guide

Use this guide when moving a project from one `bloxkit-ai` v2 release to another.

## Safe upgrade loop

1. Commit your current project state.
2. Read the release notes and schema changes.
3. Update the toolkit.
4. Re-run `npm run build`.
5. Re-run `npm run test`.
6. Re-run `npm run runtime`.
7. If persistence changed, run `npm run persistence-proof`.

## When to expect manual intervention

- schema field renames
- persistence migration changes
- new required asset governance metadata
- new place travel metadata for published teleportation

## Upgrade checklist

- `specs/experience.yaml` still validates
- place specs include travel metadata when needed
- asset specs include required review fields
- generated project commands still exist
- runtime reports regenerate cleanly

If an upgrade needs more than those steps, it should ship with a targeted migration note.
