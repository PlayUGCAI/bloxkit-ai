# Asset Governance

Every gameplay-facing asset should be declared in a machine-readable asset spec.

## Required mindset

- raw asset IDs do not belong in gameplay modules
- placeholders are allowed during development, but they must be explicit
- approved assets need review metadata, not just an ID

## Minimum useful fields

- `id`
- `label`
- `source`
- `kind`
- `permissionStatus`
- `fallbackId` when the asset is optional or replaceable
- `approvalSource` for anything not created entirely in-house
- `license` for approved assets
- `usagePolicy`

## Review statuses

- `placeholder`
- `pending`
- `approved`
- `rejected`

## Shipping rule

Do not ship assets with `permissionStatus: unknown`.

Do not ship blocked assets without a fallback.

Do not ship approved external assets without enough metadata to understand where they came from and why they are safe to use.
