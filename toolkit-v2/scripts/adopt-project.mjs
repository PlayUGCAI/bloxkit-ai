#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";

import { writeStarterProject } from "./create-experience.mjs";
import { runCommand } from "./process-utils.mjs";
import { readJson, repoRoot, slugifyFileName, writeJson, writeText } from "./shared.mjs";

function parseArgs(argv) {
  const args = {
    repoRoot: process.cwd(),
    name: null,
    slug: null
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!args.name && !token.startsWith("--")) {
      args.name = token;
      continue;
    }

    if (token === "--repo-root") {
      args.repoRoot = argv[index + 1];
      index += 1;
      continue;
    }

    if (token === "--slug") {
      args.slug = argv[index + 1];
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

async function copyToolkitSnapshot(targetRepoRoot) {
  await fs.cp(path.join(repoRoot, "toolkit-v2"), path.join(targetRepoRoot, "toolkit-v2"), {
    recursive: true,
    filter(sourcePath) {
      const relativePath = path.relative(path.join(repoRoot, "toolkit-v2"), sourcePath).replaceAll(path.sep, "/");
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

async function writeToolkitPackageJson(targetRepoRoot, devDependencies) {
  await writeJson(path.join(targetRepoRoot, "toolkit-v2", "package.json"), {
    name: "bloxkit-sidecar-toolkit",
    private: true,
    version: "1.0.0",
    devDependencies
  });
}

function projectGitignoreAddition() {
  return `
# Bloxkit sidecar
bloxkit/generated-project/builds/
toolkit-v2/node_modules/
`;
}

async function appendGitignore(repoDir) {
  const gitignorePath = path.join(repoDir, ".gitignore");
  const addition = projectGitignoreAddition();
  if (await pathExists(gitignorePath)) {
    const existing = await fs.readFile(gitignorePath, "utf8");
    if (!existing.includes("# Bloxkit sidecar")) {
      await fs.writeFile(gitignorePath, `${existing.trimEnd()}\n${addition}`, "utf8");
    }
    return;
  }

  await fs.writeFile(gitignorePath, addition.trimStart(), "utf8");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const resolvedRepoRoot = path.resolve(process.cwd(), args.repoRoot);
  const manifestPath = path.join(resolvedRepoRoot, ".bloxkit", "manifest.json");
  if (await pathExists(manifestPath)) {
    throw new Error(`Project already appears to be adopted or bootstrapped: ${manifestPath}`);
  }

  const packageJsonPath = path.join(resolvedRepoRoot, "package.json");
  const packageJson = await pathExists(packageJsonPath) ? await readJson(packageJsonPath) : {};
  const sourcePackageJson = await readJson(path.join(repoRoot, "package.json"));
  const sourceDevDependencies = sourcePackageJson.devDependencies ?? {};
  const projectName = args.name?.trim() || packageJson.name || path.basename(resolvedRepoRoot);
  const slug = (args.slug ?? slugifyFileName(projectName)).toLowerCase();
  const sidecarRoot = path.join(resolvedRepoRoot, "bloxkit");

  await fs.mkdir(sidecarRoot, { recursive: true });
  await copyToolkitSnapshot(resolvedRepoRoot);
  await writeToolkitPackageJson(resolvedRepoRoot, sourceDevDependencies);
  await writeStarterProject({ projectDir: sidecarRoot, projectName, slug });
  await writeText(
    path.join(sidecarRoot, "README.md"),
    `# Bloxkit Sidecar\n\nThis folder holds the non-destructive Bloxkit workspace for the existing repo.\n\n- \`specs/\` - canonical Bloxkit specs\n- \`overrides/\` - handwritten Bloxkit-only logic\n- \`generated-project/\` - safe generated output\n- \`reports/\` - doctor/runtime/persistence/travel artifacts\n`
  );
  await writeJson(path.join(resolvedRepoRoot, ".bloxkit", "manifest.json"), {
    schemaVersion: "1.0",
    mode: "adopted-sidecar",
    projectRoot: "bloxkit",
    toolkitDir: "toolkit-v2",
    template: "starter",
    toolkitVersion: sourcePackageJson.version ?? "1.0.0",
    toolkitCommit: "local-adoption",
    upgradeBaseline: sourcePackageJson.version ?? "1.0.0",
    createdAt: new Date().toISOString()
  });
  await appendGitignore(resolvedRepoRoot);
  await runCommand("npm", ["install"], path.join(resolvedRepoRoot, "toolkit-v2"));
  await runCommand("node", [path.join(resolvedRepoRoot, "toolkit-v2", "scripts", "generate-agent-surfaces.mjs")], resolvedRepoRoot);

  if (await pathExists(packageJsonPath)) {
    const rootReadme = path.join(resolvedRepoRoot, "README.md");
    if (await pathExists(rootReadme)) {
      const current = await fs.readFile(rootReadme, "utf8");
      if (!current.includes("## Bloxkit Adoption")) {
        await fs.writeFile(
          rootReadme,
          `${current.trimEnd()}\n\n## Bloxkit Adoption\n\nThis repo now has a non-destructive Bloxkit sidecar in \`bloxkit/\`.\nRun \`/doctor\`, \`/runtime\`, or \`/ui-add-shop\` from the repo root and Bloxkit will target the sidecar workspace.\n`,
          "utf8"
        );
      }
    }
  }

  console.log(`Adopted existing repo at ${resolvedRepoRoot}`);
  console.log(`Bloxkit sidecar: ${sidecarRoot}`);
  console.log("Next steps:");
  console.log("1. Run /doctor from the repo root.");
  console.log("2. Run /runtime from the repo root.");
  console.log("3. Add one UI prefab with /ui-add-shop or /ui-add-inventory.");
  console.log("4. Open bloxkit/generated-project/builds/<slug>.rbxl in Studio after /setup or /build.");
}

await main();
