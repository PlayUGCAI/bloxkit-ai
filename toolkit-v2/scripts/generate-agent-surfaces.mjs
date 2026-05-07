#!/usr/bin/env node

import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

import YAML from "yaml";

import { ensureDir, repoRoot, writeJson, writeText } from "./shared.mjs";
import { commandFileStem, formatArgumentHint, loadWorkflowSpecs, supportsSurface } from "./workflow-registry.mjs";

function workflowSummary(workflow) {
  return workflow.docs.summary ?? workflow.purpose;
}

function argumentHint(workflow) {
  return formatArgumentHint(workflow) || "";
}

function requiresArguments(workflow) {
  return workflow.arguments.some((argument) => argument.required);
}

function claudeCommandBody(workflow, surfaceName = workflow.name) {
  const hint = argumentHint(workflow);
  const example = workflow.examples[0]?.command ?? workflow.name;
  const manualSteps = workflow.manualSteps.length > 0
    ? workflow.manualSteps.map((step) => `- ${step}`).join("\n")
    : "- Follow the command output for any remaining manual Studio or MCP steps.";
  const surfaceExample = example.startsWith(workflow.name)
    ? `${surfaceName}${example.slice(workflow.name.length)}`
    : example;
  const argumentRule = requiresArguments(workflow)
    ? "- If the user did not provide required arguments, ask for them before running the command."
    : "- If the user supplied optional arguments, pass them through unchanged.";

  return `---
description: ${workflowSummary(workflow)}
argument-hint: "${hint.replaceAll("\"", "\\\"")}"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the ${workflow.scope === "repo-root" ? "bloxkit-ai repo root" : "current Bloxkit project root"}.
- Execute \`node toolkit-v2/scripts/command-runner.mjs ${surfaceName}${hint ? " $ARGUMENTS" : ""}\`.
${argumentRule}
- After the command finishes, summarize the main artifacts and next step.

Example:

\`${surfaceExample}\`

Manual follow-up:

${manualSteps}
`;
}

function skillMarkdown(workflow, surfaceName = workflow.name) {
  const hint = argumentHint(workflow);
  const argumentStep = requiresArguments(workflow)
    ? `2. If the user did not provide required arguments, ask for them before doing anything else.
3. Run \`node toolkit-v2/scripts/command-runner.mjs ${surfaceName}${hint ? ` ${hint}` : ""}\` with the user arguments filled in.
4. Do not substitute lower-level scripts unless you are debugging the shared workflow.
5. Return the command summary, changed artifacts, and any remaining manual Studio or MCP steps.`
    : `2. Run \`node toolkit-v2/scripts/command-runner.mjs ${surfaceName}${hint ? ` ${hint}` : ""}\` with any user arguments filled in.
3. Do not substitute lower-level scripts unless you are debugging the shared workflow.
4. Return the command summary, changed artifacts, and any remaining manual Studio or MCP steps.`;
  return `---
name: ${commandFileStem(surfaceName)}
description: ${workflowSummary(workflow)} Use when the user wants to run ${surfaceName} from a Bloxkit repo or project.
---

# ${surfaceName}

Use the shared Bloxkit workflow runner instead of rebuilding this flow manually.

Workflow:

1. Confirm you are in the ${workflow.scope === "repo-root" ? "\`bloxkit-ai\` repo root" : "current Bloxkit project root"}.
${argumentStep}
`;
}

function skillOpenAiYaml(workflow, surfaceName = workflow.name) {
  return YAML.stringify({
    interface: {
      display_name: surfaceName.slice(1).replace(/(^|-)([a-z])/g, (_match, prefix, letter) => `${prefix === "-" ? " " : ""}${letter.toUpperCase()}`),
      short_description: workflowSummary(workflow),
      default_prompt: `Use ${surfaceName} to ${workflow.purpose.charAt(0).toLowerCase()}${workflow.purpose.slice(1)}`
    }
  });
}

function commandsReference(workflows) {
  const publicWorkflows = workflows.filter((workflow) => supportsSurface(workflow, "docs"));
  const lines = [
    "# Agent Commands",
    "",
    "Use these commands inside Codex, Claude Code, or the generated Claude Desktop package.",
    ""
  ];

  for (const workflow of publicWorkflows) {
    lines.push(`## ${workflow.name}`);
    lines.push("");
    lines.push(workflowSummary(workflow));
    lines.push("");
    if (workflow.aliases.length > 0) {
      lines.push(`Aliases: ${workflow.aliases.map((alias) => `\`${alias}\``).join(", ")}`);
      lines.push("");
    }
    if (workflow.arguments.length > 0) {
      lines.push("Syntax:");
      lines.push("");
      lines.push(`\`${workflow.name} ${argumentHint(workflow)}\``.trim());
      lines.push("");
    }
    if (workflow.examples.length > 0) {
      lines.push("Example:");
      lines.push("");
      lines.push(`\`${workflow.examples[0].command}\``);
      lines.push("");
    }
    lines.push(`Run from: ${workflow.scope}`);
    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

function buildClaudeDesktopServer(workflows) {
  const publicWorkflows = workflows
    .filter((workflow) => supportsSurface(workflow, "claude-desktop"))
    .flatMap((workflow) => [workflow.name, ...workflow.aliases].map((surfaceName) => ({ workflow, surfaceName })));
  const data = JSON.stringify(
    publicWorkflows.map(({ workflow, surfaceName }) => ({
      name: surfaceName.slice(1),
      command: surfaceName,
      title: surfaceName,
      description: workflowSummary(workflow),
      scope: workflow.scope,
      manualSteps: workflow.manualSteps,
      argumentHint: argumentHint(workflow),
      promptPreamble: ""
    })),
    null,
    2
  );

  return `#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import * as z from "zod";

const workflows = ${data};

const server = new McpServer({
  name: "bloxkit-agent-workflows",
  version: "1.0.0"
});

for (const workflow of workflows) {
  server.registerPrompt(
    workflow.name,
    {
      title: workflow.title,
      description: workflow.description,
      argsSchema: {
        arguments: z.string().optional().describe(workflow.argumentHint || "Optional arguments for the workflow command")
      }
    },
    async ({ arguments: rawArguments }) => {
      const argumentSuffix = rawArguments ? \` \${rawArguments}\` : "";
      const manualSteps = workflow.manualSteps.length > 0
        ? workflow.manualSteps.map((step) => \`- \${step}\`).join("\\n")
        : "- Follow the command output for the remaining manual steps.";
      const promptPreamble = workflow.promptPreamble ? \`\${workflow.promptPreamble} \` : "";

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text:
                \`\${promptPreamble}Run node toolkit-v2/scripts/command-runner.mjs \${workflow.command}\${argumentSuffix} from the \${workflow.scope === "repo-root" ? "bloxkit-ai repo root" : "current Bloxkit project root"}. Do not substitute lower-level scripts unless the shared workflow fails. After it finishes, summarize the key artifacts and remaining manual Studio/MCP steps.\\n\\nManual follow-up:\\n\${manualSteps}\`
            }
          }
        ]
      };
    }
  );
}

const transport = new StdioServerTransport();
await server.connect(transport);
`;
}

function buildClaudeDesktopManifest(workflows) {
  const publicWorkflows = workflows
    .filter((workflow) => supportsSurface(workflow, "claude-desktop"))
    .flatMap((workflow) => [workflow.name, ...workflow.aliases].map((surfaceName) => ({ workflow, surfaceName })));
  return {
    manifest_version: "0.3",
    name: "bloxkit-agent-workflows",
    display_name: "Bloxkit Agent Workflows",
    version: "1.0.0",
    description: "Bloxkit slash-command prompts for Claude Desktop.",
    author: {
      name: "Bloxkit AI"
    },
    repository: {
      type: "git",
      url: "https://github.com/your-org/bloxkit-ai.git"
    },
    server: {
      type: "node",
      entry_point: "server.mjs",
      mcp_config: {
        command: "node",
        args: ["server.mjs"]
      }
    },
    prompts: publicWorkflows.map(({ workflow, surfaceName }) => ({
      name: surfaceName.slice(1),
      description: workflowSummary(workflow),
      arguments: workflow.arguments.map((argument) => argument.required ? argument.name : `[${argument.name}]`),
      text: `Run ${surfaceName} through the shared Bloxkit workflow runner.`
    }))
  };
}

export async function generateAgentSurfaces(baseDir = repoRoot) {
  const workflows = await loadWorkflowSpecs();
  const claudeDir = path.join(baseDir, ".claude", "commands");
  const skillsDir = path.join(baseDir, "skills");
  const userDocsDir = path.join(baseDir, "toolkit-v2", "docs", "user");
  const desktopDir = path.join(baseDir, "toolkit-v2", "claude-desktop");

  await fs.rm(claudeDir, { recursive: true, force: true });
  await fs.rm(skillsDir, { recursive: true, force: true });
  await ensureDir(claudeDir);
  await ensureDir(skillsDir);
  await ensureDir(userDocsDir);
  await ensureDir(desktopDir);

  for (const workflow of workflows) {
    const surfaceNames = [workflow.name, ...workflow.aliases];
    if (supportsSurface(workflow, "claude-code")) {
      for (const surfaceName of surfaceNames) {
        await writeText(path.join(claudeDir, `${commandFileStem(surfaceName)}.md`), claudeCommandBody(workflow, surfaceName));
      }
    }

    if (supportsSurface(workflow, "codex")) {
      for (const surfaceName of surfaceNames) {
        const skillDir = path.join(skillsDir, commandFileStem(surfaceName));
        await ensureDir(path.join(skillDir, "agents"));
        await writeText(path.join(skillDir, "SKILL.md"), skillMarkdown(workflow, surfaceName));
        await writeText(path.join(skillDir, "agents", "openai.yaml"), skillOpenAiYaml(workflow, surfaceName));
      }
    }
  }

  await writeText(path.join(userDocsDir, "COMMANDS.md"), commandsReference(workflows));
  await writeText(path.join(desktopDir, "server.mjs"), buildClaudeDesktopServer(workflows));
  await writeJson(path.join(desktopDir, "manifest.json"), buildClaudeDesktopManifest(workflows));

  return workflows;
}

const __filename = fileURLToPath(import.meta.url);

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  await generateAgentSurfaces();
}
