# Canonical UI Spec

The canonical Roblox UI spec is the primary public UI contract in `bloxkit-ai` v2.

That is true whether UI starts from:

- a plain-language prompt
- a RobloxUI prefab command
- another LLM or external generator
- a human-written YAML or JSON file

The renderer only consumes canonical UI specs.

## Spec families

Projects should keep UI definitions in:

- `specs/ui-theme/`
- `specs/ui-component-map/`
- `specs/ui-screen/`

These are the stable interfaces other tools should target.

## Theme spec

Theme specs define reusable tokens:

- colors
- numbers

The generated runtime exposes:

- raw `Tokens`
- runtime-safe `Colors`
- `Padding`
- `CornerRadius`

## Component map spec

Component maps translate upstream design-system names into canonical Roblox UI kinds.

Example:

- `Panel.Window` -> `Panel`
- `Panel.Popup` -> `Modal`
- `Button.Primary` -> `Button`

This lets upstream generators preserve semantics instead of flattening components into raw rectangles.

## Screen spec

Screen specs define:

- screen metadata
- layout
- responsive intent
- state remote bindings
- semantic components
- interactions
- assets

Useful binding-oriented component fields now include:

- `bind`
- `titleBind`
- `selectedBind`
- `progressBind`
- `itemsBind`
- `hideWhenEmpty`

Collection-driven components can now take arrays of either:

- strings
- structured items with fields like `id`, `label`, `value`, `description`, `badge`, and `selected`

Supported source modes:

- `prompt`
- `prefab`
- `external_spec`
- `mixed`

## Why this exists

The canonical spec is the stable product interface because it is:

- semantic
- deterministic
- diffable
- versioned
- human-readable
- easy for LLMs and external tools to emit directly

## Current workflow

Use direct canonical specs through the supported engine:

1. `npm run ui -- prompt --prompt "Inventory Screen"`
2. edit the generated files in `specs/ui-screen/`
3. `npm run ui -- validate`
4. `npm run ui -- build`
