# Contract Principles

## Placement

- Shared modules live under `src/shared/`.
- Server modules live under `src/server/`.
- Client modules live under `src/client/`.
- Place-specific modules are declared by place specs and emitted into generated manifests.

## Lifecycle

Every system participates in explicit phases:

1. `define`
2. `create`
3. `init`
4. `start`
5. `ready`

No gameplay code should rely on unspecified load timing.

## Runtime Safety

- Avoid raw `WaitForChild()` in application-level feature code when a generated runtime manifest can be used.
- All remotes must be declared in specs before they are created in code.
- All client-facing state is read-only unless explicitly declared as client-authored input and server-validated.

## Testing

- Static and build validation are required.
- Runtime validation is required.
- End-to-end playflow coverage is required for core loops.
