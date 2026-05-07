#!/usr/bin/env node

import path from "node:path";

import { fileExists, readJson, slugifyFileName, writeJson, writeText } from "./shared.mjs";

function parseArgs(argv) {
  const args = {
    projectRoot: null,
    reportPath: null,
    sourceRoot: null
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!args.projectRoot && !token.startsWith("--")) {
      args.projectRoot = token;
      continue;
    }
    if (token === "--report") {
      args.reportPath = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--source-root") {
      args.sourceRoot = argv[index + 1];
      index += 1;
    }
  }

  return args;
}

function usageAndExit() {
  console.error("Usage: node toolkit-v2/scripts/travel-proof.mjs <project-root> [--report <markdown-path>] [--source-root <dir>]");
  process.exit(1);
}

function inferSourceRoot(projectRoot, explicitSourceRoot) {
  if (explicitSourceRoot) {
    return path.resolve(process.cwd(), explicitSourceRoot);
  }
  return path.resolve(projectRoot, "..");
}

function buildInspectSnippet() {
  return [
    "local ReplicatedStorage = game:GetService(\"ReplicatedStorage\")",
    "local PlaceManifest = require(ReplicatedStorage.Shared.Generated.PlaceManifest)",
    "local result = {}",
    "for _, place in ipairs(PlaceManifest) do",
    "  table.insert(result, {",
    "    id = place.id,",
    "    label = place.travelLabel,",
    "    publishedPlaceId = place.publishedPlaceId,",
    "    publishedTravelEnabled = place.publishedTravelEnabled,",
    "    localTravelEnabled = place.localTravelEnabled,",
    "    targets = place.teleportTargets",
    "  })",
    "end",
    "return result"
  ].join("\n");
}

function buildProofMarkdown(projectSummary, projectRoot, sourceRoot) {
  const placeRows = (projectSummary.places ?? []).map((place) => {
    const publishedState = place.publishedTravelEnabled
      ? `published -> ${place.publishedPlaceId ?? "MISSING_PLACE_ID"}`
      : "published disabled";
    return `- \`${place.id}\` (${place.travelLabel ?? place.name}) | local: ${place.localTravelEnabled !== false} | ${publishedState} | targets: ${(place.teleportTargets ?? []).join(", ") || "none"}`;
  }).join("\n");

  const today = new Date().toISOString().slice(0, 10);
  const inspectSnippet = buildInspectSnippet();

  return `# ${projectSummary.projectName} Travel Proof

Generated on: ${today}

This runbook exists so published place-flow proof is repeatable instead of ad hoc.

## Current place graph

${placeRows}

## Environment prerequisites

- Generated project: \`${projectRoot}\`
- Source root: \`${sourceRoot}\`
- Built Studio file: \`${path.join(projectRoot, "builds", `${projectSummary.slug}.rbxl`)}\`
- Rojo live sync connected
- Roblox Studio MCP connected
- Published experience with all target places created when you want final cross-place proof

## Step 1: inspect generated place metadata

\`\`\`lua
${inspectSnippet}
\`\`\`

Pass expectation:

- [ ] Each place reports the expected \`travelLabel\`
- [ ] Local route targets match the spec files
- [ ] Any place marked \`publishedTravelEnabled\` also reports a real \`publishedPlaceId\`

## Step 2: local place-flow proof

- [ ] Run the generated runtime suite for any place-flow playflow drivers
- [ ] Confirm local travel updates HUD or route state without console errors
- [ ] Confirm the active place or zone changes match the route target

## Step 3: published teleport proof

- [ ] Open the published start place in Studio
- [ ] Ensure each destination place has a real Roblox place ID copied into the canonical place spec
- [ ] Trigger a published teleport preview or real teleport action
- [ ] Confirm the request resolves the expected destination place ID and context

## Artifacts to store

- [ ] inspected place metadata
- [ ] local place-flow snapshots
- [ ] published teleport preview payloads
- [ ] final notes copied into \`reports/runtime-validation.md\`
`;
}

function buildProofJson(projectSummary, projectRoot, sourceRoot) {
  return {
    version: "1.0",
    projectName: projectSummary.projectName,
    slug: projectSummary.slug,
    generatedProject: projectRoot,
    sourceRoot,
    studioFile: path.join(projectRoot, "builds", `${projectSummary.slug}.rbxl`),
    inspectSnippet: buildInspectSnippet(),
    places: projectSummary.places ?? [],
    passCriteria: [
      "place metadata matches canonical specs",
      "local place flow works without console errors",
      "published travel targets have real publishedPlaceId values before teleport proof"
    ]
  };
}

async function main() {
  const { projectRoot, reportPath, sourceRoot } = parseArgs(process.argv.slice(2));
  if (!projectRoot) {
    usageAndExit();
  }

  const resolvedProjectRoot = path.resolve(process.cwd(), projectRoot);
  const summaryPath = path.join(resolvedProjectRoot, "generated", "project-summary.json");
  if (!(await fileExists(summaryPath))) {
    throw new Error(`Missing project summary at ${summaryPath}`);
  }

  const projectSummary = await readJson(summaryPath);
  const resolvedSourceRoot = inferSourceRoot(resolvedProjectRoot, sourceRoot);
  const resolvedReportPath = reportPath
    ? path.resolve(process.cwd(), reportPath)
    : path.join(resolvedSourceRoot, "reports", `${slugifyFileName(projectSummary.slug)}-travel-proof.md`);
  const jsonPath = path.join(path.dirname(resolvedReportPath), "travel-proof.json");

  await writeText(resolvedReportPath, buildProofMarkdown(projectSummary, resolvedProjectRoot, resolvedSourceRoot));
  await writeJson(jsonPath, buildProofJson(projectSummary, resolvedProjectRoot, resolvedSourceRoot));

  console.log(`Wrote travel proof runbook to ${resolvedReportPath}`);
  console.log(`Wrote travel proof JSON to ${jsonPath}`);
}

await main();
