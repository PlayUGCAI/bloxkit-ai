# Fix Myself

`/fix-myself` is the repair workflow for install and toolchain problems.

Run it from either the `bloxkit-ai` repo root or a generated Bloxkit project root:

```text
/fix-myself --dry-run
/fix-myself
```

It checks:

- Node.js and npm
- Rokit
- Rojo
- StyLua
- Wally
- Selene
- Lune

It then runs safe repairs:

- `rokit install`
- `npm install` when a `package.json` is present
- Bloxkit command surface checks
- `/doctor` on generated projects when possible

If a platform needs manual action, the command prints the exact next step. On Windows, the runner uses Node process spawning that works with `.cmd` shims and paths with spaces.
