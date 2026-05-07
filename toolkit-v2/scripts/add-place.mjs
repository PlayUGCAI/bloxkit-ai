#!/usr/bin/env node

import path from "node:path";

import YAML from "yaml";

import { fileExists, readText, readYaml, slugifyFileName, writeText } from "./shared.mjs";

function parseArgs(argv) {
  const args = {
    name: null,
    id: null,
    projectDir: process.cwd(),
    role: "gameplay",
    travelLabel: null,
    publishedPlaceId: null,
    publishedTravelEnabled: false,
    localTravelEnabled: true,
    teleportTargets: "",
    serverSystems: "place_management,zones",
    clientSystems: "",
    tags: ""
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

    if (token === "--id") {
      args.id = argv[index + 1];
      index += 1;
      continue;
    }

    if (token === "--role") {
      args.role = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--travel-label") {
      args.travelLabel = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--published-place-id") {
      args.publishedPlaceId = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--published-travel-enabled") {
      args.publishedTravelEnabled = true;
      continue;
    }
    if (token === "--local-travel-disabled") {
      args.localTravelEnabled = false;
      continue;
    }

    if (token === "--teleport-targets") {
      args.teleportTargets = argv[index + 1];
      index += 1;
      continue;
    }

    if (token === "--server-systems") {
      args.serverSystems = argv[index + 1];
      index += 1;
      continue;
    }

    if (token === "--client-systems") {
      args.clientSystems = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--tags") {
      args.tags = argv[index + 1];
      index += 1;
    }
  }

  return args;
}

function usageAndExit() {
  console.error('Usage: node toolkit-v2/scripts/add-place.mjs "Day 2 Factory" [--project-dir <dir>] [--role gameplay] [--teleport-targets hub,safe-room]');
  process.exit(1);
}

function parseList(value) {
  return (value || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

const args = parseArgs(process.argv.slice(2));
if (!args.name) {
  usageAndExit();
}

const resolvedProjectDir = path.resolve(process.cwd(), args.projectDir);
const experienceSpecPath = path.join(resolvedProjectDir, "specs", "experience.yaml");
if (!(await fileExists(experienceSpecPath))) {
  throw new Error(`Could not find specs/experience.yaml under ${resolvedProjectDir}`);
}

const placeId = args.id || slugifyFileName(args.name).replace(/-/g, "_");
const placeFileName = `place-${slugifyFileName(args.name)}.yaml`;
const placeSpecPath = path.join(resolvedProjectDir, "specs", placeFileName);
if (await fileExists(placeSpecPath)) {
  throw new Error(`Place spec already exists: ${placeSpecPath}`);
}

const placeSpec = {
  id: placeId,
  name: args.name,
  role: args.role,
  travelLabel: args.travelLabel || args.name,
  publishedPlaceId: args.publishedPlaceId ?? undefined,
  publishedTravelEnabled: args.publishedTravelEnabled,
  localTravelEnabled: args.localTravelEnabled,
  arrivalContextDefaults: {
    source: "generated_add_place"
  },
  tags: parseList(args.tags),
  serverSystems: parseList(args.serverSystems),
  clientSystems: parseList(args.clientSystems),
  teleportTargets: parseList(args.teleportTargets)
};

const experienceSpec = await readYaml(experienceSpecPath);
experienceSpec.places = experienceSpec.places ?? [];
if (!experienceSpec.places.includes(placeFileName)) {
  experienceSpec.places.push(placeFileName);
}

await writeText(placeSpecPath, YAML.stringify(placeSpec));
await writeText(experienceSpecPath, YAML.stringify(experienceSpec));

const readmePath = path.join(resolvedProjectDir, "README.md");
if (await fileExists(readmePath)) {
  const readme = await readText(readmePath);
  if (!readme.includes("Place workflow")) {
    await writeText(
      readmePath,
      `${readme.trimEnd()}\n\n## Place workflow\n\n- Add a new place with \`/new-place \"Day 2 Factory\" --role gameplay --teleport-targets hub\`\n- Rebuild with \`/build\`\n- Validate with \`/test\`\n`
    );
  }
}

console.log(`Created ${placeFileName} in ${path.join(resolvedProjectDir, "specs")}`);
console.log(`Updated ${experienceSpecPath}`);
console.log("Next step: regenerate with /build and connect Rojo for live sync.");
