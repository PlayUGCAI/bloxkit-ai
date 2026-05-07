import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

export function rokitBinDir() {
  return path.join(os.homedir(), ".rokit", "bin");
}

export function withRokitPath(env = process.env) {
  const separator = path.delimiter;
  const existingPath = env.PATH ?? env.Path ?? "";
  return {
    ...env,
    PATH: [existingPath, rokitBinDir()].filter(Boolean).join(separator)
  };
}

function windowsCommandName(command) {
  if (process.platform !== "win32") {
    return command;
  }
  if (path.extname(command)) {
    return command;
  }
  if (command === "node") {
    return "node.exe";
  }
  return `${command}.cmd`;
}

export function runCommand(command, args = [], cwd = process.cwd(), options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(windowsCommandName(command), args, {
      cwd,
      stdio: options.stdio ?? "inherit",
      env: options.env ?? withRokitPath(),
      shell: false
    });

    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`${command} ${args.join(" ")} exited with code ${code}`));
    });
    child.on("error", reject);
  });
}

export function canRun(command, args = ["--version"], cwd = process.cwd()) {
  return new Promise((resolve) => {
    const child = spawn(windowsCommandName(command), args, {
      cwd,
      stdio: "ignore",
      env: withRokitPath(),
      shell: false
    });

    child.on("error", () => resolve(false));
    child.on("exit", (code) => resolve(code === 0));
  });
}

export async function fileExecutableExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}
