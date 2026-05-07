#!/usr/bin/env node

import path from "node:path";

import { canRun, runCommand, rokitBinDir } from "./process-utils.mjs";
import { repoRoot } from "./shared.mjs";

const REQUIRED = [
  ["node", ["--version"]],
  ["npm", ["--version"]],
  ["rokit", ["--version"]],
  ["rojo", ["--version"]],
  ["stylua", ["--version"]],
  ["wally", ["--version"]],
  ["selene", ["--version"]],
  ["lune", ["--version"]]
];

function parseArgs(argv) {
  return {
    command: argv[0] ?? "verify",
    dryRun: argv.includes("--dry-run")
  };
}

function installHint() {
  if (process.platform === "win32") {
    return "Install Rokit from https://github.com/rojo-rbx/rokit, restart the terminal, then rerun npm run tools:install.";
  }
  return "Install Rokit with: curl -sSf https://raw.githubusercontent.com/rojo-rbx/rokit/main/scripts/install.sh | bash";
}

async function verifyTools() {
  const failures = [];
  console.log(`Using Rokit bin path: ${path.normalize(rokitBinDir())}`);
  for (const [command, args] of REQUIRED) {
    const ok = await canRun(command, args, repoRoot);
    console.log(`${ok ? "OK" : "MISSING"} ${command}`);
    if (!ok) {
      failures.push(command);
    }
  }
  if (failures.length > 0) {
    throw new Error(`Missing required tools: ${failures.join(", ")}. ${installHint()}`);
  }
}

async function installTools({ dryRun }) {
  if (!(await canRun("rokit", ["--version"], repoRoot))) {
    throw new Error(`Rokit is not available. ${installHint()}`);
  }
  if (dryRun) {
    console.log("DRY_RUN rokit install");
  } else {
    await runCommand("rokit", ["install"], repoRoot);
  }
  await verifyTools();
}

const { command, dryRun } = parseArgs(process.argv.slice(2));

switch (command) {
  case "install":
    await installTools({ dryRun });
    break;
  case "verify":
    await verifyTools();
    break;
  default:
    console.log("Usage: node toolkit-v2/scripts/tools.mjs <install|verify> [--dry-run]");
    process.exit(command === "help" || command === "--help" ? 0 : 1);
}
