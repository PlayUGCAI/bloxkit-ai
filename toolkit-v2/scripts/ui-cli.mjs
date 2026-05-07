#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";

import YAML from "yaml";

import {
  buildPrefabScreen,
  classifyCustomUiIntent,
  createRobloxUiTheme,
  ensureRobloxUiTheme,
  readUiEngineDocument,
  uiEngineDocumentPath,
  upsertUiEngineDocument,
  validatePrefabAllowlist,
  writePreviewArtifacts
} from "./ui-engine.mjs";
import {
  ensureDir,
  fileExists,
  readYaml,
  slugifyFileName,
  validateAgainstSchema,
  toolkitRoot,
  writeText
} from "./shared.mjs";
import { runCommand } from "./process-utils.mjs";

function parseArgs(argv) {
  const args = {
    command: argv[0] ?? "help",
    projectDir: process.cwd(),
    prompt: null,
    screenName: null,
    inputPath: null,
    themeProfile: "simulator"
  };

  for (let index = 1; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--project-dir") {
      args.projectDir = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--prompt") {
      args.prompt = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--screen") {
      args.screenName = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--theme") {
      args.themeProfile = argv[index + 1];
      index += 1;
      continue;
    }
    if (!args.inputPath) {
      args.inputPath = token;
    }
  }

  return args;
}

function usageAndExit() {
  console.error("Usage: node toolkit-v2/scripts/ui-cli.mjs <validate|build|add-shop|add-inventory|add-upgrade-menu|add-settings|add-daily-rewards|add-quest-log|add-leaderboard|add-hud|add-popup|add-custom|preview> [--project-dir <dir>] [--prompt <text>] [--screen <name>] [--theme <profile>] [<input>]");
  process.exit(1);
}

function toPascalCase(value) {
  return slugifyFileName(value)
    .split("-")
    .filter(Boolean)
    .map((segment) => segment[0].toUpperCase() + segment.slice(1))
    .join("");
}

async function loadYamlDir(dirPath) {
  if (!(await fileExists(dirPath))) {
    return [];
  }
  const entries = await fs.readdir(dirPath);
  const results = [];
  for (const entry of entries.sort()) {
    if (!entry.endsWith(".yaml") && !entry.endsWith(".yml") && !entry.endsWith(".json")) {
      continue;
    }
    const fullPath = path.join(dirPath, entry);
    results.push({ filePath: fullPath, value: await readYaml(fullPath) });
  }
  return results;
}

async function loadExperienceSpec(projectDir) {
  const experiencePath = path.join(projectDir, "specs", "experience.yaml");
  if (!(await fileExists(experiencePath))) {
    return { path: experiencePath, value: null };
  }
  return { path: experiencePath, value: await readYaml(experiencePath) };
}

async function mirrorProjectFileToGeneratedProject(projectDir, sourceFile) {
  const generatedProjectDir = path.join(projectDir, "generated-project");
  if (!(await fileExists(generatedProjectDir))) {
    return null;
  }

  const relativePath = path.relative(projectDir, sourceFile);
  if (!relativePath || relativePath.startsWith("..")) {
    return null;
  }

  const targetPath = path.join(generatedProjectDir, relativePath);
  const content = await fs.readFile(sourceFile, "utf8");
  await writeText(targetPath, content);
  return targetPath;
}

async function registerScreenInExperience(projectDir, screenFile) {
  const { path: experiencePath, value: experienceSpec } = await loadExperienceSpec(projectDir);
  if (!experienceSpec) {
    return;
  }

  experienceSpec.uiScreenFiles = experienceSpec.uiScreenFiles ?? [];
  const relativeScreenPath = path.relative(path.join(projectDir, "specs"), screenFile).replaceAll(path.sep, "/");
  if (!experienceSpec.uiScreenFiles.includes(relativeScreenPath)) {
    experienceSpec.uiScreenFiles.push(relativeScreenPath);
    await writeText(experiencePath, YAML.stringify(experienceSpec));
  }

  await mirrorProjectFileToGeneratedProject(projectDir, experiencePath);
}

async function registerThemeInExperience(projectDir, themeFile) {
  const { path: experiencePath, value: experienceSpec } = await loadExperienceSpec(projectDir);
  if (!experienceSpec) {
    return;
  }

  experienceSpec.uiThemeFiles = experienceSpec.uiThemeFiles ?? [];
  const relativeThemePath = path.relative(path.join(projectDir, "specs"), themeFile).replaceAll(path.sep, "/");
  if (!experienceSpec.uiThemeFiles.includes(relativeThemePath)) {
    experienceSpec.uiThemeFiles.push(relativeThemePath);
    await writeText(experiencePath, YAML.stringify(experienceSpec));
  }

  await mirrorProjectFileToGeneratedProject(projectDir, experiencePath);
}

async function validateSpecs(projectDir) {
  const specsDir = path.join(projectDir, "specs");
  const themeEntries = await loadYamlDir(path.join(specsDir, "ui-theme"));
  const screenEntries = await loadYamlDir(path.join(specsDir, "ui-screen"));
  const componentMapEntries = await loadYamlDir(path.join(specsDir, "ui-component-map"));
  const enginePath = uiEngineDocumentPath(projectDir);

  for (const entry of themeEntries) {
    await validateAgainstSchema("ui-theme.schema.json", entry.value, path.relative(projectDir, entry.filePath));
  }
  for (const entry of componentMapEntries) {
    await validateAgainstSchema("ui-component-map.schema.json", entry.value, path.relative(projectDir, entry.filePath));
  }
  for (const entry of screenEntries) {
    await validateAgainstSchema("ui-screen.schema.json", entry.value, path.relative(projectDir, entry.filePath));
  }
  if (await fileExists(enginePath)) {
    const { document } = await readUiEngineDocument(projectDir);
    if (!document) {
      throw new Error(`Expected a valid RobloxUI engine document at ${enginePath}`);
    }
  }

  console.log(`Validated ${themeEntries.length} theme, ${componentMapEntries.length} component-map, and ${screenEntries.length} screen specs.`);
}

async function loadThemeById(projectDir, themeId) {
  const exactPath = path.join(projectDir, "specs", "ui-theme", `${themeId}.yaml`);
  const slugPath = path.join(projectDir, "specs", "ui-theme", `${slugifyFileName(themeId)}.yaml`);
  const themePath = (await fileExists(exactPath)) ? exactPath : slugPath;
  if (!(await fileExists(themePath))) {
    throw new Error(`Missing UI theme ${themeId} at ${exactPath}`);
  }
  return readYaml(themePath);
}

async function refreshUiEnginePreviews(projectDir) {
  const screensDir = path.join(projectDir, "specs", "ui-screen");
  if (!(await fileExists(screensDir))) {
    return [];
  }

  const entries = await loadYamlDir(screensDir);
  const refreshed = [];
  for (const entry of entries) {
    const screen = entry.value;
    if (!screen?.metadata?.uiEngineManaged) {
      continue;
    }
    const themeId = screen.themeRef || createRobloxUiTheme().id;
    const theme = await loadThemeById(projectDir, themeId);
    const preview = await writePreviewArtifacts(projectDir, screen, theme);
    refreshed.push({ screen, preview });
  }
  return refreshed;
}

function buildPromptScreen(prompt, screenName) {
  const normalizedName = screenName || prompt || "New UI Screen";
  const slug = slugifyFileName(normalizedName);
  const screenId = slug.replace(/-/g, "_");
  return {
    version: "1.1",
    id: screenId,
    name: toPascalCase(normalizedName),
    featureId: screenId,
    source: "prefab",
    themeRef: "default_dark",
    autoRender: true,
    safeArea: true,
    responsiveProfile: "gamepad_desktop_mobile",
    metadata: {
      notes: [prompt || `Starter screen scaffold for ${normalizedName}.`]
    },
    layout: {
      x: 20,
      y: 20,
      width: 440,
      height: 240,
      padding: 14,
      spacing: 8
    },
    components: [
      {
        id: "root_panel",
        kind: "Panel",
        title: normalizedName,
        layout: {
          flow: "vertical",
          spacing: 8,
          padding: 12
        },
        children: ["title_text", "body_text", "primary_action"]
      },
      {
        id: "title_text",
        kind: "SectionHeader",
        text: normalizedName,
        weight: "bold",
        size: 24
      },
      {
        id: "body_text",
        kind: "Text",
        text: prompt || `Describe ${normalizedName} here.`,
        wrap: true,
        height: 56
      },
      {
        id: "primary_action",
        kind: "Button",
        text: "Primary Action"
      }
    ]
  };
}

async function scaffoldPromptScreen(projectDir, prompt, screenName) {
  const screen = buildPromptScreen(prompt, screenName);
  const specsDir = path.join(projectDir, "specs", "ui-screen");
  const screenFile = path.join(specsDir, `${slugifyFileName(screen.id)}.yaml`);
  await ensureDir(specsDir);
  if (await fileExists(screenFile)) {
    throw new Error(`UI screen spec already exists: ${screenFile}`);
  }
  await writeText(screenFile, YAML.stringify(screen));
  await registerScreenInExperience(projectDir, screenFile);
  await mirrorProjectFileToGeneratedProject(projectDir, screenFile);
  console.log(`Created UI screen scaffold at ${screenFile}`);
}

async function disableCompetingAutoRenderScreens(projectDir, activeScreenId) {
  if (!activeScreenId) {
    return;
  }
  const screensDir = path.join(projectDir, "specs", "ui-screen");
  if (!(await fileExists(screensDir))) {
    return;
  }
  const entries = await fs.readdir(screensDir);
  for (const entry of entries) {
    if (!entry.endsWith(".yaml")) {
      continue;
    }
    const screenPath = path.join(screensDir, entry);
    const screen = await readYaml(screenPath);
    if (!screen || screen.id === activeScreenId || screen.autoRender === false) {
      continue;
    }
    screen.autoRender = false;
    await writeText(screenPath, YAML.stringify(screen));
    await mirrorProjectFileToGeneratedProject(projectDir, screenPath);
  }
}

async function writeScreenSpec(projectDir, screen) {
  const specsDir = path.join(projectDir, "specs", "ui-screen");
  const screenFile = path.join(specsDir, `${slugifyFileName(screen.id)}.yaml`);
  await ensureDir(specsDir);
  await validateAgainstSchema("ui-screen.schema.json", screen, `${screen.id} (RobloxUI prefab)`);
  await writeText(screenFile, YAML.stringify(screen));
  await mirrorProjectFileToGeneratedProject(projectDir, screenFile);
  await registerScreenInExperience(projectDir, screenFile);
  return screenFile;
}

async function addPrefabScreen(projectDir, prefabName, description, themeProfile) {
  const { theme, filePath: themePath } = await ensureRobloxUiTheme(projectDir, themeProfile);
  await mirrorProjectFileToGeneratedProject(projectDir, themePath);
  await registerThemeInExperience(projectDir, themePath);
  const screen = buildPrefabScreen(prefabName, {
    description,
    themeProfile,
    themeRef: theme.id
  });
  validatePrefabAllowlist(screen);
  const screenFile = await writeScreenSpec(projectDir, screen);
  if (prefabName !== "hud") {
    await disableCompetingAutoRenderScreens(projectDir, screen.id);
  }
  const preview = await writePreviewArtifacts(projectDir, screen, theme);
  const engineDoc = await upsertUiEngineDocument(projectDir, screen, theme.id, themeProfile);
  await mirrorProjectFileToGeneratedProject(projectDir, uiEngineDocumentPath(projectDir));
  return { screen, screenFile, theme, preview, engineDoc };
}

async function addCustomScreen(projectDir, description, themeProfile) {
  if (!description || !String(description).trim()) {
    throw new Error("Custom UI generation requires a description. Use /ui-add-custom \"describe the UI here\".");
  }
  const classification = classifyCustomUiIntent(description);
  const result = await addPrefabScreen(projectDir, classification.recipe, description, themeProfile);
  result.classification = classification;
  result.screen.metadata.customIntent = description;
  result.screen.metadata.classificationReason = classification.reason;
  await writeText(result.screenFile, YAML.stringify(result.screen));
  await mirrorProjectFileToGeneratedProject(projectDir, result.screenFile);
  return result;
}

async function renderScreenPreview(projectDir, targetScreenName) {
  const screensDir = path.join(projectDir, "specs", "ui-screen");
  const entries = await loadYamlDir(screensDir);
  if (entries.length === 0) {
    throw new Error(`No ui-screen specs found in ${screensDir}`);
  }

  const targetId = targetScreenName
    ? slugifyFileName(String(targetScreenName).replace(/^Screen\./i, ""))
    : null;
  const screen = targetScreenName
    ? entries.find((entry) => entry.value?.id === targetId || entry.value?.name === targetScreenName || `Screen.${entry.value?.name}` === targetScreenName)?.value
    : entries.find((entry) => entry.value?.autoRender === true)?.value ?? entries[0].value;

  if (!screen) {
    throw new Error(`Could not resolve a screen preview target for ${targetScreenName ?? "the current project"}.`);
  }

  const themeId = screen.themeRef || createRobloxUiTheme().id;
  const theme = await loadThemeById(projectDir, themeId);
  const preview = await writePreviewArtifacts(projectDir, screen, theme);
  return { screen, theme, preview };
}

async function main() {
  const {
    command,
    projectDir,
    prompt,
    screenName,
    inputPath,
    themeProfile
  } = parseArgs(process.argv.slice(2));
  const resolvedProjectDir = path.resolve(process.cwd(), projectDir);

  switch (command) {
    case "validate":
      await validateSpecs(resolvedProjectDir);
      await refreshUiEnginePreviews(resolvedProjectDir);
      break;
    case "build":
      await validateSpecs(resolvedProjectDir);
      await refreshUiEnginePreviews(resolvedProjectDir);
      await runCommand("node", [path.join(toolkitRoot, "scripts", "project-workspace.mjs"), "build", "--project-dir", resolvedProjectDir], toolkitRoot);
      break;
    case "prompt":
      throw new Error("Prompt-first UI generation is not part of the public launch surface. Use a prefab command such as /ui-add-shop, /ui-add-inventory, or /ui-add-hud.");
    case "add-shop":
      {
        const result = await addPrefabScreen(resolvedProjectDir, "shop", prompt || inputPath || "", themeProfile);
        console.log(`Created / updated shop screen at ${result.screenFile}`);
        console.log(`Preview SVG: ${result.preview.svgPath}`);
        console.log(`Preview HTML: ${result.preview.htmlPath}`);
      }
      break;
    case "add-inventory":
      {
        const result = await addPrefabScreen(resolvedProjectDir, "inventory", prompt || inputPath || "", themeProfile);
        console.log(`Created / updated inventory screen at ${result.screenFile}`);
        console.log(`Preview SVG: ${result.preview.svgPath}`);
        console.log(`Preview HTML: ${result.preview.htmlPath}`);
      }
      break;
    case "add-upgrade-menu":
      {
        const result = await addPrefabScreen(resolvedProjectDir, "upgrade-menu", prompt || inputPath || "", themeProfile);
        console.log(`Created / updated upgrade menu screen at ${result.screenFile}`);
        console.log(`Preview SVG: ${result.preview.svgPath}`);
        console.log(`Preview HTML: ${result.preview.htmlPath}`);
      }
      break;
    case "add-settings":
      {
        const result = await addPrefabScreen(resolvedProjectDir, "settings", prompt || inputPath || "", themeProfile);
        console.log(`Created / updated settings screen at ${result.screenFile}`);
        console.log(`Preview SVG: ${result.preview.svgPath}`);
        console.log(`Preview HTML: ${result.preview.htmlPath}`);
      }
      break;
    case "add-daily-rewards":
      {
        const result = await addPrefabScreen(resolvedProjectDir, "daily-rewards", prompt || inputPath || "", themeProfile);
        console.log(`Created / updated daily rewards screen at ${result.screenFile}`);
        console.log(`Preview SVG: ${result.preview.svgPath}`);
        console.log(`Preview HTML: ${result.preview.htmlPath}`);
      }
      break;
    case "add-quest-log":
      {
        const result = await addPrefabScreen(resolvedProjectDir, "quest-log", prompt || inputPath || "", themeProfile);
        console.log(`Created / updated quest log screen at ${result.screenFile}`);
        console.log(`Preview SVG: ${result.preview.svgPath}`);
        console.log(`Preview HTML: ${result.preview.htmlPath}`);
      }
      break;
    case "add-leaderboard":
      {
        const result = await addPrefabScreen(resolvedProjectDir, "leaderboard", prompt || inputPath || "", themeProfile);
        console.log(`Created / updated leaderboard screen at ${result.screenFile}`);
        console.log(`Preview SVG: ${result.preview.svgPath}`);
        console.log(`Preview HTML: ${result.preview.htmlPath}`);
      }
      break;
    case "add-hud":
      {
        const result = await addPrefabScreen(resolvedProjectDir, "hud", prompt || inputPath || "", themeProfile);
        console.log(`Created / updated HUD screen at ${result.screenFile}`);
        console.log(`Preview SVG: ${result.preview.svgPath}`);
        console.log(`Preview HTML: ${result.preview.htmlPath}`);
      }
      break;
    case "add-popup":
      {
        const result = await addPrefabScreen(resolvedProjectDir, "popup", prompt || inputPath || "", themeProfile);
        console.log(`Created / updated popup screen at ${result.screenFile}`);
        console.log(`Preview SVG: ${result.preview.svgPath}`);
        console.log(`Preview HTML: ${result.preview.htmlPath}`);
      }
      break;
    case "add-custom":
      {
        const result = await addCustomScreen(resolvedProjectDir, prompt || inputPath || "", themeProfile);
        console.log(`Created / updated custom UI at ${result.screenFile}`);
        console.log(`Mapped prompt to prefab recipe: ${result.classification.recipe}`);
        console.log(`Reason: ${result.classification.reason}`);
        console.log(`Preview SVG: ${result.preview.svgPath}`);
        console.log(`Preview HTML: ${result.preview.htmlPath}`);
      }
      break;
    case "preview":
      {
        const result = await renderScreenPreview(resolvedProjectDir, inputPath || screenName);
        console.log(`Generated preview for ${result.screen.name}`);
        console.log(`Preview SVG: ${result.preview.svgPath}`);
        console.log(`Preview HTML: ${result.preview.htmlPath}`);
      }
      break;
    default:
      usageAndExit();
  }
}

await main();
