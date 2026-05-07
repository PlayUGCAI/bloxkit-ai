#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { canRun, runCommand } from "./process-utils.mjs";
import { repoRoot } from "./shared.mjs";

const execFileAsync = promisify(execFile);

const TEXT_EXTENSIONS = new Set([
  "",
  ".cjs",
  ".css",
  ".html",
  ".js",
  ".json",
  ".lua",
  ".luau",
  ".md",
  ".mjs",
  ".toml",
  ".txt",
  ".yaml",
  ".yml"
]);

const blockedNames = ["war" + "forge", "wahl" + "beck", "jenna" + "lyne"];
const blockedDesignFields = ["fig" + "maFileKey", "fig" + "maNodeId", "fig" + "maComponent"];

const FILE_PATTERNS = [
  { label: "macOS local path", pattern: /\/Users\/[^/\s]+/i },
  { label: "Linux home path", pattern: /\/home\/[^/\s]+/i },
  { label: "Windows user path", pattern: /[A-Z]:\\Users\\[^\\\s]+/i },
  { label: "personal identifier", pattern: new RegExp(`\\b(${blockedNames.join("|")})\\b`, "i") },
  { label: "stale project name", pattern: /\bprincipal[- ]exe\b/i },
  { label: "machine-local email", pattern: /[A-Z0-9._%+-]+@(?:[A-Z0-9.-]+\.)?(?:local|lan|internal)\b/i },
  { label: "external design public field", pattern: new RegExp(`\\b(${blockedDesignFields.join("|")})\\b`) },
  { label: "private key block", pattern: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
  { label: "OpenAI-style secret", pattern: new RegExp(`\\b${"sk" + "-"}[A-Za-z0-9_-]{20,}\\b`) },
  { label: "GitHub token", pattern: /\bgh[pousr]_[A-Za-z0-9_]{30,}\b/ },
  { label: "Slack token", pattern: /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/ },
  { label: "AWS access key", pattern: new RegExp(`\\b${"AK" + "IA"}[0-9A-Z]{16}\\b`) }
];

const HISTORY_PATTERNS = [
  ...FILE_PATTERNS,
  { label: "local machine noreply email", pattern: /@[A-Za-z0-9_.-]*(?:local|lan|internal)\b/i }
];

function parseArgs(argv) {
  return {
    skipHistory: argv.includes("--skip-history"),
    skipExternal: argv.includes("--skip-external")
  };
}

async function git(args) {
  const { stdout } = await execFileAsync("git", args, { cwd: repoRoot, maxBuffer: 1024 * 1024 * 64 });
  return stdout;
}

async function trackedFiles() {
  return (await git(["ls-files"]))
    .split("\n")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

async function scanWorkingTree() {
  const failures = [];
  const files = await trackedFiles();

  for (const filePath of files) {
    const normalized = filePath.replaceAll(path.sep, "/");
    if (normalized === "package-lock.json") {
      continue;
    }
    if (normalized === "toolkit-v2/scripts/security-scan.mjs") {
      continue;
    }
    if (normalized.includes("/node_modules/") || normalized.startsWith("node_modules/")) {
      failures.push(`${filePath}: tracked dependency folder`);
      continue;
    }
    if (normalized.includes("/generated-project/") || normalized.endsWith("/generated-project")) {
      failures.push(`${filePath}: tracked generated project output`);
      continue;
    }
    if (normalized.includes("/reports/") || normalized.endsWith("/reports")) {
      failures.push(`${filePath}: tracked generated report output`);
      continue;
    }
    if (normalized.startsWith("toolkit-v2/projects/")) {
      failures.push(`${filePath}: tracked local project output`);
      continue;
    }

    if (!TEXT_EXTENSIONS.has(path.extname(filePath))) {
      continue;
    }

    let content = "";
    try {
      content = await fs.readFile(path.join(repoRoot, filePath), "utf8");
    } catch {
      continue;
    }

    for (const { label, pattern } of FILE_PATTERNS) {
      if (pattern.test(content)) {
        failures.push(`${filePath}: ${label}`);
      }
    }
  }

  return failures;
}

async function scanHistoryMetadata() {
  const failures = [];
  const log = await git(["log", "--all", "--format=%H%x00%an%x00%ae%x00%cn%x00%ce"]);
  for (const line of log.split("\n").filter(Boolean)) {
    const [sha, authorName, authorEmail, committerName, committerEmail] = line.split("\0");
    const value = [authorName, authorEmail, committerName, committerEmail].join(" ");
    for (const { label, pattern } of HISTORY_PATTERNS) {
      if (pattern.test(value)) {
        failures.push(`${sha}: ${label} in git identity metadata`);
      }
    }
  }
  return failures;
}

const HISTORY_TERMS = [
  "/" + "Users/",
  "/" + "home/",
  "C:\\" + "Users",
  ...blockedNames,
  "principal" + "-exe",
  "Principal" + " Exe",
  ...blockedDesignFields,
  "AK" + "IA",
  "gh" + "p_",
  "xox" + "b-"
];

async function scanHistoryContent() {
  const failures = [];
  for (const term of HISTORY_TERMS) {
    try {
      const matches = await git(["log", "--all", "--format=%H", "--fixed-strings", "-S", term, "--", ":!node_modules", ":!package-lock.json"]);
      const firstMatch = matches.split("\n").find(Boolean);
      if (firstMatch) {
        failures.push(`${firstMatch}: forbidden history term ${JSON.stringify(term)}`);
      }
    } catch {
      // git log can return non-zero for malformed pathspecs on older versions; the external scanner still runs.
    }
  }
  return failures;
}

async function runExternalScanner(skipExternal) {
  if (skipExternal) {
    return;
  }

  if (await canRun("gitleaks", ["version"], repoRoot)) {
    await runCommand("gitleaks", ["detect", "--source", repoRoot, "--redact", "--no-banner"], repoRoot);
    return;
  }

  if (await canRun("trufflehog", ["--version"], repoRoot)) {
    await runCommand("trufflehog", ["git", `file://${repoRoot}`, "--only-verified", "--fail"], repoRoot);
    return;
  }

  if (await canRun("go", ["version"], repoRoot)) {
    await runCommand("go", ["run", "github.com/zricethezav/gitleaks/v8@latest", "detect", "--source", repoRoot, "--redact", "--no-banner"], repoRoot);
    return;
  }

  throw new Error("Install gitleaks or trufflehog, or install Go so the scanner can run gitleaks via go run.");
}

const { skipHistory, skipExternal } = parseArgs(process.argv.slice(2));
const failures = [
  ...(await scanWorkingTree()),
  ...(skipHistory ? [] : await scanHistoryMetadata()),
  ...(skipHistory ? [] : await scanHistoryContent())
];

if (failures.length > 0) {
  console.error("SECURITY_SCAN_FAILED");
  for (const failure of failures.slice(0, 200)) {
    console.error(`- ${failure}`);
  }
  if (failures.length > 200) {
    console.error(`- ...and ${failures.length - 200} more failures`);
  }
  process.exit(1);
}

await runExternalScanner(skipExternal);
console.log("SECURITY_SCAN_PASSED");
