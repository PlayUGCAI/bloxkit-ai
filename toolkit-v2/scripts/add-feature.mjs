#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";

import YAML from "yaml";

import { fileExists, readText, readYaml, slugifyFileName, writeText } from "./shared.mjs";

function parseArgs(argv) {
  const args = {
    name: null,
    projectDir: process.cwd(),
    systems: null,
    summary: null
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!args.name && !token.startsWith("--")) {
      args.name = token;
      continue;
    }

    if (token === "--project-dir") {
      args.projectDir = argv[index + 1];
      index += 1;
      continue;
    }

    if (token === "--systems") {
      args.systems = argv[index + 1];
      index += 1;
      continue;
    }

    if (token === "--summary") {
      args.summary = argv[index + 1];
      index += 1;
    }
  }

  return args;
}

function usageAndExit() {
  console.error('Usage: node toolkit-v2/scripts/add-feature.mjs "Feature Name" [--project-dir <dir>] [--systems ui,inventory] [--summary "One line summary"]');
  process.exit(1);
}

function toPascalCase(value) {
  return slugifyFileName(value)
    .split("-")
    .filter(Boolean)
    .map((segment) => segment[0].toUpperCase() + segment.slice(1))
    .join("");
}

function parseSystems(rawSystems) {
  const systems = (rawSystems ?? "place_management")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  return [...new Set(systems)];
}

function buildFeatureSpec({ featureId, name, summary, systems, pascalName }) {
  const runtimeFlowId = featureId.replace(/-/g, "_");

  return {
    id: featureId,
    name,
    summary,
    systems,
    serverModules: [`${pascalName}Service`],
    clientModules: [],
    sharedModules: [`${pascalName}Config`],
    remotes: [],
    runtimeFlows: [runtimeFlowId],
    acceptanceCriteria: [
      `${name} is represented as a machine-readable feature spec.`,
      `${name} has at least one runtime flow and acceptance criteria ready for implementation.`
    ]
  };
}

const { name, projectDir, systems: rawSystems, summary } = parseArgs(process.argv.slice(2));
if (!name) {
  usageAndExit();
}

const resolvedProjectDir = path.resolve(process.cwd(), projectDir);
const experienceSpecPath = path.join(resolvedProjectDir, "specs", "experience.yaml");
if (!(await fileExists(experienceSpecPath))) {
  throw new Error(`Could not find specs/experience.yaml under ${resolvedProjectDir}`);
}

const featureSlug = slugifyFileName(name);
const featureId = featureSlug.replace(/_/g, "-");
const pascalName = toPascalCase(name);
const systems = parseSystems(rawSystems);
const featureFileName = `feature-${featureSlug}.yaml`;
const featureSpecPath = path.join(resolvedProjectDir, "specs", featureFileName);

if (await fileExists(featureSpecPath)) {
  throw new Error(`Feature spec already exists: ${featureSpecPath}`);
}

const experienceSpec = await readYaml(experienceSpecPath);
experienceSpec.featureFiles = experienceSpec.featureFiles ?? [];
if (!experienceSpec.featureFiles.includes(featureFileName)) {
  experienceSpec.featureFiles.push(featureFileName);
}

const featureSpec = buildFeatureSpec({
  featureId,
  name,
  summary: summary ?? `Implement ${name} using the canonical Bloxkit v2 system bundles.`,
  systems,
  pascalName
});

await writeText(featureSpecPath, YAML.stringify(featureSpec));

await writeText(experienceSpecPath, YAML.stringify(experienceSpec));

const readmePath = path.join(resolvedProjectDir, "README.md");
if (await fileExists(readmePath)) {
  const readme = await readText(readmePath);
  if (!readme.includes("Feature workflow")) {
    await writeText(
      readmePath,
      `${readme.trimEnd()}\n\n## Feature workflow\n\n- Scaffold a feature spec with \`/new-feature \"Feature Name\" --systems inventory\`\n- Add player-facing UI through a prefab command such as \`/ui-add-shop\` or \`/ui-add-inventory\`\n- Rebuild with \`/build\`\n- Validate with \`/test\`\n`
    );
  }
}

console.log(`Created ${featureFileName} in ${path.join(resolvedProjectDir, "specs")}`);
console.log(`Updated ${experienceSpecPath}`);
if (systems.includes("ui")) {
  console.log("UI was requested, but generic prompt UI is not generated for launch. Use a prefab command such as /ui-add-shop, /ui-add-inventory, or /ui-add-hud.");
}
console.log("Next step: implement the feature in overrides/ and run /build.");
