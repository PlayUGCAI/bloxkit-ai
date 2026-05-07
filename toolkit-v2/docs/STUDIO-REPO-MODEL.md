# Studio Repo Model

## The intended architecture

`bloxkit-ai` is the **toolkit repo**.

Real games should be their **own repos**.

That means:

- `bloxkit-ai` keeps generators, commands, docs, examples, and upgrade logic
- each game repo vendors its own `toolkit-v2` snapshot
- upgrades happen intentionally through `/upgrade-project`
- examples stay in `toolkit-v2/examples/` for validation only

## Why not keep real games inside the engine repo?

That model is fine for examples and smoke tests, but it is a poor fit for a real studio because:

- each game should have its own release cadence
- each team should own its own repo history
- branch hygiene is cleaner with separate repos
- CI and permissions are easier per game
- upgrades should be reviewed intentionally, not inherited invisibly

## Supported paths

### New game

- open `bloxkit-ai`
- run `/new-game "Game Name"`
- get a standalone sibling repo

### Existing Rojo project

- open the project repo
- run `/adopt-project`
- get a `bloxkit/` sidecar plus local `toolkit-v2/`

## Upgrade model

Game repos do not stay coupled to the engine repo at runtime.

Instead:

- use the game repo normally
- pull in newer Bloxkit changes with `/upgrade-project`
- review the resulting upgrade reports and PR
