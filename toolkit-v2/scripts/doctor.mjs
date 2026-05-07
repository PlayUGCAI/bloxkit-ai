#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";

import { ensureDir, fileExists, readJson, readText, readYaml, walkFiles, writeText } from "./shared.mjs";

function parseArgs(argv) {
  const args = { targetDir: null, reportPath: null };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!args.targetDir && !token.startsWith("--")) {
      args.targetDir = token;
      continue;
    }
    if (token === "--report") {
      args.reportPath = argv[index + 1];
      index += 1;
    }
  }

  return args;
}

function usageAndExit() {
  console.error("Usage: node toolkit-v2/scripts/doctor.mjs <target-dir> [--report <markdown-path>]");
  process.exit(1);
}

function addIssue(issues, severity, category, message) {
  issues.push({ severity, category, message });
}

function summarizeIssues(issues) {
  return {
    total: issues.length,
    high: issues.filter((issue) => issue.severity === "high").length,
    medium: issues.filter((issue) => issue.severity === "medium").length,
    low: issues.filter((issue) => issue.severity === "low").length
  };
}

async function collectPackageScriptIssues(targetDir, issues) {
  const packagePath = path.join(targetDir, "package.json");
  if (!(await fileExists(packagePath))) {
    return;
  }

  const packageJson = await readJson(packagePath);
  const commandPathRegex = /[A-Za-z0-9_./-]+\.(?:json|lua|luau|sh|bat|md|rbxl|rbxlx)/g;

  for (const [scriptName, scriptValue] of Object.entries(packageJson.scripts ?? {})) {
    const matches = scriptValue.match(commandPathRegex) ?? [];
    for (const match of matches) {
      if (match.startsWith("http")) {
        continue;
      }
      const isExplicitOutput =
        scriptValue.includes(`--output ${match}`) ||
        scriptValue.includes(`-o ${match}`) ||
        scriptValue.includes(`rimraf ${match}`);
      if (isExplicitOutput) {
        continue;
      }
      const resolvedPath = path.resolve(targetDir, match);
      if (!(await fileExists(resolvedPath))) {
        addIssue(
          issues,
          "high",
          "package-scripts",
          `Script "${scriptName}" references missing path "${match}".`
        );
      }
    }
  }

  const requiredScripts = ["build", "serve", "doctor", "test", "runtime", "ui"];
  for (const scriptName of requiredScripts) {
    if (!packageJson.scripts?.[scriptName]) {
      addIssue(
        issues,
        "medium",
        "package-scripts",
        `Missing recommended script "${scriptName}" in package.json.`
      );
    }
  }
}

async function collectRojoIssues(targetDir, issues) {
  const rojoPath = path.join(targetDir, "default.project.json");
  if (!(await fileExists(rojoPath))) {
    addIssue(issues, "high", "rojo", "Missing default.project.json.");
    return;
  }

  const rojoConfig = await readJson(rojoPath);
  if (!rojoConfig.servePort) {
    addIssue(
      issues,
      "low",
      "rojo",
      "Rojo config does not declare servePort; branch/worktree live-sync collisions will be harder to diagnose."
    );
  }
  const paths = [];

  function visit(node, currentPath) {
    if (!node || typeof node !== "object") {
      return;
    }

    if (typeof node.$path === "string") {
      paths.push({ projectPath: currentPath || "root", filePath: node.$path });
    }

    for (const [key, value] of Object.entries(node)) {
      if (key === "$path") {
        continue;
      }
      visit(value, currentPath ? `${currentPath}.${key}` : key);
    }
  }

  visit(rojoConfig.tree, "");

  for (const entry of paths) {
    const resolvedPath = path.resolve(targetDir, entry.filePath);
    if (!(await fileExists(resolvedPath))) {
      addIssue(
        issues,
        "high",
        "rojo",
        `Rojo path "${entry.filePath}" is missing (referenced from ${entry.projectPath}).`
      );
    }
  }
}

async function collectDocDriftIssues(targetDir, issues) {
  const candidateDirs = [path.join(targetDir, "docs")];
  const candidateFiles = [path.join(targetDir, "README.md"), path.join(targetDir, "CLAUDE.md")];
  const knownReferences = new Set();

  for (const filePath of candidateFiles) {
    if (await fileExists(filePath)) {
      knownReferences.add(filePath);
    }
  }

  for (const dirPath of candidateDirs) {
    if (await fileExists(dirPath)) {
      const docFiles = (await walkFiles(dirPath)).filter((filePath) => filePath.endsWith(".md"));
      for (const filePath of docFiles) {
        knownReferences.add(filePath);
      }
    }
  }

  const referenceRegex = /\b(?:project-configs\/[A-Za-z0-9._/-]+|[A-Za-z0-9._/-]+\.project\.json|Packages\/|tests\/)\b/g;
  const seen = new Set();

  for (const filePath of knownReferences) {
    const content = await readText(filePath);
    const matches = content.match(referenceRegex) ?? [];
    for (const match of matches) {
      if (seen.has(match)) {
        continue;
      }
      seen.add(match);
      const resolvedPath = path.resolve(targetDir, match.replace(/\/$/, ""));
      if (!(await fileExists(resolvedPath))) {
        addIssue(issues, "medium", "docs", `Documentation references missing path "${match}".`);
      }
    }
  }
}

async function collectRuntimePatternIssues(targetDir, issues) {
  const srcDir = path.join(targetDir, "src");
  if (!(await fileExists(srcDir))) {
    return;
  }

  const sourceFiles = (await walkFiles(srcDir)).filter((filePath) => /\.(lua|luau)$/.test(filePath));

  const patterns = [
    { name: "WaitForChild", regex: /\bWaitForChild\s*\(/g, severity: "low" },
    { name: "DISABLED FOR TESTING", regex: /DISABLED FOR TESTING/g, severity: "high" },
    { name: "TODO", regex: /\bTODO\b/g, severity: "low" },
    { name: "print", regex: /\bprint\s*\(/g, severity: "low" },
    { name: "warn", regex: /\bwarn\s*\(/g, severity: "low" }
  ];

  for (const pattern of patterns) {
    let count = 0;
    for (const filePath of sourceFiles) {
      const content = await readText(filePath);
      count += (content.match(pattern.regex) ?? []).length;
    }
    if (count > 0) {
      addIssue(
        issues,
        pattern.severity,
        "runtime-patterns",
        `Found ${count} occurrences of ${pattern.name} in src/.`
      );
    }
  }

  for (const filePath of sourceFiles) {
    const content = await readText(filePath);
    if (
      content.includes("DataStoreService") &&
      !filePath.endsWith(path.join("Systems", "PersistenceService.lua"))
    ) {
      addIssue(
        issues,
        "high",
        "runtime-patterns",
        `Direct DataStoreService usage found outside PersistenceService: "${path.relative(targetDir, filePath)}".`
      );
    }
  }
}

async function collectToolingIssues(targetDir, issues) {
  const macosBinary = path.join(targetDir, "tools", "studio-rust-mcp-server-macos");
  const windowsBinary = path.join(targetDir, "tools", "studio-rust-mcp-server.exe");
  if ((await fileExists(macosBinary)) || (await fileExists(windowsBinary))) {
    addIssue(
      issues,
      "medium",
      "tooling",
      "Legacy studio-rust-mcp-server binaries are vendored in tools/."
    );
  }
}

async function collectAssetRegistryIssues(targetDir, issues) {
  const registryJsonPath = path.join(targetDir, "assets", "registry.json");
  const registryLuaPath = path.join(targetDir, "src", "shared", "Generated", "AssetRegistry.lua");
  const srcDir = path.join(targetDir, "src");

  if ((await fileExists(registryJsonPath)) && !(await fileExists(registryLuaPath))) {
    addIssue(
      issues,
      "high",
      "assets",
      "assets/registry.json exists but src/shared/Generated/AssetRegistry.lua is missing."
    );
  }

  if (!(await fileExists(srcDir))) {
    return;
  }

  if (await fileExists(registryJsonPath)) {
    const registry = await readJson(registryJsonPath);
    for (const asset of registry) {
      if (asset.permissionStatus === "unknown") {
        addIssue(
          issues,
          "low",
          "assets",
          `Asset "${asset.id}" still has unknown permission status.`
        );
      }

      if ((asset.source === "placeholder" || asset.kind === "audio") && !asset.fallbackId && !asset.assetId) {
        addIssue(
          issues,
          "medium",
          "assets",
          `Asset "${asset.id}" should declare either assetId or fallbackId.`
        );
      }

      const needsReviewedSource = asset.source === "creator_store" || asset.source === "manual";
      if (needsReviewedSource && !asset.approvalSource) {
        addIssue(
          issues,
          "medium",
          "assets",
          `Asset "${asset.id}" is ${asset.source} sourced but missing approvalSource.`
        );
      }

      if (asset.permissionStatus === "approved" && !asset.license) {
        addIssue(
          issues,
          "medium",
          "assets",
          `Asset "${asset.id}" is approved but missing license metadata.`
        );
      }

      if (asset.permissionStatus === "approved" && !asset.verifiedAt) {
        addIssue(
          issues,
          "low",
          "assets",
          `Asset "${asset.id}" is approved but missing verifiedAt.`
        );
      }

      if (asset.fallbackRequired === true && !asset.fallbackId) {
        addIssue(
          issues,
          "high",
          "assets",
          `Asset "${asset.id}" requires a fallback but fallbackId is missing.`
        );
      }

      if (asset.permissionStatus === "blocked" && !asset.fallbackId) {
        addIssue(
          issues,
          "high",
          "assets",
          `Blocked asset "${asset.id}" must declare a fallbackId.`
        );
      }
    }
  }

  const sourceFiles = (await walkFiles(srcDir)).filter((filePath) => /\.(lua|luau)$/.test(filePath));
  for (const filePath of sourceFiles) {
    const content = await readText(filePath);
    const directAssetIds = content.match(/rbxassetid:\/\/\d+/g) ?? [];
    if (directAssetIds.length > 0) {
      addIssue(
        issues,
        "medium",
        "assets",
        `Direct asset IDs found in "${path.relative(targetDir, filePath)}"; move them into the asset registry.`
      );
    }
  }
}

async function collectUiIssues(targetDir, issues) {
  const experiencePath = path.join(targetDir, "specs", "experience.yaml");
  if (await fileExists(experiencePath)) {
    const experience = await readYaml(experiencePath);
    const usesUi = (experience.systems ?? []).includes("ui") || (experience.uiScreenFiles ?? experience.uiFiles ?? []).length > 0;
    if (usesUi) {
      const requiredDirs = [
        path.join(targetDir, "specs", "ui-theme"),
        path.join(targetDir, "specs", "ui-component-map"),
        path.join(targetDir, "specs", "ui-screen")
      ];
      for (const requiredDir of requiredDirs) {
        if (!(await fileExists(requiredDir))) {
          addIssue(
            issues,
            "high",
            "ui",
            `UI-enabled project is missing ${path.relative(targetDir, requiredDir)}.`
          );
        }
      }
    }
  }

  const summaryPath = path.join(targetDir, "generated", "project-summary.json");
  if (!(await fileExists(summaryPath))) {
    return;
  }

  const summary = await readJson(summaryPath);
  const supportedKinds = new Set([
    "ScreenRoot",
    "Panel",
    "PanelHeader",
    "Modal",
    "TopBar",
    "SectionHeader",
    "IconBadge",
    "PillBadge",
    "Text",
    "Button",
    "IconButton",
    "Image",
    "ProgressBar",
    "Tabs",
    "ScrollArea",
    "List",
    "Grid",
    "ItemSlot",
    "Tooltip",
    "Card",
    "Badge",
    "CardGrid",
    "InventoryItemCard",
    "EmptyItemSlot",
    "DetailHeroCard",
    "StatCard",
    "ActionButtonRow",
    "ActionButtonStack",
    "Toast",
    "Dialog",
    "InventoryGrid",
    "ShopOfferCard",
    "QuestRow",
    "CurrencyBar"
  ]);
  const generatedRemotes = new Set(summary.generated?.remotes ?? []);

  for (const screen of summary.uiScreens ?? summary.ui?.screens ?? []) {
    if (screen.autoRender === true && !summary.systems?.includes("ui")) {
      addIssue(
        issues,
        "medium",
        "ui",
        `UI screen "${screen.id}" is marked autoRender but the project does not enable the ui system.`
      );
    }

    if (screen.autoRender === true && (screen.components?.length ?? 0) === 0) {
      addIssue(
        issues,
        "medium",
        "ui",
        `UI screen "${screen.id}" is marked autoRender but has no components.`
      );
    }

    if (screen.autoRender === true && screen.stateRemote && !generatedRemotes.has(screen.stateRemote)) {
      addIssue(
        issues,
        "medium",
        "ui",
        `UI screen "${screen.id}" references stateRemote "${screen.stateRemote}" but no generated remote exposes that name.`
      );
    }

    if (!screen.themeRef && (summary.uiThemes ?? summary.ui?.themes ?? []).length > 0) {
      addIssue(
        issues,
        "low",
        "ui",
        `UI screen "${screen.id}" does not declare themeRef even though themes are available.`
      );
    }

    for (const component of screen.components ?? []) {
      if (!supportedKinds.has(component.kind)) {
        addIssue(
          issues,
          "medium",
          "ui",
          `UI screen "${screen.id}" uses unsupported component kind "${component.kind}".`
        );
      }

      if (component.kind === "ProgressBar" && component.progress !== undefined) {
        if (typeof component.progress !== "number" || component.progress < 0 || component.progress > 1) {
          addIssue(
            issues,
            "low",
            "ui",
            `UI screen "${screen.id}" has ProgressBar "${component.id}" with progress outside 0..1.`
          );
        }
      }

      if ((component.kind === "Grid" || component.kind === "InventoryGrid") && !(component.layout?.flow === "grid" || component.layout?.columns)) {
        addIssue(
          issues,
          "low",
          "ui",
          `UI screen "${screen.id}" uses "${component.kind}" for "${component.id}" without explicit grid layout metadata.`
        );
      }
    }
  }
}

async function collectPlaceSpecIssues(targetDir, issues) {
  const experiencePath = path.join(targetDir, "specs", "experience.yaml");
  if (!(await fileExists(experiencePath))) {
    return;
  }

  const experience = await readYaml(experiencePath);
  for (const relativePlacePath of experience.places ?? []) {
    const fullPath = path.join(targetDir, "specs", relativePlacePath);
    if (!(await fileExists(fullPath))) {
      continue;
    }
    const placeSpec = await readYaml(fullPath);
    const hasTargets = (placeSpec.teleportTargets ?? []).length > 0;

    if (hasTargets && !placeSpec.travelLabel) {
      addIssue(
        issues,
        "medium",
        "places",
        `Place "${placeSpec.id}" has teleportTargets but no travelLabel.`
      );
    }

    if (placeSpec.publishedTravelEnabled === true && !placeSpec.publishedPlaceId) {
      addIssue(
        issues,
        "high",
        "places",
        `Place "${placeSpec.id}" enables published travel but does not declare publishedPlaceId.`
      );
    }

    if (placeSpec.localTravelEnabled === false && placeSpec.publishedTravelEnabled !== true && hasTargets) {
      addIssue(
        issues,
        "medium",
        "places",
        `Place "${placeSpec.id}" disables local travel but has no published travel configuration yet.`
      );
    }
  }
}

async function collectModuleDriftIssues(targetDir, issues) {
  const summaryPath = path.join(targetDir, "generated", "project-summary.json");
  if (!(await fileExists(summaryPath))) {
    return;
  }

  const summary = await readJson(summaryPath);
  const expected = {
    server: new Set(summary.generated?.serverModules ?? []),
    client: new Set(summary.generated?.clientModules ?? []),
    shared: new Set(summary.generated?.sharedModules ?? [])
  };

  const directories = [
    {
      kind: "server",
      dir: path.join(targetDir, "src", "server", "Systems")
    },
    {
      kind: "client",
      dir: path.join(targetDir, "src", "shared", "Client")
    },
    {
      kind: "shared",
      dir: path.join(targetDir, "src", "shared", "Modules")
    }
  ];

  const srcRoot = path.join(targetDir, "src");
  const sourceFiles = (await fileExists(srcRoot))
    ? (await walkFiles(srcRoot)).filter((filePath) => /\.(lua|luau)$/.test(filePath))
    : [];

  for (const entry of directories) {
    if (!(await fileExists(entry.dir))) {
      continue;
    }

    const files = (await fs.readdir(entry.dir)).filter((fileName) => /\.(lua|luau)$/.test(fileName));
    const sourceContents = await Promise.all(
      sourceFiles.map(async (filePath) => ({
        filePath,
        relativePath: path.relative(targetDir, filePath),
        content: await readText(filePath)
      }))
    );
    for (const fileName of files) {
      const moduleName = fileName.replace(/\.(lua|luau)$/, "");
      if (!expected[entry.kind].has(moduleName)) {
        const requirePattern = new RegExp(`require\\s*\\([^\\n]*\\b${moduleName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
        const selfRelativePath =
          entry.kind === "server"
            ? path.join("src", "server", "Systems", fileName)
            : entry.kind === "client"
              ? path.join("src", "shared", "Client", fileName)
              : path.join("src", "shared", "Modules", fileName);

        const isReferenced = sourceContents.some(
          ({ relativePath, content }) => relativePath !== selfRelativePath && requirePattern.test(content)
        );
        if (isReferenced) {
          continue;
        }

        addIssue(
          issues,
          "low",
          "module-drift",
          `${entry.kind} module "${moduleName}" exists in ${path.relative(targetDir, entry.dir)} but is not part of the generated module index.`
        );
      }
    }
  }
}

function buildMarkdownReport(targetDir, issues) {
  const summary = summarizeIssues(issues);
  const relativeTarget = path.basename(targetDir);
  const lines = [
    `# Doctor Report: ${relativeTarget}`,
    "",
    `- Total issues: ${summary.total}`,
    `- High severity: ${summary.high}`,
    `- Medium severity: ${summary.medium}`,
    `- Low severity: ${summary.low}`,
    ""
  ];

  const categories = [...new Set(issues.map((issue) => issue.category))];
  for (const category of categories) {
    lines.push(`## ${category}`);
    lines.push("");
    for (const issue of issues.filter((item) => item.category === category)) {
      lines.push(`- [${issue.severity}] ${issue.message}`);
    }
    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

const { targetDir, reportPath } = parseArgs(process.argv.slice(2));
if (!targetDir) {
  usageAndExit();
}

const resolvedTargetDir = path.resolve(process.cwd(), targetDir);
const issues = [];

await collectPackageScriptIssues(resolvedTargetDir, issues);
await collectRojoIssues(resolvedTargetDir, issues);
await collectDocDriftIssues(resolvedTargetDir, issues);
await collectRuntimePatternIssues(resolvedTargetDir, issues);
await collectToolingIssues(resolvedTargetDir, issues);
await collectAssetRegistryIssues(resolvedTargetDir, issues);
await collectUiIssues(resolvedTargetDir, issues);
await collectPlaceSpecIssues(resolvedTargetDir, issues);
await collectModuleDriftIssues(resolvedTargetDir, issues);

const report = buildMarkdownReport(resolvedTargetDir, issues);
console.log(report);

if (reportPath) {
  const resolvedReportPath = path.resolve(process.cwd(), reportPath);
  await ensureDir(path.dirname(resolvedReportPath));
  await writeText(resolvedReportPath, report);
  console.log(`Wrote doctor report to ${resolvedReportPath}`);
}
