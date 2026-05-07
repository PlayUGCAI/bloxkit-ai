#!/usr/bin/env node

import path from "node:path";

import { commandRoot } from "./shared.mjs";
import { loadWorkflowSpecs } from "./workflow-registry.mjs";

const workflows = (await loadWorkflowSpecs())
  .filter((workflow) => workflow.surfaces.length > 0)
  .sort((left, right) => left.name.localeCompare(right.name));

for (const workflow of workflows) {
  const relativePath = path.relative(commandRoot, workflow.filePath);
  const aliases = workflow.aliases.length > 0 ? ` aliases=${workflow.aliases.join(",")}` : "";
  console.log(`${workflow.name} - ${workflow.purpose} [scope=${workflow.scope}${aliases}] (${relativePath})`);
}
