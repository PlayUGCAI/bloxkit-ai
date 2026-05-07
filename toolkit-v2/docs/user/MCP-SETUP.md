# MCP Setup

## Supported Clients

- Codex: use the generated skills under `skills/`
- Claude Code: use `.claude/commands/`
- Claude Desktop on macOS and Windows: install `toolkit-v2/claude-desktop/bloxkit-agent-workflows.mcpb`

Linux support is through Claude Code plus the normal Roblox Studio and Rojo workflow. Claude Desktop MCPB packaging is documented for macOS and Windows.

## Roblox Studio

After a project is built:

1. Open the generated `.rbxl` in Roblox Studio.
2. Run `/serve` from the project root.
3. Connect the Rojo plugin.
4. Connect `Roblox_Studio` MCP in your agent client if available.

If the MCP connection is not available, use the Studio handoff steps printed by `/setup`, `/runtime`, or `/fix-myself`.
