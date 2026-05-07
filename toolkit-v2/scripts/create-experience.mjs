#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

import { generateAgentSurfaces } from "./generate-agent-surfaces.mjs";
import { runCommand } from "./process-utils.mjs";
import { readJson, repoRoot, slugifyFileName, toolkitRoot, writeJson, writeText } from "./shared.mjs";

const execFileAsync = promisify(execFile);

function parseArgs(argv) {
  const args = {
    name: null,
    slug: null,
    outputRoot: null,
    template: "starter",
    skipGitInit: false,
    skipInitialCommit: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!args.name && !token.startsWith("--")) {
      args.name = token;
      continue;
    }

    if (token === "--slug") {
      args.slug = argv[index + 1];
      index += 1;
      continue;
    }

    if (token === "--output-root" || token === "--output") {
      args.outputRoot = argv[index + 1];
      index += 1;
      continue;
    }

    if (token === "--template") {
      args.template = argv[index + 1];
      index += 1;
      continue;
    }

    if (token === "--skip-git-init") {
      args.skipGitInit = true;
      continue;
    }

    if (token === "--skip-initial-commit") {
      args.skipInitialCommit = true;
    }
  }

  return args;
}

function usageAndExit() {
  console.error(
    "Usage: node toolkit-v2/scripts/create-experience.mjs \"My Game\" [--slug my-game] [--output-root ../] [--template starter] [--skip-git-init] [--skip-initial-commit]"
  );
  process.exit(1);
}

async function pathExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function removeDir(targetDir) {
  await fs.rm(targetDir, { recursive: true, force: true });
}

function defaultOutputRoot() {
  return path.dirname(repoRoot);
}

async function readToolkitMetadata() {
  const packageJson = await readJson(path.join(repoRoot, "package.json"));
  let commit = "unknown";
  try {
    const { stdout } = await execFileAsync("git", ["rev-parse", "HEAD"], { cwd: repoRoot });
    commit = stdout.trim() || "unknown";
  } catch {
    commit = "unknown";
  }

  return {
    version: packageJson.version ?? "0.0.0",
    commit
  };
}

async function copyToolkitSnapshot(targetRepoRoot) {
  const sourceToolkitDir = path.join(repoRoot, "toolkit-v2");
  const targetToolkitDir = path.join(targetRepoRoot, "toolkit-v2");
  await removeDir(targetToolkitDir);

  await fs.cp(sourceToolkitDir, targetToolkitDir, {
    recursive: true,
    filter(sourcePath) {
      const relativePath = path.relative(sourceToolkitDir, sourcePath);
      if (!relativePath) {
        return true;
      }

      const normalized = relativePath.replaceAll(path.sep, "/");
      if (normalized.startsWith("examples/")) {
        return false;
      }
      if (normalized.startsWith("projects/")) {
        return false;
      }
      if (normalized.startsWith("tests/")) {
        return false;
      }
      if (normalized.includes("node_modules")) {
        return false;
      }
      if (normalized.endsWith(".mcpb")) {
        return false;
      }
      return true;
    }
  });
}

function projectGitignore() {
  return `.DS_Store
node_modules/
generated-project/builds/
.bloxkit/cache/
`;
}

function experienceSpec(projectName, slug) {
  const defaultServePort = 35000 + (slug.split("").reduce((sum, character) => sum + character.charCodeAt(0), 0) % 1000);
  return `schemaVersion: "1.0"
projectName: "${projectName}"
slug: "${slug}"
defaultPlace: "hub"
places:
  - "place-hub.yaml"
systems:
  - place_management
  - ui
  - player_lifecycle
  - data_persistence
  - inventory
  - equipment
  - leaderboards
  - input
  - audio
  - proximity
  - zones
  - teleportation
  - profiling
featureFiles:
  - "feature-starter-world.yaml"
  - "feature-welcome-hud.yaml"
uiThemeFiles:
  - "ui-theme/default-dark.yaml"
uiComponentMapFiles:
  - "ui-component-map/default.yaml"
uiScreenFiles:
  - "ui-screen/welcome-hud.yaml"
testing:
  testSuites:
    - contract
    - studio_run_smoke
  requiredInstancePaths:
    - "Workspace.GeneratedWorld"
    - "Workspace.GeneratedWorld.Baseplate"
    - "Workspace.GeneratedWorld.Spawn"
mcp:
  mode: "required-discovery-and-runtime"
rojo:
  servePort: ${defaultServePort}
`;
}

function placeSpec(projectName) {
  return `id: "hub"
name: "${projectName} Hub"
role: "hub"
startPlace: true
travelLabel: "${projectName} Hub"
publishedTravelEnabled: false
localTravelEnabled: true
arrivalContextDefaults:
  source: "starter_hub"
tags:
  - "starter"
  - "hub"
serverSystems:
  - place_management
clientSystems:
  - ui
teleportTargets: []
`;
}

function starterWorldFeature() {
  return `id: "starter_world"
name: "Starter World"
summary: "Create a clean generated world with a baseplate, spawn, and sign so Play works immediately."
systems:
  - place_management
  - player_lifecycle
serverModules:
  - StarterWorldService
clientModules: []
sharedModules:
  - StarterConfig
remotes: []
runtimeFlows:
  - "spawn_into_world"
acceptanceCriteria:
  - "Pressing Play creates a GeneratedWorld folder in Workspace."
  - "Players spawn on a visible spawn pad."
  - "The world is safe to open in Studio with no startup errors."
`;
}

function welcomeHudFeature() {
  return `id: "welcome_hud"
name: "Welcome HUD"
summary: "Show a simple Roblox-native HUD so the player knows the project is running and what to do next."
systems:
  - ui
clientModules: []
serverModules: []
sharedModules: []
remotes: []
runtimeFlows:
  - "welcome_hud_visible"
acceptanceCriteria:
  - "A welcome HUD appears when the player joins."
  - "The HUD explains where specs and overrides live."
`;
}

function welcomeUiSpec() {
  return `id: "welcome_hud"
name: "WelcomeHUD"
version: "1.1"
featureId: "welcome_hud"
source: "prefab"
themeRef: "default_dark"
autoRender: true
safeArea: true
responsiveProfile: "gamepad_desktop_mobile"
layout:
  x: 20
  y: 20
  width: 430
  height: 150
  padding: 14
  spacing: 8
components:
  - id: "root_panel"
    kind: "Panel"
    title: "Welcome"
    layout:
      flow: "vertical"
      spacing: 8
      padding: 12
    children:
      - "title_text"
      - "body_text"
      - "footer_badge"
  - id: "title_text"
    kind: "SectionHeader"
    text: "Welcome to your new Bloxkit AI project"
    weight: "bold"
    size: 22
  - id: "body_text"
    kind: "Text"
    text: "Edit specs, regenerate, then use MCP and Rojo to verify the game in Play mode."
    size: 16
    height: 44
    wrap: true
  - id: "footer_badge"
    kind: "Badge"
    text: "Bloxkit AI starter experience"
`;
}

function defaultUiThemeSpec() {
  return `version: "1.1"
id: "default_dark"
name: "Default Dark"
source: "external_spec"
tokens:
  colors:
    background: [14, 18, 28]
    surface: [25, 30, 43]
    accent: [91, 167, 255]
    text: [242, 240, 231]
    muted: [160, 170, 190]
    danger: [226, 71, 87]
    success: [116, 196, 118]
  numbers:
    padding: 14
    cornerRadius: 12
    spaceSmall: 8
    spaceMedium: 16
    spaceLarge: 24
`;
}

function defaultUiComponentMapSpec() {
  return `version: "1.1"
id: "default_component_map"
name: "Default Component Map"
source: "external_spec"
mappings:
  - sourceComponent: "Panel.Window"
    uiKind: "Panel"
    runtimeModule: "UiRuntimeController"
  - sourceComponent: "Panel.Popup"
    uiKind: "Modal"
    runtimeModule: "UiRuntimeController"
  - sourceComponent: "Button.Primary"
    uiKind: "Button"
  - sourceComponent: "Text.Header"
    uiKind: "SectionHeader"
  - sourceComponent: "ItemSlot.Weapon"
    uiKind: "ItemSlot"
`;
}

function starterConfigModule(projectName) {
  return `--!nonstrict
return {
  Name = "StarterConfig",
  ProjectName = "${projectName}",
  SpawnPosition = Vector3.new(0, 4, 0)
}
`;
}

function starterWorldServiceModule() {
  return `--!nonstrict

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local StarterConfig = require(ReplicatedStorage.Shared.Modules.StarterConfig)

local StarterWorldService = {
  Name = "StarterWorldService",
  FeatureId = "starter_world"
}

local function ensurePart(parent, name, properties)
  local instance = parent:FindFirstChild(name)
  if not instance then
    instance = Instance.new(properties.ClassName or "Part")
    instance.Name = name
    instance.Parent = parent
  end

  for key, value in pairs(properties) do
    if key ~= "ClassName" then
      instance[key] = value
    end
  end

  return instance
end

function StarterWorldService.Initialize(_context)
  local root = Workspace:FindFirstChild("GeneratedWorld")
  if not root then
    root = Instance.new("Folder")
    root.Name = "GeneratedWorld"
    root.Parent = Workspace
  end

  ensurePart(root, "Baseplate", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.Slate,
    Color = Color3.fromRGB(62, 69, 82),
    Size = Vector3.new(160, 2, 160),
    Position = Vector3.new(0, 0, 0)
  })

  ensurePart(root, "Spawn", {
    ClassName = "SpawnLocation",
    Anchored = true,
    CanCollide = true,
    Neutral = true,
    Material = Enum.Material.Neon,
    Color = Color3.fromRGB(91, 167, 255),
    Size = Vector3.new(8, 1, 8),
    Position = StarterConfig.SpawnPosition
  })

  ensurePart(root, "WelcomeMarker", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.SmoothPlastic,
    Color = Color3.fromRGB(240, 198, 67),
    Size = Vector3.new(18, 10, 1),
    Position = Vector3.new(0, 7, -18)
  })
end

function StarterWorldService.Start(_context)
end

return StarterWorldService
`;
}

async function readEngineDevDependencies() {
  const packageJson = await readJson(path.join(repoRoot, "package.json"));
  return packageJson.devDependencies ?? {};
}

function standalonePackageJson({ slug, toolkitVersion, toolkitCommit, devDependencies }) {
  return {
    name: slug,
    private: true,
    version: "0.1.0",
    description: "Standalone Roblox game repo bootstrapped by Bloxkit AI",
    bloxkit: {
      toolkitVersion,
      toolkitCommit
    },
    scripts: {
      setup: "node toolkit-v2/scripts/project-workspace.mjs setup",
      build: "node toolkit-v2/scripts/project-workspace.mjs build",
      serve: "node toolkit-v2/scripts/project-workspace.mjs serve",
      doctor: "node toolkit-v2/scripts/project-workspace.mjs doctor",
      test: "node toolkit-v2/scripts/project-workspace.mjs test",
      runtime: "node toolkit-v2/scripts/project-workspace.mjs runtime",
      "persistence-proof": "node toolkit-v2/scripts/project-workspace.mjs persistence",
      "travel-proof": "node toolkit-v2/scripts/project-workspace.mjs travel",
      feature: "node toolkit-v2/scripts/project-workspace.mjs feature",
      place: "node toolkit-v2/scripts/project-workspace.mjs place",
      ui: "node toolkit-v2/scripts/project-workspace.mjs ui",
      "upgrade-project": "node toolkit-v2/scripts/upgrade-project.mjs",
      "install-rojo-plugin": "rojo plugin install",
      "generate-agent-surfaces": "node toolkit-v2/scripts/generate-agent-surfaces.mjs"
    },
    devDependencies
  };
}

function standaloneReadme(projectName, slug) {
  return `# ${projectName}

This repo is a standalone Roblox game created by Bloxkit AI.

## Start Here

1. Run \`npm install\`
2. Run \`npm run setup\`
3. Open \`generated-project/builds/${slug}.rbxl\` in Roblox Studio
4. Run \`npm run serve\`
5. Connect the Rojo plugin
6. Connect \`Roblox_Studio\` MCP in Codex or Claude
7. Press Play once

## Main Commands

- \`/setup\`
- \`/build\`
- \`/serve\`
- \`/doctor\`
- \`/test\`
- \`/runtime\`
- \`/persistence-proof\`
- \`/travel-proof\`
- \`/new-feature "Feature Name" --systems ui,inventory\`
- \`/new-place "Day 2 Factory" --role gameplay --teleport-targets hub\`
- \`/ui-add-shop\`
- \`/ui-preview [Screen.Shop]\`
- \`/upgrade-project\`

## Repo Layout

- \`specs/\` - machine-readable source of truth
- \`overrides/\` - handwritten code that survives regeneration
- \`generated-project/\` - emitted Rojo project and Studio place file
- \`reports/\` - doctor/runtime/persistence/travel artifacts
- \`toolkit-v2/\` - vendored Bloxkit toolkit snapshot for this repo
- \`.bloxkit/manifest.json\` - bootstrap metadata and upgrade baseline
`;
}

function bootstrapManifest({
  mode,
  projectRoot,
  toolkitDir,
  toolkitVersion,
  toolkitCommit,
  template
}) {
  return {
    schemaVersion: "1.0",
    mode,
    projectRoot,
    toolkitDir,
    template,
    toolkitVersion,
    toolkitCommit,
    upgradeBaseline: toolkitCommit,
    createdAt: new Date().toISOString()
  };
}

export async function writeStarterProject({ projectDir, projectName, slug }) {
  await fs.mkdir(path.join(projectDir, "specs", "ui-theme"), { recursive: true });
  await fs.mkdir(path.join(projectDir, "specs", "ui-component-map"), { recursive: true });
  await fs.mkdir(path.join(projectDir, "specs", "ui-screen"), { recursive: true });
  await fs.mkdir(path.join(projectDir, "overrides", "src", "server", "Systems"), { recursive: true });
  await fs.mkdir(path.join(projectDir, "overrides", "src", "shared", "Client"), { recursive: true });
  await fs.mkdir(path.join(projectDir, "overrides", "src", "shared", "Modules"), { recursive: true });
  await fs.mkdir(path.join(projectDir, "reports"), { recursive: true });

  await writeText(path.join(projectDir, "specs", "experience.yaml"), experienceSpec(projectName, slug));
  await writeText(path.join(projectDir, "specs", "place-hub.yaml"), placeSpec(projectName));
  await writeText(path.join(projectDir, "specs", "feature-starter-world.yaml"), starterWorldFeature());
  await writeText(path.join(projectDir, "specs", "feature-welcome-hud.yaml"), welcomeHudFeature());
  await writeText(path.join(projectDir, "specs", "ui-theme", "default-dark.yaml"), defaultUiThemeSpec());
  await writeText(path.join(projectDir, "specs", "ui-component-map", "default.yaml"), defaultUiComponentMapSpec());
  await writeText(path.join(projectDir, "specs", "ui-screen", "welcome-hud.yaml"), welcomeUiSpec());
  await writeText(path.join(projectDir, "overrides", "src", "shared", "Modules", "StarterConfig.lua"), starterConfigModule(projectName));
  await writeText(path.join(projectDir, "overrides", "src", "server", "Systems", "StarterWorldService.lua"), starterWorldServiceModule());
}

export async function buildGeneratedProjectForWorkspace(workspaceProjectDir) {
  const generatedProjectDir = path.join(workspaceProjectDir, "generated-project");
  const buildProjectScript = path.join(repoRoot, "toolkit-v2", "scripts", "build-project.mjs");

  await runCommand("node", [buildProjectScript, path.join(workspaceProjectDir, "specs", "experience.yaml"), "--output", generatedProjectDir], repoRoot);

  const slug = slugifyFileName(path.basename(workspaceProjectDir));
  try {
    await runCommand("rojo", ["build", "default.project.json", "--output", `builds/${slug}.rbxl`], generatedProjectDir);
    return true;
  } catch {
    return false;
  }
}

async function initializeGitRepo(projectDir) {
  try {
    await runCommand("git", ["init", "-b", "main"], projectDir);
  } catch {
    await runCommand("git", ["init"], projectDir);
  }
}

async function hasGitIdentity(projectDir) {
  try {
    const [{ stdout: emailOut }, { stdout: nameOut }] = await Promise.all([
      execFileAsync("git", ["config", "user.email"], { cwd: projectDir }),
      execFileAsync("git", ["config", "user.name"], { cwd: projectDir })
    ]);
    return Boolean(emailOut.trim()) && Boolean(nameOut.trim());
  } catch {
    return false;
  }
}

async function createInitialGitCommit(projectDir, { projectName, toolkitMeta }) {
  if (!(await hasGitIdentity(projectDir))) {
    console.warn(
      "Skipping initial commit: git user.email/user.name are not configured. " +
        "Set them and run `git add -A && git commit` manually, or pass --skip-initial-commit to silence this warning."
    );
    return { committed: false, sha: null };
  }

  try {
    await execFileAsync("git", ["add", "-A"], { cwd: projectDir });
    const message =
      `chore: bootstrap ${projectName} from bloxkit-ai\n\n` +
      `Generated by bloxkit-ai toolkit ${toolkitMeta.version} (${toolkitMeta.commit}).`;
    await execFileAsync("git", ["commit", "--no-verify", "-m", message], { cwd: projectDir });
    const { stdout } = await execFileAsync("git", ["rev-parse", "HEAD"], { cwd: projectDir });
    return { committed: true, sha: stdout.trim() };
  } catch (error) {
    console.warn(`Skipping initial commit: ${error.message}`);
    return { committed: false, sha: null };
  }
}

export async function createStandaloneGameRepo({
  projectName,
  slug,
  outputRoot,
  template = "starter",
  skipGitInit = false,
  skipInitialCommit = false
}) {
  const projectDir = path.join(outputRoot, slug);
  if (await pathExists(projectDir)) {
    throw new Error(`Target project directory already exists: ${projectDir}`);
  }

  const toolkitMeta = await readToolkitMetadata();
  const devDependencies = await readEngineDevDependencies();

  await fs.mkdir(projectDir, { recursive: true });
  await copyToolkitSnapshot(projectDir);
  await writeStarterProject({ projectDir, projectName, slug });
  await writeText(path.join(projectDir, ".gitignore"), projectGitignore());
  await writeJson(path.join(projectDir, "package.json"), standalonePackageJson({
    slug,
    toolkitVersion: toolkitMeta.version,
    toolkitCommit: toolkitMeta.commit,
    devDependencies
  }));
  await writeText(path.join(projectDir, "README.md"), standaloneReadme(projectName, slug));
  await writeJson(
    path.join(projectDir, ".bloxkit", "manifest.json"),
    bootstrapManifest({
      mode: "standalone",
      projectRoot: ".",
      toolkitDir: "toolkit-v2",
      toolkitVersion: toolkitMeta.version,
      toolkitCommit: toolkitMeta.commit,
      template
    })
  );

  await generateAgentSurfaces(projectDir);
  const rojoBuilt = await buildGeneratedProjectForWorkspace(projectDir);

  let initialCommit = { committed: false, sha: null };
  if (!skipGitInit) {
    await initializeGitRepo(projectDir);
    if (!skipInitialCommit) {
      initialCommit = await createInitialGitCommit(projectDir, { projectName, toolkitMeta });
    }
  }

  return {
    projectDir,
    generatedProjectDir: path.join(projectDir, "generated-project"),
    rojoBuilt,
    toolkitMeta,
    initialCommit
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.name) {
    usageAndExit();
  }

  const projectName = args.name.trim();
  const slug = (args.slug ?? slugifyFileName(projectName)).toLowerCase();
  const outputRoot = path.resolve(process.cwd(), args.outputRoot ?? defaultOutputRoot());
  const { projectDir, generatedProjectDir, rojoBuilt, initialCommit } = await createStandaloneGameRepo({
    projectName,
    slug,
    outputRoot,
    template: args.template,
    skipGitInit: args.skipGitInit,
    skipInitialCommit: args.skipInitialCommit
  });

  console.log(`Created standalone game repo for ${projectName} at ${projectDir}`);
  if (initialCommit?.committed) {
    console.log(`Initial git commit recorded: ${initialCommit.sha}`);
  }
  console.log("");
  console.log("Next steps:");
  console.log(`1. cd ${projectDir}`);
  console.log("2. Run npm install");
  console.log("3. Run npm run setup");
  if (rojoBuilt) {
    console.log(`4. Open ${path.join(generatedProjectDir, "builds", `${slug}.rbxl`)} in Roblox Studio`);
  } else {
    console.log("4. Run npm run build, then open the generated .rbxl in Roblox Studio");
  }
  console.log("5. Run npm run serve and connect the Rojo plugin");
  console.log("6. Connect Roblox_Studio MCP in Codex or Claude");
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  await main();
}
