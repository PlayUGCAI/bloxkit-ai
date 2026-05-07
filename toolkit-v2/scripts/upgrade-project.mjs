#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";

import { runCommand } from "./process-utils.mjs";
import { readJson, writeJson, writeText } from "./shared.mjs";

function parseArgs(argv) {
  const args = {
    repoRoot: process.cwd(),
    sourceRepo: process.env.BLOXKIT_SOURCE_REPO ?? null
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--repo-root") {
      args.repoRoot = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--source-repo") {
      args.sourceRepo = argv[index + 1];
      index += 1;
    }
  }

  return args;
}

async function pathExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function detectSourceRepo(repoRoot) {
  const candidates = [
    path.resolve(repoRoot, "..", "bloxkit-ai"),
    path.resolve(repoRoot, "..", "..", "bloxkit-ai")
  ];

  for (const candidate of candidates) {
    if (await pathExists(path.join(candidate, "toolkit-v2", "scripts", "create-experience.mjs"))) {
      return candidate;
    }
  }

  return null;
}

async function copyToolkitSnapshot(sourceRepo, repoRoot) {
  await fs.rm(path.join(repoRoot, "toolkit-v2"), { recursive: true, force: true });
  await fs.cp(path.join(sourceRepo, "toolkit-v2"), path.join(repoRoot, "toolkit-v2"), {
    recursive: true,
    filter(sourcePath) {
      const relativePath = path.relative(path.join(sourceRepo, "toolkit-v2"), sourcePath).replaceAll(path.sep, "/");
      if (!relativePath) {
        return true;
      }
      if (relativePath.startsWith("examples/") || relativePath.startsWith("projects/") || relativePath.startsWith("tests/")) {
        return false;
      }
      if (relativePath.includes("node_modules") || relativePath.endsWith(".mcpb")) {
        return false;
      }
      return true;
    }
  });
}

function standaloneManagedScripts() {
  return {
    setup: "node toolkit-v2/scripts/project-workspace.mjs setup",
    build: "node toolkit-v2/scripts/project-workspace.mjs build",
    serve: "node toolkit-v2/scripts/project-workspace.mjs serve",
    doctor: "node toolkit-v2/scripts/project-workspace.mjs doctor",
    test: "node toolkit-v2/scripts/project-workspace.mjs test",
    runtime: "node toolkit-v2/scripts/project-workspace.mjs runtime",
    "persistence-proof": "node toolkit-v2/scripts/project-workspace.mjs persistence",
    "travel-proof": "node toolkit-v2/scripts/project-workspace.mjs travel",
    feature: "node toolkit-v2/scripts/project-workspace.mjs feature",
    place: "node toolkit-v2/scripts/project-workspace.mjs place",
    ui: "node toolkit-v2/scripts/project-workspace.mjs ui",
    "upgrade-project": "node toolkit-v2/scripts/upgrade-project.mjs",
    "install-rojo-plugin": "rojo plugin install",
    "generate-agent-surfaces": "node toolkit-v2/scripts/generate-agent-surfaces.mjs"
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const repoRoot = path.resolve(process.cwd(), args.repoRoot);
  const manifestPath = path.join(repoRoot, ".bloxkit", "manifest.json");
  if (!(await pathExists(manifestPath))) {
    throw new Error(`Could not find .bloxkit/manifest.json under ${repoRoot}`);
  }

  const sourceRepo = args.sourceRepo ? path.resolve(repoRoot, args.sourceRepo) : await detectSourceRepo(repoRoot);
  if (!sourceRepo) {
    throw new Error("Could not detect a source bloxkit-ai repo. Pass --source-repo /path/to/bloxkit-ai.");
  }

  const manifest = await readJson(manifestPath);
  const sourcePackage = await readJson(path.join(sourceRepo, "package.json"));
  const reportsDir = path.join(repoRoot, manifest.projectRoot ?? ".", "reports");
  await fs.mkdir(reportsDir, { recursive: true });

  const previousVersion = manifest.toolkitVersion ?? "unknown";
  const nextVersion = sourcePackage.version ?? "unknown";
  const upgradePlan = `# Upgrade Plan\n\n- Project mode: ${manifest.mode}\n- Project root: ${manifest.projectRoot}\n- Current toolkit version: ${previousVersion}\n- Target toolkit version: ${nextVersion}\n- Source repo: ${sourceRepo}\n\n## Managed updates\n\n- Refresh vendored toolkit snapshot in \`toolkit-v2/\`\n- Regenerate slash-command surfaces\n- Keep \`specs/\`, \`overrides/\`, and \`generated-project/\` user-owned\n- Review override files manually before merging gameplay changes\n`;
  await writeText(path.join(reportsDir, "upgrade-plan.md"), upgradePlan);

  await copyToolkitSnapshot(sourceRepo, repoRoot);
  if (manifest.mode === "standalone") {
    const packagePath = path.join(repoRoot, "package.json");
    if (await pathExists(packagePath)) {
      const packageJson = await readJson(packagePath);
      packageJson.devDependencies = sourcePackage.devDependencies ?? packageJson.devDependencies ?? {};
      packageJson.scripts = {
        ...(packageJson.scripts ?? {}),
        ...standaloneManagedScripts()
      };
      packageJson.bloxkit = {
        ...(packageJson.bloxkit ?? {}),
        toolkitVersion: nextVersion,
        toolkitCommit: manifest.toolkitCommit ?? manifest.upgradeBaseline ?? "unknown"
      };
      await writeJson(packagePath, packageJson);
    }
  }
  await runCommand("node", [path.join(repoRoot, "toolkit-v2", "scripts", "generate-agent-surfaces.mjs")], repoRoot);

  manifest.toolkitVersion = nextVersion;
  manifest.upgradeBaseline = nextVersion;
  manifest.lastUpgradedAt = new Date().toISOString();
  manifest.lastUpgradeSourceRepo = sourceRepo;
  await writeJson(manifestPath, manifest);

  const overrideRoot = path.join(repoRoot, manifest.projectRoot ?? ".", "overrides");
  const overrideNotice = (await pathExists(overrideRoot))
    ? "Override files were left untouched and require manual review if the engine behavior changed."
    : "No overrides folder was present during upgrade.";

  await writeText(
    path.join(reportsDir, "upgrade-diff-summary.md"),
    `# Upgrade Diff Summary\n\n- Previous toolkit version: ${previousVersion}\n- Upgraded toolkit version: ${nextVersion}\n- Updated vendored toolkit snapshot from: ${sourceRepo}\n- Regenerated agent surfaces at repo root\n- ${overrideNotice}\n`
  );

  console.log(`Upgraded project at ${repoRoot} from ${previousVersion} to ${nextVersion}`);
  console.log(`Review ${path.join(reportsDir, "upgrade-plan.md")} and ${path.join(reportsDir, "upgrade-diff-summary.md")}`);
}

await main();
