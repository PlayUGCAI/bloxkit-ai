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
  console.error("Usage: node toolkit-v2/scripts/persistence-proof.mjs <project-root> [--report <markdown-path>] [--source-root <dir>]");
  process.exit(1);
}

function inferSourceRoot(projectRoot, explicitSourceRoot) {
  if (explicitSourceRoot) {
    return path.resolve(process.cwd(), explicitSourceRoot);
  }
  return path.resolve(projectRoot, "..");
}

function pickPersistencePlayflow(runtimeSuite) {
  const playflows = Array.isArray(runtimeSuite?.playflows) ? runtimeSuite.playflows : [];
  const withPersistence = playflows.filter((playflow) => Array.isArray(playflow.persistenceAssertions) && playflow.persistenceAssertions.length > 0);
  if (withPersistence.length === 0) {
    return playflows[0] ?? null;
  }

  const score = (playflow) => {
    const haystack = [
      playflow.id,
      playflow.driverFunction,
      ...(playflow.postconditions ?? []),
      ...(playflow.persistenceAssertions ?? [])
    ].join(" ").toLowerCase();

    let value = 0;
    if (haystack.includes("rebirth")) value += 6;
    if (haystack.includes("survive stop and rejoin")) value += 4;
    if (haystack.includes("count increases")) value += 3;
    if (haystack.includes("increment")) value += 3;
    if (haystack.includes("daily reward")) value += 1;
    return value;
  };

  return withPersistence.sort((left, right) => score(right) - score(left))[0];
}

function buildSnippets(runtimeSuite) {
  const inspectSnippet = [
    "local Players = game:GetService(\"Players\")",
    "local ReplicatedStorage = game:GetService(\"ReplicatedStorage\")",
    "local player = Players.LocalPlayer",
    "local stats = player and player:FindFirstChild(\"leaderstats\")",
    "local result = {",
    "  mode = ReplicatedStorage:GetAttribute(\"BloxkitPersistenceMode\"),",
    "  storeReady = ReplicatedStorage:GetAttribute(\"BloxkitPersistenceStoreReady\"),",
    "  lastSaveReason = ReplicatedStorage:GetAttribute(\"BloxkitPersistenceLastSaveReason\"),",
    "  lastSaveAt = ReplicatedStorage:GetAttribute(\"BloxkitPersistenceLastSaveAt\")",
    "}",
    "if stats then",
    "  for _, child in ipairs(stats:GetChildren()) do",
    "    result[child.Name] = child.Value",
    "  end",
    "end",
    "return result"
  ].join("\n");

  const persistencePlayflow = pickPersistencePlayflow(runtimeSuite);
  const gameplaySnippet = persistencePlayflow?.snippet ?? null;

  return {
    inspectSnippet,
    gameplaySnippet,
    persistencePlayflow
  };
}

function buildProofMarkdown(projectSummary, projectRoot, sourceRoot, runtimeSuite) {
  const snippets = buildSnippets(runtimeSuite);
  const today = new Date().toISOString().slice(0, 10);
  const playflowSection = snippets.gameplaySnippet
    ? `## Step 2: drive a real persisted gameplay change

- [ ] Run this gameplay snippet and record the returned timeline or state change

\`\`\`lua
${snippets.gameplaySnippet}
\`\`\`

Pass expectation:

- [ ] The gameplay result shows the intended state change clearly enough to compare after rejoin
${snippets.persistencePlayflow?.postconditions?.map((entry) => `- [ ] ${entry}`).join("\n") ?? ""}
${snippets.persistencePlayflow?.persistenceAssertions?.map((entry) => `- [ ] ${entry}`).join("\n") ?? ""}
`
    : `## Step 2: drive a real persisted gameplay change

- [ ] Use the project's runtime suite or an intentional gameplay action that changes persisted state
- [ ] Record the values that should survive stop / rejoin
`;

  return `# ${projectSummary.projectName} Persistence Proof

Generated on: ${today}

This document is the datastore-backed persistence proof runbook for this project.

## Goal

Prove that profile data survives:

- load
- write
- save
- stop Play / rejoin

## Current boundary

- Local \`.rbxl\` Studio sessions may surface \`memory_fallback\`.
- \`memory_fallback\` is useful for gameplay correctness, but it is not final persistence proof.
- Final persistence proof requires a datastore-backed Studio or published test environment.

## Environment prerequisites

- Generated project: \`${projectRoot}\`
- Source root: \`${sourceRoot}\`
- Built Studio file: \`${path.join(projectRoot, "builds", `${projectSummary.slug}.rbxl`)}\`
- Rojo live sync connected
- Roblox Studio MCP connected
- A published experience or datastore-backed Studio environment when you want final proof

## Recommended environment checklist

- [ ] The place is published to Roblox
- [ ] Studio access to API services is enabled in Game Settings > Security
- [ ] You are testing a datastore-backed session, not just a local file preview
- [ ] You can press Play and inspect \`ReplicatedStorage.BloxkitPersistenceMode\`

## Step 1: inspect persistence mode

- [ ] Run this snippet in the active Studio session

\`\`\`lua
${snippets.inspectSnippet}
\`\`\`

Pass expectation:

- [ ] \`mode\` is \`studio_datastore\` or \`live_datastore\`
- [ ] \`storeReady\` is true

If it still says \`memory_fallback\`:

- [ ] stop and note that final persistence proof is still blocked

${playflowSection}

## Step 3: stop and rejoin

- [ ] Stop Play
- [ ] Start Play again in the same datastore-backed environment
- [ ] Rejoin with the same Roblox user

## Step 4: inspect persisted state after rejoin

- [ ] Run this snippet after rejoin

\`\`\`lua
${snippets.inspectSnippet}
\`\`\`

Pass expectation:

- [ ] The returned values still reflect the gameplay-backed state change from Step 2
- [ ] \`mode\` is still datastore-backed
- [ ] no new persistence diagnostics or console errors indicate save/load failure

## Artifacts to store

- [ ] final mode value
- [ ] pre-change and post-change persisted values
- [ ] post-rejoin persisted values
- [ ] any persistence diagnostics
- [ ] notes copied into \`reports/runtime-validation.md\`
`;
}

function buildProofJson(projectSummary, projectRoot, sourceRoot, runtimeSuite) {
  const snippets = buildSnippets(runtimeSuite);

  return {
    version: "1.0",
    projectName: projectSummary.projectName,
    slug: projectSummary.slug,
    generatedProject: projectRoot,
    sourceRoot,
    studioFile: path.join(projectRoot, "builds", `${projectSummary.slug}.rbxl`),
    proofTargetModes: ["studio_datastore", "live_datastore"],
    snippets: {
      inspect: snippets.inspectSnippet,
      gameplay: snippets.gameplaySnippet
    },
    selectedPlayflow: snippets.persistencePlayflow
      ? {
          id: snippets.persistencePlayflow.id,
          featureId: snippets.persistencePlayflow.featureId,
          driverModule: snippets.persistencePlayflow.driverModule,
          driverFunction: snippets.persistencePlayflow.driverFunction
        }
      : null,
    passCriteria: [
      "mode is studio_datastore or live_datastore",
      "storeReady is true",
      "gameplay-backed progress changes before stop/rejoin",
      "rejoin loads the same persisted progress after stop/rejoin"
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
  const runtimeSuitePath = path.join(resolvedSourceRoot, "reports", "runtime-suite.json");
  const runtimeSuite = (await fileExists(runtimeSuitePath)) ? await readJson(runtimeSuitePath) : null;
  const resolvedReportPath = reportPath
    ? path.resolve(process.cwd(), reportPath)
    : path.join(resolvedSourceRoot, "reports", `${slugifyFileName(projectSummary.slug)}-persistence-proof.md`);
  const jsonPath = path.join(path.dirname(resolvedReportPath), "persistence-proof.json");

  await writeText(resolvedReportPath, buildProofMarkdown(projectSummary, resolvedProjectRoot, resolvedSourceRoot, runtimeSuite));
  await writeJson(jsonPath, buildProofJson(projectSummary, resolvedProjectRoot, resolvedSourceRoot, runtimeSuite));

  console.log(`Wrote persistence proof runbook to ${resolvedReportPath}`);
  console.log(`Wrote persistence proof JSON to ${jsonPath}`);
}

await main();
