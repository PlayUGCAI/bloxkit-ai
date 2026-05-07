#!/usr/bin/env node

import path from "node:path";

import { fileExists, repoRoot, toolkitRoot } from "./shared.mjs";
import { runCommand } from "./process-utils.mjs";

function parseArgs(argv) {
  const args = {
    projectDir: process.cwd(),
    dryRun: argv.includes("--dry-run")
  };

  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--project-dir") {
      args.projectDir = argv[index + 1];
      index += 1;
    }
  }

  return args;
}

async function maybeRun(command, args, cwd, dryRun) {
  if (dryRun) {
    console.log(`DRY_RUN ${command} ${args.join(" ")} (cwd=${cwd})`);
    return;
  }
  await runCommand(command, args, cwd);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const targetDir = path.resolve(process.cwd(), args.projectDir);
  const isRepoRoot = (await fileExists(path.join(targetDir, "toolkit-v2"))) && (await fileExists(path.join(targetDir, "package.json")));
  const isProjectRoot = await fileExists(path.join(targetDir, "specs", "experience.yaml"));
  const isGeneratedProjectRoot = (await fileExists(path.join(targetDir, "default.project.json"))) && (await fileExists(path.join(targetDir, "src")));

  console.log("BLOXKIT_FIX_MYSELF_START");
  console.log(`TARGET=${targetDir}`);
  console.log(`MODE=${isRepoRoot ? "repo" : isGeneratedProjectRoot ? "generated-project" : isProjectRoot ? "project" : "unknown"}`);

  await maybeRun("node", [path.join(toolkitRoot, "scripts", "tools.mjs"), "install"], repoRoot, args.dryRun);

  if (isRepoRoot) {
    await maybeRun("npm", ["install"], targetDir, args.dryRun);
    await maybeRun("npm", ["run", "v2:list-commands"], targetDir, args.dryRun);
    await maybeRun("npm", ["run", "v2:test:workflow-surface"], targetDir, args.dryRun);
  } else if (isGeneratedProjectRoot) {
    await maybeRun(
      "node",
      [path.join(toolkitRoot, "scripts", "project-cli.mjs"), "doctor", "--project-root", targetDir],
      repoRoot,
      args.dryRun
    );
    await maybeRun(
      "node",
      [path.join(toolkitRoot, "scripts", "project-cli.mjs"), "build", "--project-root", targetDir],
      repoRoot,
      args.dryRun
    );
  } else if (isProjectRoot) {
    await maybeRun(
      "node",
      [path.join(toolkitRoot, "scripts", "project-workspace.mjs"), "setup", "--project-dir", targetDir],
      repoRoot,
      args.dryRun
    );
    await maybeRun(
      "node",
      [path.join(toolkitRoot, "scripts", "project-workspace.mjs"), "doctor", "--project-dir", targetDir],
      repoRoot,
      args.dryRun
    );
  } else {
    throw new Error("Run /fix-myself from the bloxkit-ai repo root, a Bloxkit project root containing specs/experience.yaml, or a generated-project root.");
  }

  console.log("BLOXKIT_FIX_MYSELF_COMPLETE");
  console.log("If Studio still cannot connect, run /serve from the project root, open the built .rbxl in Roblox Studio, and connect the Rojo plugin to the printed port.");
}

await main();
