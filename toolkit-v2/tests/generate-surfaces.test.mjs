import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { generateAgentSurfaces } from "../scripts/generate-agent-surfaces.mjs";

test("surface generator writes codex, claude, desktop, and docs assets", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "bloxkit-surfaces-"));
  try {
    await generateAgentSurfaces(tempDir);

    for (const expectedPath of [
      ".claude/commands/adopt-project.md",
      ".claude/commands/new-game.md",
      ".claude/commands/setup-new-game.md",
      ".claude/commands/upgrade-project.md",
      ".claude/commands/fix-myself.md",
      "skills/adopt-project/SKILL.md",
      "skills/new-game/SKILL.md",
      "skills/setup-new-game/SKILL.md",
      "skills/upgrade-project/SKILL.md",
      "skills/fix-myself/SKILL.md",
      "toolkit-v2/claude-desktop/server.mjs",
      "toolkit-v2/claude-desktop/manifest.json",
      "toolkit-v2/docs/user/COMMANDS.md"
    ]) {
      await fs.access(path.join(tempDir, expectedPath));
    }

    const manifest = JSON.parse(await fs.readFile(path.join(tempDir, "toolkit-v2/claude-desktop/manifest.json"), "utf8"));
    const promptNames = manifest.prompts.map((prompt) => prompt.name);
    assert.ok(promptNames.includes("new-game"));
    assert.ok(promptNames.includes("setup-new-game"));
    assert.ok(promptNames.includes("adopt-project"));
    assert.ok(promptNames.includes("upgrade-project"));
    assert.ok(promptNames.includes("fix-myself"));
    assert.ok(promptNames.includes("ui-add-shop"));
    assert.ok(promptNames.includes("ui-preview"));

    const commandsDoc = await fs.readFile(path.join(tempDir, "toolkit-v2/docs/user/COMMANDS.md"), "utf8");
    assert.match(commandsDoc, /\/ui-add-shop/);
    assert.match(commandsDoc, /\/fix-myself/);
    assert.doesNotMatch(commandsDoc, /\/ui-add-custom/);
    assert.match(commandsDoc, /\/ui-preview \[Screen\.Shop\]/);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});
