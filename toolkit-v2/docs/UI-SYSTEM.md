# UI System

`bloxkit-ai` v2 now has a real canonical UI contract.

The most important rule is:

- the canonical Roblox UI spec is the primary public contract
- RobloxUI Engine is the supported authoring path into that contract
- the runtime consumes canonical specs only

## Current model

- `ui-theme` specs define theme tokens.
- `ui-component-map` specs define semantic mappings from upstream design systems into Roblox UI kinds.
- `ui-screen` specs define the canonical screen structure.
- `UiSchemaRegistry` exposes themes, component maps, and screens to the runtime.
- `UiRuntimeController` renders canonical screens from that registry.
- screens can subscribe to a state remote and bind live payload fields into semantic components.
- `UiRuntimeSnapshot` exposes machine-readable UI snapshots for Roblox MCP runtime assertions.

## Canonical spec families

- `specs/ui-theme/`
- `specs/ui-component-map/`
- `specs/ui-screen/`

These files are the interface other tools should target directly.

## Current supported screen fields

- `version`
- `id`
- `featureId`
- `name`
- `source`
- `themeRef`
- `autoRender`
- `safeArea`
- `responsiveProfile`
- `stateRemote`
- `initialState`
- `layout`
- `style`
- `components`
- `interactions`
- `assets`
- `metadata`

## Current supported component kinds

- `ScreenRoot`
- `Panel`
- `Modal`
- `TopBar`
- `SectionHeader`
- `Text`
- `Button`
- `IconButton`
- `Image`
- `ProgressBar`
- `Tabs`
- `ScrollArea`
- `List`
- `Grid`
- `ItemSlot`
- `Tooltip`
- `Card`
- `Badge`
- `Toast`
- `Dialog`
- `InventoryGrid`
- `ShopOfferCard`
- `QuestRow`
- `CurrencyBar`

The generated renderer is still intentionally lightweight, but it is now useful for:

- starter welcome screens
- simple HUD shells
- basic status panels
- semantic panels and cards
- tab strips
- quest boards and offer panels
- scroll/list/grid shells
- remote-driven text/progress/list HUDs
- future engine-backed prefab expansion

This path is now proven live in Studio in the Scrap Magnet Simulator example for both:

- HUD-style screens
- semantic panel screens with tabs, cards, scroll areas, quest rows, and offer cards

It is not yet the final answer for:

- rich animated panels
- complex interactive inventory screens
- dynamic lists with large data sets
- advanced modal stacks

## Recommended use

Use the built-in renderer when:

- you need a predictable starter screen
- you want a low-risk spec-driven UI shell
- your screen can be expressed as a remote-driven HUD or panel
- the AI should be able to generate something simple and correct first

Use custom controllers when:

- a feature needs richer interactivity
- the UI must react to live gameplay state in a specialized way
- a screen is beyond the current generic renderer

## Near-term direction

The important rule is:

- prefer extending this path over inventing a brand new UI architecture for each game

## Binding conventions

The current generic binding path is:

- set `autoRender: true`
- set `themeRef`
- set `stateRemote` to a generated or feature-owned `RemoteEvent`
- give components a `bind`, `progressBind`, or `itemsBind`
- use `initialState` so the HUD is readable before the first remote payload arrives

Useful component fields:

- `bind`: maps a payload field into `Text`, `Badge`, or `Button`
- `progressBind`: maps a numeric payload field into `ProgressBar`
- `itemsBind`: maps an array payload field into `List`
- `format`: lets text components render values with `{value}`
- `hideWhenEmpty`: hides badges or labels when the bound value is blank

## Runtime validation

UI is now part of runtime automation, not just visual review.

- `npm run runtime` writes a Markdown checklist and a machine-readable `runtime-suite.json`
- `npm run runtime` also writes `runtime-artifacts.json` as a reusable capture template
- the checklist includes UI assertion snippets for `UiRuntimeSnapshot`
- Roblox MCP can execute those snippets directly in Studio

This means the current runtime proof loop can verify:

- required screens exist
- expected components exist
- bound text values update
- progress/list state is visible to MCP
- playflow-specific UI assertions are recorded in `runtime-suite.json`
- generated MCP snippets can inspect `UiRuntimeSnapshot` directly during Studio validation
- `UiRuntimeSnapshot` now records screen-relative descendant paths so repeated card/list rows are easier to inspect without name collisions

## UI authoring relationship

RobloxUI Engine is the supported upstream authoring path, but not the runtime itself.

- RobloxUI Engine -> canonical UI spec -> Roblox runtime
- prefab command -> canonical UI spec -> Roblox runtime

See:

- [CANONICAL-UI-SPEC.md](CANONICAL-UI-SPEC.md)
