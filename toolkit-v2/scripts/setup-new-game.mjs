#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";

import { createStandaloneGameRepo } from "./create-experience.mjs";
import { canRun, runCommand } from "./process-utils.mjs";
import { repoRoot, slugifyFileName } from "./shared.mjs";

function parseArgs(argv) {
  const args = {
    name: null,
    slug: null,
    outputRoot: null,
    template: "starter",
    skipRootInstall: false,
    skipRojoPlugin: false,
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

    if (token === "--skip-root-install") {
      args.skipRootInstall = true;
      continue;
    }

    if (token === "--skip-rojo-plugin") {
      args.skipRojoPlugin = true;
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
    "Usage: node toolkit-v2/scripts/setup-new-game.mjs \"My Game\" [--slug my-game] [--output-root ../] [--template starter] [--skip-root-install] [--skip-rojo-plugin] [--skip-git-init] [--skip-initial-commit]"
  );
  process.exit(1);
}

async function verifyToolchain() {
  const checks = [
    ["node", ["--version"]],
    ["npm", ["--version"]],
    ["rojo", ["--version"]],
    ["git", ["--version"]]
  ];

  for (const [command, commandArgs] of checks) {
    if (!(await canRun(command, commandArgs, repoRoot))) {
      throw new Error(`Required executable not found or not runnable: ${command}`);
    }
  }
}

function normalizePath(targetPath) {
  return path.resolve(targetPath).replaceAll(path.sep, "/");
}

async function writeManifestReadme(projectDir) {
  const noticePath = path.join(projectDir, ".bloxkit", "NEXT-STEPS.txt");
  await fs.mkdir(path.dirname(noticePath), { recursive: true });
  await fs.writeFile(
    noticePath,
    [
      "1. Run npm install in the new repo.",
      "2. Run npm run setup.",
      "3. Open the generated .rbxl in Roblox Studio.",
      "4. Run npm run serve and connect Rojo.",
      "5. Connect Roblox_Studio MCP."
    ].join("\n"),
    "utf8"
  );
}

const args = parseArgs(process.argv.slice(2));
if (!args.name) {
  usageAndExit();
}

if (path.resolve(process.cwd()) !== repoRoot) {
  console.error(`Run this command from the repo root: ${repoRoot}`);
  process.exit(1);
}

await verifyToolchain();

const projectName = args.name.trim();
const slug = (args.slug ?? slugifyFileName(projectName)).toLowerCase();

if (!args.skipRootInstall) {
  await runCommand("npm", ["install"], repoRoot);
}

if (!args.skipRojoPlugin) {
  await runCommand("npm", ["run", "v2:install-rojo-plugin"], repoRoot);
}

const { projectDir, generatedProjectDir, rojoBuilt, initialCommit } = await createStandaloneGameRepo({
  projectName,
  slug,
  outputRoot: path.resolve(repoRoot, args.outputRoot ?? ".."),
  template: args.template,
  skipGitInit: args.skipGitInit,
  skipInitialCommit: args.skipInitialCommit
});

await runCommand("npm", ["install"], projectDir);
await runCommand("npm", ["run", "setup"], projectDir);
await writeManifestReadme(projectDir);

const studioFilePath = path.join(generatedProjectDir, "builds", `${slug}.rbxl`);

console.log("");
console.log("SETUP_NEW_GAME_COMPLETE");
console.log(`PROJECT_PATH=${normalizePath(projectDir)}`);
console.log(`GENERATED_PROJECT_PATH=${normalizePath(generatedProjectDir)}`);
console.log(`STUDIO_FILE=${normalizePath(studioFilePath)}`);
console.log(`INITIAL_COMMIT=${initialCommit?.committed ? initialCommit.sha : "none"}`);
console.log(`NEXT_PROJECT_ROOT=${normalizePath(projectDir)}`);
console.log("NEXT_SLASH_COMMAND=/serve");
console.log("MANUAL_STEPS_START");
console.log(`1. Open ${normalizePath(studioFilePath)} in Roblox Studio${rojoBuilt ? "" : " after running npm run build if needed"}.`);
console.log("2. Press Play once to verify the starter world and HUD.");
console.log(`3. From ${normalizePath(projectDir)}, run /serve in Codex, Claude Code, or Claude Desktop and connect the Rojo plugin.`);
console.log("4. In Codex or Claude, connect the Roblox_Studio MCP server.");
console.log("5. Ask the agent to inspect the open place and confirm Play starts cleanly.");
console.log("MANUAL_STEPS_END");
