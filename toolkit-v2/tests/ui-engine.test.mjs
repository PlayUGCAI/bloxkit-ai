import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import YAML from "yaml";

import {
  buildPrefabScreen,
  classifyCustomUiIntent,
  createRobloxUiTheme,
  ensureRobloxUiTheme,
  uiEngineDocumentPath,
  upsertUiEngineDocument,
  validatePrefabAllowlist,
  writePreviewArtifacts
} from "../scripts/ui-engine.mjs";

test("buildPrefabScreen creates a RobloxUI shop prefab", () => {
  const screen = buildPrefabScreen("shop", { themeProfile: "simulator" });
  assert.equal(screen.id, "shop");
  assert.equal(screen.metadata.prefabRecipe, "shop");
  assert.equal(screen.themeRef, "roblox_simulator");
  assert.ok(screen.components.some((component) => component.id === "gift_button"));
  const chatCard = screen.components.find((component) => component.id === "chat_card");
  const chatIcon = screen.components.find((component) => component.id === "chat_card_icon");
  const bagIcon = screen.components.find((component) => component.id === "bag_card_icon");
  assert.deepEqual(chatCard?.children, ["chat_card_title", "chat_card_subtitle", "chat_card_icon"]);
  assert.equal(chatIcon?.layout?.position?.yOffset, 108);
  assert.equal(bagIcon?.layout?.position?.yOffset, 142);
  validatePrefabAllowlist(screen);
});

test("classifyCustomUiIntent maps common prompts to the closest prefab", () => {
  assert.equal(classifyCustomUiIntent("pet inventory with rarity").recipe, "inventory");
  assert.equal(classifyCustomUiIntent("rebirth upgrade menu").recipe, "upgrade-menu");
  assert.equal(classifyCustomUiIntent("merchant shop bundles").recipe, "shop");
  assert.equal(classifyCustomUiIntent("top players leaderboard by kills").recipe, "leaderboard");
});

test("buildPrefabScreen creates a RobloxUI leaderboard prefab", () => {
  const screen = buildPrefabScreen("leaderboard", { themeProfile: "simulator" });
  assert.equal(screen.id, "leaderboard");
  assert.equal(screen.metadata.prefabRecipe, "leaderboard");
  assert.ok(screen.components.some((component) => component.id === "leaderboard_list"));
  assert.ok(screen.components.some((component) => component.id === "category_tabs"));
  assert.ok(screen.components.some((component) => component.id === "close_leaderboard"));
  validatePrefabAllowlist(screen);
});

test("RobloxUI engine writes theme, engine document, and preview artifacts", async () => {
  const projectDir = await fs.mkdtemp(path.join(os.tmpdir(), "bloxkit-ui-engine-"));
  try {
    await fs.mkdir(path.join(projectDir, "specs", "ui-theme"), { recursive: true });
    const { theme } = await ensureRobloxUiTheme(projectDir, "simulator");
    const screen = buildPrefabScreen("shop", { themeProfile: "simulator" });

    const preview = await writePreviewArtifacts(projectDir, screen, theme);
    const { document } = await upsertUiEngineDocument(projectDir, screen, theme.id, "simulator");

    await fs.access(preview.svgPath);
    await fs.access(preview.htmlPath);
    const svg = await fs.readFile(preview.svgPath, "utf8");
    assert.match(svg, /GIFT!/);

    const documentPath = uiEngineDocumentPath(projectDir);
    await fs.access(documentPath);
    const parsed = YAML.parse(await fs.readFile(documentPath, "utf8"));
    assert.equal(parsed.meta.source, "robloxui_engine");
    assert.ok(parsed.screens.some((entry) => entry.recipe === "shop"));
    assert.equal(document.tokens.activeTheme, "roblox_simulator");
  } finally {
    await fs.rm(projectDir, { recursive: true, force: true });
  }
});

test("createRobloxUiTheme returns expected theme ids", () => {
  assert.equal(createRobloxUiTheme("simulator").id, "roblox_simulator");
  assert.equal(createRobloxUiTheme("horror").id, "roblox_horror");
});
