#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import * as z from "zod";

const workflows = [
  {
    "name": "adopt-project",
    "command": "/adopt-project",
    "title": "/adopt-project",
    "description": "Add a safe Bloxkit sidecar to an existing Rojo project without replacing the project layout.",
    "scope": "repo-root",
    "manualSteps": [
      "After adoption, open the target repo and run /doctor from that repo root.",
      "Then run /runtime from that repo root.",
      "Open the sidecar generated .rbxl in Studio when you are ready to validate."
    ],
    "argumentHint": "[\"Project Name\"] [--repo-root ../existing-game] [--slug adopted-project]",
    "promptPreamble": ""
  },
  {
    "name": "build",
    "command": "/build",
    "title": "/build",
    "description": "Rebuild the current project from specs and produce the latest .rbxl.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "",
    "promptPreamble": ""
  },
  {
    "name": "doctor",
    "command": "/doctor",
    "title": "/doctor",
    "description": "Audit the current project and write the doctor report.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "",
    "promptPreamble": ""
  },
  {
    "name": "fix-myself",
    "command": "/fix-myself",
    "title": "/fix-myself",
    "description": "Diagnose toolchain, install, and generated-project issues, then run safe repairs.",
    "scope": "any",
    "manualSteps": [],
    "argumentHint": "[--dry-run]",
    "promptPreamble": ""
  },
  {
    "name": "new-feature",
    "command": "/new-feature",
    "title": "/new-feature",
    "description": "Create a new feature spec and any starter UI scaffolds needed for it.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "\"Feature Name\" [--systems ui,inventory] [--summary \"One line summary\"]",
    "promptPreamble": ""
  },
  {
    "name": "new-game",
    "command": "/new-game",
    "title": "/new-game",
    "description": "Create a standalone game repo and complete the full onboarding flow in one command.",
    "scope": "repo-root",
    "manualSteps": [
      "Open the generated .rbxl in Roblox Studio.",
      "Press Play once.",
      "Connect Rojo.",
      "Connect Roblox_Studio MCP in your agent client."
    ],
    "argumentHint": "\"My First Game\" [--slug my-first-game] [--output-root ../studio-games] [--template starter] [--skip-git-init]",
    "promptPreamble": ""
  },
  {
    "name": "setup-new-game",
    "command": "/setup-new-game",
    "title": "/setup-new-game",
    "description": "Create a standalone game repo and complete the full onboarding flow in one command.",
    "scope": "repo-root",
    "manualSteps": [
      "Open the generated .rbxl in Roblox Studio.",
      "Press Play once.",
      "Connect Rojo.",
      "Connect Roblox_Studio MCP in your agent client."
    ],
    "argumentHint": "\"My First Game\" [--slug my-first-game] [--output-root ../studio-games] [--template starter] [--skip-git-init]",
    "promptPreamble": ""
  },
  {
    "name": "new-place",
    "command": "/new-place",
    "title": "/new-place",
    "description": "Add a new place spec and wire it into the project manifest.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "\"Day 2 Factory\" [--role gameplay] [--teleport-targets hub]",
    "promptPreamble": ""
  },
  {
    "name": "add-place",
    "command": "/add-place",
    "title": "/add-place",
    "description": "Add a new place spec and wire it into the project manifest.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "\"Day 2 Factory\" [--role gameplay] [--teleport-targets hub]",
    "promptPreamble": ""
  },
  {
    "name": "persistence-proof",
    "command": "/persistence-proof",
    "title": "/persistence-proof",
    "description": "Prepare the persistence validation reports and build artifacts.",
    "scope": "project-root",
    "manualSteps": [
      "Open the built .rbxl in Studio.",
      "Follow the persistence proof runbook."
    ],
    "argumentHint": "",
    "promptPreamble": ""
  },
  {
    "name": "runtime",
    "command": "/runtime",
    "title": "/runtime",
    "description": "Prepare the runtime checklist and build artifacts for Studio validation.",
    "scope": "project-root",
    "manualSteps": [
      "Open the built .rbxl in Studio.",
      "Follow the generated runtime checklist with MCP connected."
    ],
    "argumentHint": "",
    "promptPreamble": ""
  },
  {
    "name": "serve",
    "command": "/serve",
    "title": "/serve",
    "description": "Start live sync so Studio picks up generated and override changes.",
    "scope": "project-root",
    "manualSteps": [
      "Connect the Rojo plugin in Roblox Studio."
    ],
    "argumentHint": "",
    "promptPreamble": ""
  },
  {
    "name": "setup",
    "command": "/setup",
    "title": "/setup",
    "description": "Rebuild and validate the current project so it is ready for Studio.",
    "scope": "project-root",
    "manualSteps": [
      "Open the built .rbxl in Roblox Studio.",
      "Connect Rojo.",
      "Connect Roblox_Studio MCP."
    ],
    "argumentHint": "",
    "promptPreamble": ""
  },
  {
    "name": "test",
    "command": "/test",
    "title": "/test",
    "description": "Validate the current project and build a fresh place file.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "",
    "promptPreamble": ""
  },
  {
    "name": "run-tests",
    "command": "/run-tests",
    "title": "/run-tests",
    "description": "Validate the current project and build a fresh place file.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "",
    "promptPreamble": ""
  },
  {
    "name": "travel-proof",
    "command": "/travel-proof",
    "title": "/travel-proof",
    "description": "Prepare the multi-place travel validation reports and build artifacts.",
    "scope": "project-root",
    "manualSteps": [
      "Open the built .rbxl in Studio.",
      "Follow the travel proof runbook."
    ],
    "argumentHint": "",
    "promptPreamble": ""
  },
  {
    "name": "ui-add-daily-rewards",
    "command": "/ui-add-daily-rewards",
    "title": "/ui-add-daily-rewards",
    "description": "Add the built-in RobloxUI daily rewards prefab and immediately generate preview artifacts.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "[--theme simulator]",
    "promptPreamble": ""
  },
  {
    "name": "ui-add-hud",
    "command": "/ui-add-hud",
    "title": "/ui-add-hud",
    "description": "Add the built-in RobloxUI HUD prefab and immediately generate preview artifacts.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "[--theme simulator]",
    "promptPreamble": ""
  },
  {
    "name": "ui-add-inventory",
    "command": "/ui-add-inventory",
    "title": "/ui-add-inventory",
    "description": "Add the built-in RobloxUI inventory prefab and immediately generate preview artifacts.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "[--theme simulator] [--prompt \"weapon loadout with rarity tags\"]",
    "promptPreamble": ""
  },
  {
    "name": "ui-add-leaderboard",
    "command": "/ui-add-leaderboard",
    "title": "/ui-add-leaderboard",
    "description": "Add the built-in RobloxUI leaderboard prefab and immediately generate preview artifacts.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "[--theme simulator] [--prompt \"top players by kills\"]",
    "promptPreamble": ""
  },
  {
    "name": "ui-add-popup",
    "command": "/ui-add-popup",
    "title": "/ui-add-popup",
    "description": "Add the built-in RobloxUI popup prefab and immediately generate preview artifacts.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "[--theme simulator] [--prompt \"confirm purchase\"]",
    "promptPreamble": ""
  },
  {
    "name": "ui-add-quest-log",
    "command": "/ui-add-quest-log",
    "title": "/ui-add-quest-log",
    "description": "Add the built-in RobloxUI quest log prefab and immediately generate preview artifacts.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "[--theme simulator]",
    "promptPreamble": ""
  },
  {
    "name": "ui-add-settings",
    "command": "/ui-add-settings",
    "title": "/ui-add-settings",
    "description": "Add the built-in RobloxUI settings prefab and immediately generate preview artifacts.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "[--theme simulator]",
    "promptPreamble": ""
  },
  {
    "name": "ui-add-shop",
    "command": "/ui-add-shop",
    "title": "/ui-add-shop",
    "description": "Add the built-in RobloxUI shop prefab and immediately generate preview artifacts.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "[--theme simulator] [--prompt \"premium pet shop\"]",
    "promptPreamble": ""
  },
  {
    "name": "ui-add-upgrade-menu",
    "command": "/ui-add-upgrade-menu",
    "title": "/ui-add-upgrade-menu",
    "description": "Add the built-in RobloxUI upgrade menu prefab and immediately generate preview artifacts.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "[--theme simulator]",
    "promptPreamble": ""
  },
  {
    "name": "ui-preview",
    "command": "/ui-preview",
    "title": "/ui-preview",
    "description": "Render a fast static preview artifact for the current RobloxUI screen.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "[Screen.Shop]",
    "promptPreamble": ""
  },
  {
    "name": "ui",
    "command": "/ui",
    "title": "/ui",
    "description": "Validate and rebuild canonical Roblox UI specs from supported prefab workflows.",
    "scope": "project-root",
    "manualSteps": [],
    "argumentHint": "[validate] [build]",
    "promptPreamble": ""
  },
  {
    "name": "upgrade-project",
    "command": "/upgrade-project",
    "title": "/upgrade-project",
    "description": "Refresh a game repo to a newer Bloxkit snapshot and write upgrade reports before gameplay validation.",
    "scope": "repo-root",
    "manualSteps": [
      "Review reports/upgrade-plan.md.",
      "Review reports/upgrade-diff-summary.md.",
      "Re-run /setup, /test, and /runtime after the upgrade."
    ],
    "argumentHint": "[--source-repo ../bloxkit-ai]",
    "promptPreamble": ""
  }
];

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
      const argumentSuffix = rawArguments ? ` ${rawArguments}` : "";
      const manualSteps = workflow.manualSteps.length > 0
        ? workflow.manualSteps.map((step) => `- ${step}`).join("\n")
        : "- Follow the command output for the remaining manual steps.";
      const promptPreamble = workflow.promptPreamble ? `${workflow.promptPreamble} ` : "";

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text:
                `${promptPreamble}Run node toolkit-v2/scripts/command-runner.mjs ${workflow.command}${argumentSuffix} from the ${workflow.scope === "repo-root" ? "bloxkit-ai repo root" : "current Bloxkit project root"}. Do not substitute lower-level scripts unless the shared workflow fails. After it finishes, summarize the key artifacts and remaining manual Studio/MCP steps.\n\nManual follow-up:\n${manualSteps}`
            }
          }
        ]
      };
    }
  );
}

const transport = new StdioServerTransport();
await server.connect(transport);
