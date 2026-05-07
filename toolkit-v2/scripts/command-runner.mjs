#!/usr/bin/env node

import path from "node:path";

import { runCommand } from "./process-utils.mjs";
import { repoRoot, toolkitRoot } from "./shared.mjs";
import { findProjectRoot, findRepoRoot, formatArgumentHint, loadWorkflowSpecs, resolveWorkflow } from "./workflow-registry.mjs";

function parseArgs(argv) {
  return {
    commandName: argv[0] ?? "",
    rest: argv.slice(1)
  };
}

async function printUsage() {
  const workflows = (await loadWorkflowSpecs())
    .filter((workflow) => workflow.surfaces.length > 0)
    .sort((left, right) => left.name.localeCompare(right.name));

  console.log("Usage: node toolkit-v2/scripts/command-runner.mjs /command [arguments]");
  console.log("");
  for (const workflow of workflows) {
    const hint = formatArgumentHint(workflow);
    const aliases = workflow.aliases.length > 0 ? ` aliases: ${workflow.aliases.join(", ")}` : "";
    console.log(`${workflow.name}${hint ? ` ${hint}` : ""}`);
    console.log(`  ${workflow.purpose}${aliases}`);
  }
}

async function resolveExecutionContext(workflow, cwd) {
  if (workflow.scope === "repo-root") {
    return findRepoRoot(cwd);
  }
  if (workflow.scope === "project-root") {
    const projectRoot = await findProjectRoot(cwd);
    if (!projectRoot) {
      throw new Error(`Run ${workflow.name} from a Bloxkit project root that contains specs/experience.yaml.`);
    }
    return projectRoot;
  }
  return cwd;
}

async function main() {
  const { commandName, rest } = parseArgs(process.argv.slice(2));
  if (!commandName || commandName === "--help" || commandName === "help") {
    await printUsage();
    process.exit(commandName ? 0 : 1);
  }

  const workflow = await resolveWorkflow(commandName);
  const invocationCwd = process.cwd();
  const executionCwd = await resolveExecutionContext(workflow, invocationCwd);

  switch (workflow.execution.kind) {
    case "repo-script":
      await runCommand("node", [path.join(toolkitRoot, "scripts", workflow.execution.target), ...rest], executionCwd);
      break;
    case "project-workspace":
      await runCommand(
        "node",
        [path.join(toolkitRoot, "scripts", "project-workspace.mjs"), workflow.execution.target, "--project-dir", executionCwd, ...rest],
        repoRoot
      );
      break;
    case "ui-cli":
      {
        const args = [path.join(toolkitRoot, "scripts", "ui-cli.mjs")];
        if (workflow.execution.target) {
          args.push(workflow.execution.target);
        }
        args.push(...rest, "--project-dir", executionCwd);
        await runCommand("node", args, repoRoot);
      }
      break;
    case "message":
      console.log(workflow.docs.summary ?? workflow.purpose);
      break;
    default:
      throw new Error(`Unsupported workflow execution kind: ${workflow.execution.kind}`);
  }
}

await main();
