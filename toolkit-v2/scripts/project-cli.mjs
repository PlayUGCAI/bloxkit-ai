#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";

import { runCommand } from "./process-utils.mjs";
import { fileExists, readJson, toolkitRoot } from "./shared.mjs";

function parseArgs(argv) {
  const args = {
    command: argv[0] ?? "help",
    projectRoot: process.cwd(),
    dryRun: false
  };

  for (let index = 1; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--project-root") {
      args.projectRoot = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--dry-run") {
      args.dryRun = true;
    }
  }

  return args;
}

async function getSlug(projectRoot) {
  const summaryPath = path.join(projectRoot, "generated", "project-summary.json");
  if (await fileExists(summaryPath)) {
    const summary = await readJson(summaryPath);
    return summary.slug;
  }
  return path.basename(projectRoot);
}

async function getProjectSummary(projectRoot) {
  const summaryPath = path.join(projectRoot, "generated", "project-summary.json");
  if (await fileExists(summaryPath)) {
    return readJson(summaryPath);
  }
  return null;
}

async function getDoctorReportPath(projectRoot) {
  const parentReportsDir = path.resolve(projectRoot, "..", "reports");
  if (await fileExists(parentReportsDir)) {
    return path.join(parentReportsDir, "generated-project-audit.md");
  }
  return path.join(projectRoot, "reports", "generated-project-audit.md");
}

async function getRuntimeReportPath(projectRoot) {
  const parentReportsDir = path.resolve(projectRoot, "..", "reports");
  if (await fileExists(parentReportsDir)) {
    return path.join(parentReportsDir, "runtime-checklist.md");
  }
  return path.join(projectRoot, "reports", "runtime-checklist.md");
}

async function getPersistenceReportPath(projectRoot) {
  const parentReportsDir = path.resolve(projectRoot, "..", "reports");
  if (await fileExists(parentReportsDir)) {
    return path.join(parentReportsDir, "persistence-proof.md");
  }
  return path.join(projectRoot, "reports", "persistence-proof.md");
}

async function getTravelReportPath(projectRoot) {
  const parentReportsDir = path.resolve(projectRoot, "..", "reports");
  if (await fileExists(parentReportsDir)) {
    return path.join(parentReportsDir, "travel-proof.md");
  }
  return path.join(projectRoot, "reports", "travel-proof.md");
}

async function ensureBuildsDir(projectRoot) {
  const buildsDir = path.join(projectRoot, "builds");
  if (!(await fileExists(buildsDir))) {
    await fs.mkdir(buildsDir, { recursive: true });
  }
}

function logDryRun(command, args, cwd) {
  console.log(`DRY_RUN ${command} ${args.join(" ")} (cwd=${cwd})`);
}

async function main() {
  const { command, projectRoot, dryRun } = parseArgs(process.argv.slice(2));
  const resolvedProjectRoot = path.resolve(process.cwd(), projectRoot);
  const slug = await getSlug(resolvedProjectRoot);
  const projectSummary = await getProjectSummary(resolvedProjectRoot);
  const configuredPort = Number(process.env.BLOXKIT_ROJO_PORT || projectSummary?.rojo?.servePort || 0);
  const configuredAddress = process.env.BLOXKIT_ROJO_ADDRESS || projectSummary?.rojo?.serveAddress || "localhost";

  const maybeRun = async (binary, args, cwd) => {
    if (dryRun) {
      logDryRun(binary, args, cwd);
      return;
    }
    await runCommand(binary, args, cwd);
  };

  switch (command) {
    case "build":
      await ensureBuildsDir(resolvedProjectRoot);
      await maybeRun("rojo", ["build", "default.project.json", "--output", `builds/${slug}.rbxl`], resolvedProjectRoot);
      break;
    case "serve":
      {
        const args = ["serve", "default.project.json"];
        if (configuredPort > 0) {
          args.push("--port", String(configuredPort));
        }
        if (configuredAddress && configuredAddress !== "localhost") {
          args.push("--address", configuredAddress);
        }
        console.log(`Serving ${slug} from ${resolvedProjectRoot} on ${configuredAddress}:${configuredPort || "default"}`);
        await maybeRun("rojo", args, resolvedProjectRoot);
      }
      break;
    case "doctor":
      await maybeRun("node", [path.join(toolkitRoot, "scripts", "doctor.mjs"), resolvedProjectRoot, "--report", await getDoctorReportPath(resolvedProjectRoot)], toolkitRoot);
      break;
    case "test":
      await maybeRun("node", [path.join(toolkitRoot, "scripts", "doctor.mjs"), resolvedProjectRoot, "--report", await getDoctorReportPath(resolvedProjectRoot)], toolkitRoot);
      await ensureBuildsDir(resolvedProjectRoot);
      await maybeRun("rojo", ["build", "default.project.json", "--output", `builds/${slug}.rbxl`], resolvedProjectRoot);
      console.log("Static project validation passed. Continue runtime verification in Studio with MCP.");
      break;
    case "runtime":
      await maybeRun("node", [path.join(toolkitRoot, "scripts", "doctor.mjs"), resolvedProjectRoot, "--report", await getDoctorReportPath(resolvedProjectRoot)], toolkitRoot);
      await ensureBuildsDir(resolvedProjectRoot);
      await maybeRun("rojo", ["build", "default.project.json", "--output", `builds/${slug}.rbxl`], resolvedProjectRoot);
      await maybeRun(
        "node",
        [path.join(toolkitRoot, "scripts", "runtime-report.mjs"), resolvedProjectRoot, "--report", await getRuntimeReportPath(resolvedProjectRoot)],
        toolkitRoot
      );
      console.log(`Runtime validation prep is ready. Open ${path.join(resolvedProjectRoot, "builds", `${slug}.rbxl`)} in Studio, then follow the generated runtime checklist and runtime suite.`);
      break;
    case "persistence":
      await maybeRun("node", [path.join(toolkitRoot, "scripts", "doctor.mjs"), resolvedProjectRoot, "--report", await getDoctorReportPath(resolvedProjectRoot)], toolkitRoot);
      await ensureBuildsDir(resolvedProjectRoot);
      await maybeRun("rojo", ["build", "default.project.json", "--output", `builds/${slug}.rbxl`], resolvedProjectRoot);
      await maybeRun(
        "node",
        [path.join(toolkitRoot, "scripts", "persistence-proof.mjs"), resolvedProjectRoot, "--report", await getPersistenceReportPath(resolvedProjectRoot)],
        toolkitRoot
      );
      console.log(`Persistence proof prep is ready. Open ${path.join(resolvedProjectRoot, "builds", `${slug}.rbxl`)} in Studio, then follow the generated persistence proof runbook.`);
      break;
    case "travel":
      await maybeRun("node", [path.join(toolkitRoot, "scripts", "doctor.mjs"), resolvedProjectRoot, "--report", await getDoctorReportPath(resolvedProjectRoot)], toolkitRoot);
      await ensureBuildsDir(resolvedProjectRoot);
      await maybeRun("rojo", ["build", "default.project.json", "--output", `builds/${slug}.rbxl`], resolvedProjectRoot);
      await maybeRun(
        "node",
        [path.join(toolkitRoot, "scripts", "travel-proof.mjs"), resolvedProjectRoot, "--report", await getTravelReportPath(resolvedProjectRoot)],
        toolkitRoot
      );
      console.log(`Travel proof prep is ready. Open ${path.join(resolvedProjectRoot, "builds", `${slug}.rbxl`)} in Studio, then follow the generated travel proof runbook.`);
      break;
    case "setup":
      await maybeRun("node", [path.join(toolkitRoot, "scripts", "doctor.mjs"), resolvedProjectRoot, "--report", await getDoctorReportPath(resolvedProjectRoot)], toolkitRoot);
      await ensureBuildsDir(resolvedProjectRoot);
      await maybeRun("rojo", ["build", "default.project.json", "--output", `builds/${slug}.rbxl`], resolvedProjectRoot);
      console.log(`Open ${path.join(resolvedProjectRoot, "builds", `${slug}.rbxl`)} in Roblox Studio, then connect Rojo to ${configuredAddress}:${configuredPort || "default"}.`);
      console.log(`Rojo source folder: ${resolvedProjectRoot}`);
      console.log("After Rojo is connected, connect Roblox_Studio MCP in Codex or Claude.");
      break;
    default:
      console.log("Usage: node toolkit-v2/scripts/project-cli.mjs <setup|build|serve|doctor|test|runtime|persistence|travel> [--project-root <dir>]");
  }
}

await main();
