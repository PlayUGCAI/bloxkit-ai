#!/usr/bin/env node

import path from "node:path";

import { ensureDir, knowledgeRoot, writeJson } from "./shared.mjs";

const snapshotDir = path.join(knowledgeRoot, "snapshots");

const sources = [
  { id: "studio-mcp", type: "creator-doc", url: "https://create.roblox.com/docs/studio/mcp" },
  {
    id: "studiotestservice",
    type: "creator-doc",
    url: "https://create.roblox.com/docs/reference/engine/classes/StudioTestService"
  },
  {
    id: "input-action-system",
    type: "creator-doc",
    url: "https://create.roblox.com/docs/input/input-action-system"
  },
  { id: "ui-styling", type: "creator-doc", url: "https://create.roblox.com/docs/ui/styling" },
  {
    id: "creator-store-queries",
    type: "creator-doc",
    url: "https://create.roblox.com/docs/projects/assets/api"
  },
  {
    id: "reflectionservice",
    type: "creator-doc",
    url: "https://create.roblox.com/docs/reference/engine/classes/ReflectionService"
  },
  {
    id: "studio-rust-mcp-server-readme",
    type: "raw-text",
    url: "https://raw.githubusercontent.com/Roblox/studio-rust-mcp-server/main/README.md"
  }
];

function extractNextData(html) {
  const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/);
  if (!match) {
    throw new Error("Could not find __NEXT_DATA__ payload.");
  }
  return JSON.parse(match[1]);
}

function extractCreatorSnapshot(data, source) {
  const pageData = data?.props?.pageProps?.data;
  if (!pageData) {
    throw new Error(`No page data found for ${source.url}`);
  }

  const snapshot = {
    id: source.id,
    url: source.url,
    fetchedAt: new Date().toISOString()
  };

  if (pageData.apiReference) {
    snapshot.kind = "api-reference";
    snapshot.title = pageData.apiReference.name;
    snapshot.summary = pageData.apiReference.summary?.trim() ?? "";
    snapshot.description = pageData.apiReference.description?.trim() ?? "";
    snapshot.methods = (pageData.apiReference.methods ?? []).map((method) => ({
      name: method.name,
      description: method.description?.trim() ?? ""
    }));
    return snapshot;
  }

  snapshot.kind = "doc";
  snapshot.title = pageData.title;
  snapshot.summary = pageData.description ?? "";

  const content = pageData.content ?? "";
  const candidateTools = [
    "script_read",
    "multi_edit",
    "script_search",
    "script_grep",
    "search_game_tree",
    "inspect_instance",
    "execute_luau",
    "start_stop_play",
    "console_output",
    "character_navigation",
    "keyboard_input",
    "mouse_input",
    "list_roblox_studios",
    "set_active_studio"
  ];

  snapshot.detectedTools = candidateTools.filter((toolName) => content.includes(toolName));
  return snapshot;
}

function extractRawTextSnapshot(text, source) {
  return {
    id: source.id,
    kind: "raw-text",
    url: source.url,
    fetchedAt: new Date().toISOString(),
    importantNote:
      text.includes("This MCP Server is no longer being actively updated")
        ? "Legacy reference implementation is no longer the primary Roblox MCP path."
        : "",
    excerpt: text.slice(0, 1200)
  };
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "bloxkit-ai-v2-knowledge-sync"
    }
  });

  if (!response.ok) {
    throw new Error(`Request failed for ${url}: ${response.status} ${response.statusText}`);
  }

  return response.text();
}

await ensureDir(snapshotDir);

const index = [];
for (const source of sources) {
  const text = await fetchText(source.url);
  const snapshot =
    source.type === "raw-text"
      ? extractRawTextSnapshot(text, source)
      : extractCreatorSnapshot(extractNextData(text), source);

  const fileName = `${source.id}.json`;
  await writeJson(path.join(snapshotDir, fileName), snapshot);
  index.push({
    id: source.id,
    file: `snapshots/${fileName}`,
    url: source.url,
    kind: snapshot.kind,
    fetchedAt: snapshot.fetchedAt
  });
}

await writeJson(path.join(knowledgeRoot, "index.json"), {
  updatedAt: new Date().toISOString(),
  sources: index
});

console.log(`Synced ${index.length} Roblox knowledge snapshots to ${snapshotDir}`);
