import test from "node:test";
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

import { repoRoot } from "../scripts/shared.mjs";

const execFileAsync = promisify(execFile);

test("release privacy gates pass for tracked files", async () => {
  await execFileAsync(
    "node",
    [path.join(repoRoot, "toolkit-v2", "scripts", "security-scan.mjs"), "--skip-history", "--skip-external"],
    { cwd: repoRoot, maxBuffer: 1024 * 1024 * 16 }
  );
});
