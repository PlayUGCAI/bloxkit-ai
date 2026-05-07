#!/usr/bin/env node

import path from "node:path";

import { runCommand } from "./process-utils.mjs";
import { fileExists, toolkitRoot } from "./shared.mjs";

function parseArgs(argv) {
  const args = {
    command: argv[0] ?? "help",
    projectDir: process.cwd(),
    passthrough: []
  };

  for (let index = 1; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--project-dir") {
      args.projectDir = argv[index + 1];
      index += 1;
      continue;
    }
    args.passthrough.push(token);
  }

  return args;
}

async function ensureGeneratedProject(projectDir) {
  const generatedProjectDir = path.join(projectDir, "generated-project");
  const experienceSpecPath = path.join(projectDir, "specs", "experience.yaml");
  await runCommand(
    "node",
    [path.join(toolkitRoot, "scripts", "build-project.mjs"), experienceSpecPath, "--output", generatedProjectDir],
    toolkitRoot
  );
  return generatedProjectDir;
}

async function ensureBuiltProject(projectDir) {
  const generatedProjectDir = await ensureGeneratedProject(projectDir);
  await runCommand(
    "node",
    [path.join(toolkitRoot, "scripts", "project-cli.mjs"), "build", "--project-root", generatedProjectDir],
    toolkitRoot
  );
  return generatedProjectDir;
}

async function main() {
  const { command, projectDir, passthrough } = parseArgs(process.argv.slice(2));
  const resolvedProjectDir = path.resolve(process.cwd(), projectDir);
  const generatedProjectDir = path.join(resolvedProjectDir, "generated-project");

  switch (command) {
    case "setup":
      await ensureBuiltProject(resolvedProjectDir);
      await runCommand(
        "node",
        [path.join(toolkitRoot, "scripts", "project-cli.mjs"), "doctor", "--project-root", generatedProjectDir, ...passthrough],
        toolkitRoot
      );
      console.log(`Project ready at ${resolvedProjectDir}`);
      break;
    case "build":
      await ensureBuiltProject(resolvedProjectDir);
      break;
    case "serve":
      if (!(await fileExists(path.join(generatedProjectDir, "default.project.json")))) {
        await ensureGeneratedProject(resolvedProjectDir);
      }
      await runCommand(
        "node",
        [path.join(toolkitRoot, "scripts", "project-cli.mjs"), "serve", "--project-root", generatedProjectDir, ...passthrough],
        toolkitRoot
      );
      break;
    case "doctor":
      if (!(await fileExists(path.join(generatedProjectDir, "default.project.json")))) {
        await ensureGeneratedProject(resolvedProjectDir);
      }
      await runCommand(
        "node",
        [path.join(toolkitRoot, "scripts", "project-cli.mjs"), "doctor", "--project-root", generatedProjectDir, ...passthrough],
        toolkitRoot
      );
      break;
    case "test":
      await ensureBuiltProject(resolvedProjectDir);
      await runCommand(
        "node",
        [path.join(toolkitRoot, "scripts", "project-cli.mjs"), "test", "--project-root", generatedProjectDir, ...passthrough],
        toolkitRoot
      );
      break;
    case "runtime":
      await ensureBuiltProject(resolvedProjectDir);
      await runCommand(
        "node",
        [path.join(toolkitRoot, "scripts", "project-cli.mjs"), "runtime", "--project-root", generatedProjectDir, ...passthrough],
        toolkitRoot
      );
      break;
    case "persistence":
      await ensureBuiltProject(resolvedProjectDir);
      await runCommand(
        "node",
        [path.join(toolkitRoot, "scripts", "project-cli.mjs"), "persistence", "--project-root", generatedProjectDir, ...passthrough],
        toolkitRoot
      );
      break;
    case "travel":
      await ensureBuiltProject(resolvedProjectDir);
      await runCommand(
        "node",
        [path.join(toolkitRoot, "scripts", "project-cli.mjs"), "travel", "--project-root", generatedProjectDir, ...passthrough],
        toolkitRoot
      );
      break;
    case "feature":
      await runCommand(
        "node",
        [path.join(toolkitRoot, "scripts", "add-feature.mjs"), ...passthrough, "--project-dir", resolvedProjectDir],
        toolkitRoot
      );
      break;
    case "place":
      await runCommand(
        "node",
        [path.join(toolkitRoot, "scripts", "add-place.mjs"), ...passthrough, "--project-dir", resolvedProjectDir],
        toolkitRoot
      );
      break;
    case "ui":
      await runCommand(
        "node",
        [path.join(toolkitRoot, "scripts", "ui-cli.mjs"), ...passthrough, "--project-dir", resolvedProjectDir],
        toolkitRoot
      );
      break;
    default:
      console.log("Usage: node toolkit-v2/scripts/project-workspace.mjs <setup|build|serve|doctor|test|runtime|persistence|travel|feature|place|ui> [--project-dir <dir>]");
  }
}

await main();
