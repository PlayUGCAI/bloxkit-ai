import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import Ajv from "ajv";
import YAML from "yaml";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const toolkitRoot = path.resolve(__dirname, "..");
export const repoRoot = path.resolve(toolkitRoot, "..");
export const commandRoot = path.join(toolkitRoot, "commands");
export const schemaRoot = path.join(toolkitRoot, "schemas");
export const knowledgeRoot = path.join(toolkitRoot, "engine", "knowledge");

const ajv = new Ajv({
  allErrors: true,
  allowUnionTypes: true,
  strict: false,
  validateSchema: false
});

export async function ensureDir(targetDir) {
  await fs.mkdir(targetDir, { recursive: true });
}

export async function writeText(filePath, content) {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, content, "utf8");
}

export async function writeJson(filePath, value) {
  await writeText(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

export async function readJson(filePath) {
  const content = await fs.readFile(filePath, "utf8");
  return JSON.parse(content);
}

export async function readYaml(filePath) {
  const content = await fs.readFile(filePath, "utf8");
  return YAML.parse(content);
}

export async function readText(filePath) {
  return fs.readFile(filePath, "utf8");
}

export function resolveRelative(baseFile, relativePath) {
  return path.resolve(path.dirname(baseFile), relativePath);
}

export async function fileExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

export async function loadSchema(fileName) {
  return readJson(path.join(schemaRoot, fileName));
}

export async function validateAgainstSchema(schemaFile, value, label) {
  const schema = await loadSchema(schemaFile);
  const validate = ajv.compile(schema);
  const valid = validate(value);
  if (!valid) {
    const details = (validate.errors ?? [])
      .map((error) => `${error.instancePath || "/"} ${error.message}`)
      .join("; ");
    throw new Error(`${label} failed schema validation: ${details}`);
  }
}

export async function walkFiles(rootDir) {
  const results = [];
  const entries = await fs.readdir(rootDir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walkFiles(fullPath)));
    } else {
      results.push(fullPath);
    }
  }

  return results;
}

const LUAU_RESERVED_WORDS = new Set([
  "and",
  "break",
  "do",
  "else",
  "elseif",
  "end",
  "false",
  "for",
  "function",
  "if",
  "in",
  "local",
  "nil",
  "not",
  "or",
  "repeat",
  "return",
  "then",
  "true",
  "until",
  "while"
]);

function isPlainIdentifier(value) {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(value) && !LUAU_RESERVED_WORDS.has(value);
}

function luauKey(key) {
  return isPlainIdentifier(key) ? key : `["${String(key).replace(/"/g, '\\"')}"]`;
}

function indent(level) {
  return "  ".repeat(level);
}

export function toLuau(value, level = 0) {
  if (value === null || value === undefined) {
    return "nil";
  }

  if (typeof value === "string") {
    return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return "{}";
    }

    const items = value.map((item) => `${indent(level + 1)}${toLuau(item, level + 1)}`);
    return `{\n${items.join(",\n")}\n${indent(level)}}`;
  }

  const entries = Object.entries(value);
  if (entries.length === 0) {
    return "{}";
  }

  const lines = entries.map(
    ([key, entryValue]) => `${indent(level + 1)}${luauKey(key)} = ${toLuau(entryValue, level + 1)}`
  );

  return `{\n${lines.join(",\n")}\n${indent(level)}}`;
}

export function uniqueSorted(values) {
  return [...new Set(values)].sort();
}

export function slugifyFileName(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
