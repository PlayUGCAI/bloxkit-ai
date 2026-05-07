import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

import { readText, repoRoot } from "../scripts/shared.mjs";

const auditedFiles = [
  "README.md",
  "toolkit-v2/README.md",
  "toolkit-v2/docs/user/README.md",
  "toolkit-v2/docs/user/GETTING-STARTED.md",
  "toolkit-v2/docs/user/EXISTING-PROJECTS.md",
  "toolkit-v2/docs/user/FIX-MYSELF.md",
  "toolkit-v2/docs/user/MCP-SETUP.md",
  "toolkit-v2/docs/user/UI-QUICKSTART.md",
  "toolkit-v2/docs/user/END-TO-END-ALPHA-TEST.md",
  "toolkit-v2/docs/user/FRESH-MACHINE-QA.md",
  "toolkit-v2/docs/user/UPGRADE-PROJECT.md"
];

test("user-facing docs reflect the standalone repo model", async () => {
  for (const relativePath of auditedFiles) {
    const filePath = path.join(repoRoot, relativePath);
    const content = await readText(filePath);
    assert.equal(content.includes("toolkit-v2/projects"), false, `found old nested-project guidance in ${relativePath}`);
  }
});
