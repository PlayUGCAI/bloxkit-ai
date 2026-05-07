#!/usr/bin/env node

import path from "node:path";

import {
  commandRoot,
  fileExists,
  readJson,
  readYaml,
  repoRoot,
  toolkitRoot,
  validateAgainstSchema,
  walkFiles
} from "./shared.mjs";

export const SURFACE_NAMES = ["codex", "claude-code", "claude-desktop", "docs"];

export function normalizeCommandName(rawName) {
  if (!rawName) {
    return "";
  }
  return rawName.startsWith("/") ? rawName : `/${rawName}`;
}

export function commandFileStem(commandName) {
  return normalizeCommandName(commandName).slice(1).replace(/:/g, "-");
}

export async function loadWorkflowSpecs() {
  const commandFiles = (await walkFiles(commandRoot)).filter((filePath) => filePath.endsWith(".yaml")).sort();
  const workflows = [];

  for (const filePath of commandFiles) {
    const workflow = await readYaml(filePath);
    await validateAgainstSchema("command-workflow.schema.json", workflow, path.relative(toolkitRoot, filePath));
    workflows.push({
      ...workflow,
      aliases: workflow.aliases ?? [],
      arguments: workflow.arguments ?? [],
      examples: workflow.examples ?? [],
      prerequisites: workflow.prerequisites ?? [],
      manualSteps: workflow.manualSteps ?? [],
      surfaces: workflow.surfaces ?? [],
      docs: workflow.docs ?? {},
      filePath
    });
  }

  const seenNames = new Map();
  for (const workflow of workflows) {
    const names = [workflow.name, ...workflow.aliases];
    for (const name of names) {
      if (seenNames.has(name)) {
        throw new Error(`Workflow alias conflict: ${name} is defined in both ${seenNames.get(name)} and ${workflow.filePath}`);
      }
      seenNames.set(name, workflow.filePath);
    }
  }

  return workflows;
}

export async function resolveWorkflow(rawName) {
  const normalized = normalizeCommandName(rawName);
  const workflows = await loadWorkflowSpecs();
  const workflow = workflows.find((entry) => entry.name === normalized || entry.aliases.includes(normalized));
  if (!workflow) {
    throw new Error(`Unknown workflow command: ${normalized}`);
  }
  return workflow;
}

export function formatArgumentHint(workflow) {
  return workflow.arguments
    .map((argument) => (argument.required ? argument.name : `[${argument.name}]`))
    .join(" ");
}

export function supportsSurface(workflow, surface) {
  return workflow.surfaces.includes(surface);
}

export async function findRepoRoot(startDir = process.cwd()) {
  let currentDir = path.resolve(startDir);

  while (true) {
    if (await fileExists(path.join(currentDir, ".bloxkit", "manifest.json"))) {
      return currentDir;
    }

    if ((await fileExists(path.join(currentDir, "toolkit-v2"))) && (await fileExists(path.join(currentDir, "package.json")))) {
      return currentDir;
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      return repoRoot;
    }
    currentDir = parentDir;
  }
}

export async function findProjectRoot(startDir = process.cwd()) {
  let currentDir = path.resolve(startDir);

  while (true) {
    const manifestPath = path.join(currentDir, ".bloxkit", "manifest.json");
    if (await fileExists(manifestPath)) {
      const manifest = await readJson(manifestPath);
      const manifestProjectRoot = path.resolve(currentDir, manifest.projectRoot ?? ".");
      if (await fileExists(path.join(manifestProjectRoot, "specs", "experience.yaml"))) {
        return manifestProjectRoot;
      }
    }

    if (await fileExists(path.join(currentDir, "specs", "experience.yaml"))) {
      return currentDir;
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      return null;
    }
    currentDir = parentDir;
  }
}
