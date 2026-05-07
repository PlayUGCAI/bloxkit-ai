import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { createStandaloneGameRepo } from "../scripts/create-experience.mjs";
import { findProjectRoot } from "../scripts/workflow-registry.mjs";

const execFileAsync = promisify(execFile);

async function gitCommitCount(projectDir) {
  try {
    const { stdout } = await execFileAsync("git", ["rev-list", "--count", "HEAD"], { cwd: projectDir });
    return Number.parseInt(stdout.trim(), 10);
  } catch {
    return 0;
  }
}

test("createStandaloneGameRepo creates a self-contained sibling repo scaffold", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "bloxkit-standalone-"));

  try {
    const result = await createStandaloneGameRepo({
      projectName: "Standalone Alpha",
      slug: "standalone-alpha",
      outputRoot: tempDir,
      skipGitInit: true
    });

    assert.equal(path.basename(result.projectDir), "standalone-alpha");
    await fs.access(path.join(result.projectDir, ".bloxkit", "manifest.json"));
    await fs.access(path.join(result.projectDir, "toolkit-v2", "scripts", "project-workspace.mjs"));
    await fs.access(path.join(result.projectDir, ".claude", "commands", "new-game.md"));
    await fs.access(path.join(result.projectDir, "skills", "new-game", "SKILL.md"));
    await fs.access(path.join(result.projectDir, "generated-project", "default.project.json"));

    const packageJson = JSON.parse(await fs.readFile(path.join(result.projectDir, "package.json"), "utf8"));
    assert.ok(packageJson.scripts["upgrade-project"]);
    assert.equal(packageJson.name, "standalone-alpha");
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test("createStandaloneGameRepo records an initial git commit by default", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "bloxkit-initial-commit-"));
  const gitConfigPath = path.join(tempDir, "test-gitconfig");
  await fs.writeFile(
    gitConfigPath,
    "[user]\n\temail = bootstrap-test@example.com\n\tname = Bloxkit Bootstrap Test\n[init]\n\tdefaultBranch = main\n"
  );
  const previousGlobal = process.env.GIT_CONFIG_GLOBAL;
  process.env.GIT_CONFIG_GLOBAL = gitConfigPath;

  try {
    const result = await createStandaloneGameRepo({
      projectName: "Standalone Beta",
      slug: "standalone-beta",
      outputRoot: tempDir
    });

    assert.equal(result.initialCommit?.committed, true, "expected initial commit to be recorded");
    assert.match(result.initialCommit.sha ?? "", /^[0-9a-f]{40}$/, "expected a valid commit sha");
    assert.equal(await gitCommitCount(result.projectDir), 1);
    const { stdout: status } = await execFileAsync("git", ["status", "--porcelain"], { cwd: result.projectDir });
    assert.equal(status.trim(), "", "expected no uncommitted files after initial commit");
  } finally {
    if (previousGlobal === undefined) {
      delete process.env.GIT_CONFIG_GLOBAL;
    } else {
      process.env.GIT_CONFIG_GLOBAL = previousGlobal;
    }
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test("createStandaloneGameRepo honors --skip-initial-commit by leaving the repo uncommitted", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "bloxkit-skip-commit-"));
  const gitConfigPath = path.join(tempDir, "test-gitconfig");
  await fs.writeFile(
    gitConfigPath,
    "[user]\n\temail = bootstrap-test@example.com\n\tname = Bloxkit Bootstrap Test\n[init]\n\tdefaultBranch = main\n"
  );
  const previousGlobal = process.env.GIT_CONFIG_GLOBAL;
  process.env.GIT_CONFIG_GLOBAL = gitConfigPath;

  try {
    const result = await createStandaloneGameRepo({
      projectName: "Standalone Gamma",
      slug: "standalone-gamma",
      outputRoot: tempDir,
      skipInitialCommit: true
    });

    assert.equal(result.initialCommit?.committed, false);
    assert.equal(await gitCommitCount(result.projectDir), 0);
  } finally {
    if (previousGlobal === undefined) {
      delete process.env.GIT_CONFIG_GLOBAL;
    } else {
      process.env.GIT_CONFIG_GLOBAL = previousGlobal;
    }
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test("findProjectRoot resolves adopted sidecar projects through .bloxkit manifest", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "bloxkit-sidecar-"));

  try {
    await fs.mkdir(path.join(tempDir, ".bloxkit"), { recursive: true });
    await fs.mkdir(path.join(tempDir, "bloxkit", "specs"), { recursive: true });
    await fs.writeFile(
      path.join(tempDir, ".bloxkit", "manifest.json"),
      JSON.stringify({ projectRoot: "bloxkit" }, null, 2)
    );
    await fs.writeFile(path.join(tempDir, "bloxkit", "specs", "experience.yaml"), 'projectName: "Test"\n');

    const resolved = await findProjectRoot(tempDir);
    assert.equal(resolved, path.join(tempDir, "bloxkit"));
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});
