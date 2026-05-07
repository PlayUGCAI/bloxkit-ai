import test from "node:test";
import assert from "node:assert/strict";

import { loadWorkflowSpecs, resolveWorkflow } from "../scripts/workflow-registry.mjs";

test("workflow registry loads the public command set", async () => {
  const workflows = await loadWorkflowSpecs();
  const publicNames = workflows.filter((workflow) => workflow.surfaces.length > 0).map((workflow) => workflow.name);

  for (const expected of [
    "/adopt-project",
    "/new-game",
    "/setup",
    "/build",
    "/serve",
    "/doctor",
    "/fix-myself",
    "/test",
    "/runtime",
    "/persistence-proof",
    "/travel-proof",
    "/new-feature",
    "/new-place",
    "/ui",
    "/ui-add-shop",
    "/ui-add-inventory",
    "/ui-add-upgrade-menu",
    "/ui-add-settings",
    "/ui-add-daily-rewards",
    "/ui-add-quest-log",
    "/ui-add-leaderboard",
    "/ui-add-hud",
    "/ui-add-popup",
    "/ui-preview",
    "/upgrade-project"
  ]) {
    assert.ok(publicNames.includes(expected), `missing public workflow ${expected}`);
  }
});

test("workflow aliases resolve to their canonical workflows", async () => {
  assert.equal((await resolveWorkflow("/setup-new-game")).name, "/new-game");
  assert.equal((await resolveWorkflow("/run-tests")).name, "/test");
  assert.equal((await resolveWorkflow("/add-place")).name, "/new-place");
});
