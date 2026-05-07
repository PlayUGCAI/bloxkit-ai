# Rojo And Worktrees

Rojo hot reload only syncs the folder that the currently connected `rojo serve` process is serving.

That means:

- if Studio is connected to the wrong checkout, it will keep syncing the wrong files
- switching branches or worktrees on disk does not magically move the Studio plugin to a new source folder

## Recommended rules

1. Each project should declare a `rojo.servePort` in its experience spec.
2. Generated projects should always be served through the project-local `npm run serve` command.
3. If you work from multiple checkouts or worktrees, give each active checkout a different port by setting:

```bash
BLOXKIT_ROJO_PORT=34972 npm run serve
```

4. If Studio looks stale, check these three things first:
   - which folder is running `rojo serve`
   - which port that server is listening on
   - whether the Studio plugin is connected to that same port

## Fast diagnosis

When a generated project uses the v2 command layer, `npm run setup` will tell you:

- the built `.rbxl` path
- the expected Rojo connect address and port
- the exact source folder being served

## Important limitation

The `rojo serve` side can be automated from the terminal.
The Studio plugin connection is still the piece that may require a manual reconnect when you switch from one checkout/worktree to another.
