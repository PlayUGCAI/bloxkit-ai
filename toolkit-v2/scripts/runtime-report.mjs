#!/usr/bin/env node

import path from "node:path";

import { fileExists, readJson, slugifyFileName, walkFiles, writeJson, writeText } from "./shared.mjs";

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
  console.error("Usage: node toolkit-v2/scripts/runtime-report.mjs <project-root> [--report <markdown-path>] [--source-root <dir>]");
  process.exit(1);
}

async function loadPlayflows(projectRoot) {
  const playflowsDir = path.join(projectRoot, "tests", "playflows");
  if (!(await fileExists(playflowsDir))) {
    return [];
  }

  const playflowFiles = (await walkFiles(playflowsDir))
    .filter((filePath) => filePath.endsWith(".json"))
    .sort();

  const playflows = [];
  for (const filePath of playflowFiles) {
    playflows.push(await readJson(filePath));
  }

  return playflows;
}

function groupFeatures(projectSummary, playflows) {
  const playflowsByFeature = new Map();
  for (const playflow of playflows) {
    const bucket = playflowsByFeature.get(playflow.featureId) ?? [];
    bucket.push(playflow);
    playflowsByFeature.set(playflow.featureId, bucket);
  }

  return (projectSummary.features ?? []).map((feature) => ({
    ...feature,
    playflows: playflowsByFeature.get(feature.id) ?? []
  }));
}

function inferSourceRoot(projectRoot, explicitSourceRoot) {
  if (explicitSourceRoot) {
    return path.resolve(process.cwd(), explicitSourceRoot);
  }
  return path.resolve(projectRoot, "..");
}

function buildUiAssertions(projectSummary) {
  const screens = projectSummary.ui?.screens ?? projectSummary.uiScreens ?? [];
  return screens.map((screen) => ({
    screenId: screen.id,
    screenName: screen.name,
    featureId: screen.featureId ?? null,
    stateRemote: screen.stateRemote ?? null,
    requiredComponents: (screen.components ?? []).map((component) => ({
      id: component.id,
      kind: component.kind,
      bind: component.bind ?? null,
      progressBind: component.progressBind ?? null,
      itemsBind: component.itemsBind ?? null
    })),
    snapshotSnippet: [
      "local ReplicatedStorage = game:GetService(\"ReplicatedStorage\")",
      "local Snapshot = require(ReplicatedStorage.Shared.Modules.UiRuntimeSnapshot)",
      `return Snapshot.Capture("${screen.name}")`
    ].join("\n")
  }));
}

function buildUiAssertionMarkdown(projectSummary) {
  const uiAssertions = buildUiAssertions(projectSummary);
  if (uiAssertions.length === 0) {
    return "- [ ] No canonical UI screens declared";
  }

  return uiAssertions
    .map((screen) => {
      const componentLines = screen.requiredComponents.length
        ? screen.requiredComponents.map((component) => `  - [ ] \`${component.id}\` (\`${component.kind}\`)`).join("\n")
        : "  - [ ] No components declared";
      return `- [ ] \`${screen.screenName}\` (\`${screen.screenId}\`)\n${componentLines}\n  MCP snapshot snippet:\n  \`\`\`lua\n  ${screen.snapshotSnippet.replace(/\n/g, "\n  ")}\n  \`\`\``;
    })
    .join("\n");
}

function buildRuntimeSnippet(playflow) {
  if (!playflow.driverModule || !playflow.driverFunction) {
    return null;
  }

  return [
    "local ReplicatedStorage = game:GetService(\"ReplicatedStorage\")",
    `local Driver = require(ReplicatedStorage.Shared.Modules.${playflow.driverModule})`,
    `return Driver.${playflow.driverFunction}()`
  ].join("\n");
}

function buildFeatureGroups(projectSummary, playflows) {
  return groupFeatures(projectSummary, playflows).map((feature) => ({
    id: feature.id,
    name: feature.name,
    summary: feature.summary,
    systems: feature.systems ?? [],
    acceptanceCriteria: feature.acceptanceCriteria ?? [],
    playflows: (feature.playflows ?? []).map((playflow) => ({
      id: playflow.id,
      driverModule: playflow.driverModule,
      driverFunction: playflow.driverFunction,
      notes: playflow.notes ?? null,
      preconditions: playflow.preconditions ?? [],
      postconditions: playflow.postconditions ?? [],
      failureHints: playflow.failureHints ?? [],
      uiAssertions: playflow.uiAssertions ?? [],
      persistenceAssertions: playflow.persistenceAssertions ?? [],
      snippet: buildRuntimeSnippet(playflow)
    }))
  }));
}

function buildRuntimeReport(projectSummary, projectRoot, sourceRoot, playflows) {
  const today = new Date().toISOString().slice(0, 10);
  const buildPath = path.join(projectRoot, "builds", `${projectSummary.slug}.rbxl`);
  const runtimeReportPath = path.join(sourceRoot, "reports", "runtime-validation.md");
  const featureGroups = buildFeatureGroups(projectSummary, playflows);

  return `# ${projectSummary.projectName} Runtime Checklist

Generated on: ${today}

This checklist is generated from the current project manifest so runtime verification is repeatable across Codex, Claude Code, and future sessions.

## Environment

- Generated project: \`${projectRoot}\`
- Source root: \`${sourceRoot}\`
- Studio file: \`${buildPath}\`
- Rojo serve port: \`${projectSummary.rojo?.servePort ?? "default"}\`
- MCP mode: \`${projectSummary.mcp?.mode ?? "unspecified"}\`
- Recommended final report path: \`${runtimeReportPath}\`
- Runtime artifacts template: \`${path.join(sourceRoot, "reports", "runtime-artifacts.json")}\`

## Static prerequisites

- [ ] Run \`npm run build\`
- [ ] Run \`npm run doctor\`
- [ ] Open the built \`.rbxl\` file in Roblox Studio
- [ ] Run \`npm run serve\` and connect the Rojo plugin
- [ ] Connect \`Roblox_Studio\` MCP in Codex or Claude Code

## Smoke gates

- [ ] Press Play in Studio with no unexpected startup errors
- [ ] Studio console stays clean during the smoke pass
- [ ] Generated remotes exist under \`ReplicatedStorage.Remotes\`
- [ ] Generated bundled systems load without runtime require failures

Required world instances:
${(projectSummary.testing?.requiredInstancePaths ?? [])
  .map((instancePath) => `- [ ] \`${instancePath}\``)
  .join("\n") || "- [ ] No required instance paths declared"}

## Runtime playflows

${featureGroups
  .map((feature) => {
    const acceptanceLines =
      feature.acceptanceCriteria?.map((criterion) => `- [ ] ${criterion}`).join("\n") ||
      "- [ ] No acceptance criteria recorded";
    const playflowLines =
      feature.playflows?.map((playflow) => {
        const details = [
          playflow.snippet ? `  Driver: \`${playflow.driverModule}.${playflow.driverFunction}()\`` : "  Driver metadata not declared yet.",
          playflow.notes ? `  Notes: ${playflow.notes}` : null,
          playflow.preconditions?.length ? `  Preconditions:\n${playflow.preconditions.map((item) => `  - [ ] ${item}`).join("\n")}` : null,
          playflow.postconditions?.length ? `  Postconditions:\n${playflow.postconditions.map((item) => `  - [ ] ${item}`).join("\n")}` : null,
          playflow.uiAssertions?.length
            ? `  UI assertions:\n${playflow.uiAssertions
                .map((assertion) => `  - [ ] ${assertion.screen}${assertion.components?.length ? ` -> ${assertion.components.join(", ")}` : ""}`)
                .join("\n")}`
            : null,
          playflow.persistenceAssertions?.length
            ? `  Persistence assertions:\n${playflow.persistenceAssertions.map((item) => `  - [ ] ${item}`).join("\n")}`
            : null,
          playflow.failureHints?.length ? `  Failure hints:\n${playflow.failureHints.map((item) => `  - ${item}`).join("\n")}` : null,
          playflow.snippet ? `  MCP execute_luau snippet:\n  \`\`\`lua\n  ${playflow.snippet.replace(/\n/g, "\n  ")}\n  \`\`\`` : null
        ].filter(Boolean).join("\n");
        return `- [ ] \`${playflow.id}\`\n${details}`;
      }).join("\n") ||
      "- [ ] No runtime playflows recorded";
    return `### ${feature.name} (\`${feature.id}\`)

Acceptance criteria:
${acceptanceLines}

Generated playflows:
${playflowLines}`;
  })
  .join("\n\n")}

## UI assertions

${buildUiAssertionMarkdown(projectSummary)}

## Persistence proof

- [ ] Inspect \`ReplicatedStorage.BloxkitPersistenceMode\`
- [ ] Record whether the current environment is \`live_datastore\`, \`studio_datastore\`, or \`memory_fallback\`
- [ ] If the mode is \`memory_fallback\`, explicitly note that restart/rejoin proof is still pending
- [ ] If a datastore-backed environment is available, verify save -> stop -> rejoin -> load

## Runtime artifacts to capture

- [ ] Console result summary
- [ ] Playflows completed
- [ ] Any warnings/errors encountered
- [ ] Fixes applied back into specs, overrides, or engine templates
- [ ] Final notes copied into \`reports/runtime-validation.md\`
- [ ] Update \`reports/runtime-artifacts.json\` with the final MCP/UI/persistence results
`;
}

function buildRuntimeSuite(projectSummary, projectRoot, sourceRoot, playflows) {
  const featureGroups = buildFeatureGroups(projectSummary, playflows);
  return {
    version: "1.0",
    projectName: projectSummary.projectName,
    slug: projectSummary.slug,
    generatedProject: projectRoot,
    sourceRoot,
    studioFile: path.join(projectRoot, "builds", `${projectSummary.slug}.rbxl`),
    runtimeReportPath: path.join(sourceRoot, "reports", "runtime-validation.md"),
    features: featureGroups,
    playflows: featureGroups.flatMap((feature) =>
      feature.playflows.map((playflow) => ({
        featureId: feature.id,
        featureName: feature.name,
        ...playflow
      }))
    ),
    uiAssertions: buildUiAssertions(projectSummary),
    persistenceChecks: [
      "Inspect ReplicatedStorage.BloxkitPersistenceMode",
      "Record whether the current environment is live_datastore, studio_datastore, or memory_fallback",
      "If mode is memory_fallback, note restart/rejoin proof is still pending",
      "If datastore-backed, verify save -> stop -> rejoin -> load"
    ]
  };
}

function buildRuntimeArtifactsTemplate(projectSummary, playflows) {
  return {
    version: "1.0",
    projectName: projectSummary.projectName,
    slug: projectSummary.slug,
    generatedAt: new Date().toISOString(),
    environment: {
      rojoPort: projectSummary.rojo?.servePort ?? "default",
      mcpMode: projectSummary.mcp?.mode ?? "unspecified",
      persistenceMode: "pending"
    },
    console: {
      status: "pending",
      messages: []
    },
    playflows: playflows.map((playflow) => ({
      featureId: playflow.featureId,
      featureName: playflow.featureName,
      id: playflow.id,
      status: "pending",
      notes: [],
      snippet: playflow.snippet ?? null
    })),
    uiAssertions: buildUiAssertions(projectSummary).map((screen) => ({
      screenId: screen.screenId,
      screenName: screen.screenName,
      status: "pending",
      snapshotSnippet: screen.snapshotSnippet,
      requiredComponents: screen.requiredComponents.map((component) => component.id)
    })),
    persistence: {
      status: "pending",
      notes: [],
      inspectModeSnippet: "local ReplicatedStorage = game:GetService(\"ReplicatedStorage\")\nreturn {\n  mode = ReplicatedStorage:GetAttribute(\"BloxkitPersistenceMode\"),\n  storeReady = ReplicatedStorage:GetAttribute(\"BloxkitPersistenceStoreReady\"),\n  lastSaveReason = ReplicatedStorage:GetAttribute(\"BloxkitPersistenceLastSaveReason\"),\n  lastSaveAt = ReplicatedStorage:GetAttribute(\"BloxkitPersistenceLastSaveAt\")\n}"
    },
    fixesApplied: [],
    finalNotes: []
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
    : path.join(resolvedSourceRoot, "reports", `${slugifyFileName(projectSummary.slug)}-runtime-checklist.md`);
  const runtimeSuitePath = path.join(path.dirname(resolvedReportPath), "runtime-suite.json");
  const runtimeArtifactsPath = path.join(path.dirname(resolvedReportPath), "runtime-artifacts.json");

  const playflows = await loadPlayflows(resolvedProjectRoot);
  const content = buildRuntimeReport(projectSummary, resolvedProjectRoot, resolvedSourceRoot, playflows);
  const suite = buildRuntimeSuite(projectSummary, resolvedProjectRoot, resolvedSourceRoot, playflows);
  const artifacts = buildRuntimeArtifactsTemplate(projectSummary, suite.playflows);
  await writeText(resolvedReportPath, content);
  await writeJson(runtimeSuitePath, suite);
  await writeJson(runtimeArtifactsPath, artifacts);
  console.log(`Wrote runtime checklist to ${resolvedReportPath}`);
  console.log(`Wrote runtime suite to ${runtimeSuitePath}`);
  console.log(`Wrote runtime artifacts template to ${runtimeArtifactsPath}`);
}

await main();
