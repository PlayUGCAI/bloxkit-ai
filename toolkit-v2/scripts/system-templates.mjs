import { toLuau, uniqueSorted } from "./shared.mjs";

export const SYSTEM_BUNDLES = {
  ui: {
    clientModules: ["UiRuntimeController"],
    sharedModules: ["UiTheme", "UiSchemaRegistry", "UiComponentMapRegistry", "UiRuntimeSnapshot"]
  },
  data_persistence: {
    serverModules: ["PersistenceService"],
    sharedModules: ["ProfileSchema", "ProfileDefaults", "ProfileMigrations"]
  },
  place_management: {
    serverModules: ["PlaceRuntimeService"],
    sharedModules: ["PlaceRuntimeConfig"]
  },
  teleportation: {
    serverModules: ["TravelService"],
    sharedModules: ["TravelManifest"],
    remotes: [
      { name: "TravelStatusChanged", type: "RemoteEvent", owner: "server", authority: "server" }
    ]
  },
  zones: {
    serverModules: ["ZoneService"],
    sharedModules: ["ZoneManifest"],
    remotes: [
      { name: "ZoneChanged", type: "RemoteEvent", owner: "server", authority: "server" }
    ]
  },
  inventory: {
    serverModules: ["InventoryService"],
    sharedModules: ["InventoryState", "EquipmentState"],
    remotes: [
      { name: "InventoryUpdated", type: "RemoteEvent", owner: "server", authority: "server" }
    ]
  },
  equipment: {
    serverModules: ["EquipmentService"],
    sharedModules: ["EquipmentState"],
    remotes: [
      { name: "EquipmentUpdated", type: "RemoteEvent", owner: "server", authority: "server" }
    ]
  },
  leaderboards: {
    serverModules: ["LeaderstatsService"],
    sharedModules: ["StatDefinitions"]
  },
  input: {
    clientModules: ["InputContextController"],
    sharedModules: ["InputActions"]
  },
  audio: {
    serverModules: ["AudioService"],
    sharedModules: ["AudioPolicy"],
    remotes: [
      { name: "AudioRequested", type: "RemoteEvent", owner: "server", authority: "server" }
    ]
  },
  proximity: {
    serverModules: ["InteractionService"],
    sharedModules: ["InteractionRules"]
  },
  profiling: {
    serverModules: ["ProfilingService"],
    sharedModules: ["PerformanceBudget"]
  },
  spawning: {
    serverModules: ["SpawnService"],
    sharedModules: ["SpawnTables"]
  },
  npc_ai: {
    serverModules: ["NpcDirector"],
    sharedModules: ["NpcBehaviors"]
  }
};

export function collectSystemBundleModules(systemNames) {
  const serverModules = [];
  const clientModules = [];
  const sharedModules = [];

  for (const systemName of systemNames) {
    const bundle = SYSTEM_BUNDLES[systemName];
    if (!bundle) {
      continue;
    }
    serverModules.push(...(bundle.serverModules ?? []));
    clientModules.push(...(bundle.clientModules ?? []));
    sharedModules.push(...(bundle.sharedModules ?? []));
  }

  return {
    serverModules: uniqueSorted(serverModules),
    clientModules: uniqueSorted(clientModules),
    sharedModules: uniqueSorted(sharedModules)
  };
}

export function collectSystemBundleRemotes(systemNames) {
  const serialized = [];

  for (const systemName of systemNames) {
    const bundle = SYSTEM_BUNDLES[systemName];
    if (!bundle?.remotes) {
      continue;
    }
    for (const remote of bundle.remotes) {
      serialized.push(JSON.stringify(remote));
    }
  }

  return uniqueSorted(serialized).map((entry) => JSON.parse(entry));
}

export function attachSystemOwnership(ownershipMap, systemNames) {
  for (const systemName of systemNames) {
    const bundle = SYSTEM_BUNDLES[systemName];
    if (!bundle) {
      continue;
    }
    for (const moduleName of bundle.serverModules ?? []) {
      if (!ownershipMap.has(`server:${moduleName}`)) {
        ownershipMap.set(`server:${moduleName}`, `system:${systemName}`);
      }
    }
    for (const moduleName of bundle.clientModules ?? []) {
      if (!ownershipMap.has(`client:${moduleName}`)) {
        ownershipMap.set(`client:${moduleName}`, `system:${systemName}`);
      }
    }
    for (const moduleName of bundle.sharedModules ?? []) {
      if (!ownershipMap.has(`shared:${moduleName}`)) {
        ownershipMap.set(`shared:${moduleName}`, `system:${systemName}`);
      }
    }
  }
}

export function modulePriority(moduleName) {
  const priorities = [
    "ProjectManifest",
    "PlaceManifest",
    "RemoteManifest",
    "SystemCatalog",
    "ModuleIndex",
    "ProfileSchema",
    "ProfileDefaults",
    "ProfileMigrations",
    "PlaceRuntimeConfig",
    "TravelManifest",
    "ZoneManifest",
    "UiTheme",
    "UiSchemaRegistry",
    "UiComponentMapRegistry",
    "UiRuntimeSnapshot",
    "InputActions",
    "AudioPolicy",
    "InteractionRules",
    "PerformanceBudget",
    "PersistenceService",
    "PlaceRuntimeService",
    "TravelService",
    "ZoneService",
    "InventoryService",
    "EquipmentService",
    "LeaderstatsService",
    "AudioService",
    "InteractionService",
    "ProfilingService",
    "SpawnService",
    "NpcDirector",
    "InputContextController",
    "UiRuntimeController"
  ];

  const index = priorities.indexOf(moduleName);
  return index === -1 ? priorities.length + 1 : index;
}

export function sortModules(values) {
  return [...new Set(values)].sort((left, right) => {
    const priorityDelta = modulePriority(left) - modulePriority(right);
    if (priorityDelta !== 0) {
      return priorityDelta;
    }
    return left.localeCompare(right);
  });
}

export function buildBundledSharedModule(moduleName, context) {
  const { projectManifest, placeSpecs, uiThemes, uiComponentMaps, uiSpecs } = context;

  switch (moduleName) {
    case "ProfileSchema":
      return `--!strict
return {
  Name = "ProfileSchema",
  CurrentVersion = 3,
  Sections = {
    "meta",
    "progression",
    "inventory",
    "equipment",
    "stats",
    "settings",
    "places",
    "featureFlags"
  }
}
`;
    case "ProfileDefaults":
      return `--!strict
local ProfileDefaults = {}

local function clone(value)
  if type(value) ~= "table" then
    return value
  end

  local copy = {}
  for key, entry in pairs(value) do
    copy[key] = clone(entry)
  end
  return copy
end

local DEFAULT_PROFILE = {
  meta = {
    schemaVersion = 1,
    profileId = "unknown",
    userId = 0,
    createdAt = 0,
    updatedAt = 0,
    lastLoadAt = 0,
    lastSaveAt = 0,
    lastSaveReason = "never",
    lastLoadStatus = "defaulted",
    proofMarker = "",
    lastPersistenceMode = "memory_fallback"
  },
  progression = {
    tutorialComplete = false,
    checkpoints = {},
    unlockedPlaces = {}
  },
  inventory = {
    items = {},
    hotbar = {},
    capacity = 20
  },
  equipment = {
    slots = {}
  },
  stats = {
    sessionsJoined = 0,
    runsCompleted = 0,
    points = 0,
    keysCollectedLifetime = 0,
    deaths = 0,
    lastSessionDurationSeconds = 0
  },
  settings = {
    masterVolume = 1,
    musicVolume = 1,
    sfxVolume = 1,
    inputHints = true
  },
  places = {
    lastPlaceId = nil,
    lastTravelContext = nil
  },
  featureFlags = {}
}

function ProfileDefaults.CloneTemplate()
  return clone(DEFAULT_PROFILE)
end

function ProfileDefaults.Create(userId)
  local profile = clone(DEFAULT_PROFILE)
  local timestamp = os.time()
  profile.meta.userId = userId or 0
  profile.meta.profileId = string.format("player_%s", tostring(userId or "unknown"))
  profile.meta.createdAt = timestamp
  profile.meta.updatedAt = timestamp
  return profile
end

return ProfileDefaults
`;
    case "ProfileMigrations":
      return `--!strict
local ProfileSchema = require(script.Parent.ProfileSchema)
local ProfileDefaults = require(script.Parent.ProfileDefaults)

local ProfileMigrations = {}

local function clone(value)
  if type(value) ~= "table" then
    return value
  end

  local copy = {}
  for key, entry in pairs(value) do
    copy[key] = clone(entry)
  end
  return copy
end

local function mergeMissing(target, defaults)
  for key, value in pairs(defaults) do
    if target[key] == nil then
      target[key] = clone(value)
    elseif type(value) == "table" and type(target[key]) == "table" then
      mergeMissing(target[key], value)
    end
  end
end

function ProfileMigrations.Apply(rawProfile, userId)
  local working = type(rawProfile) == "table" and clone(rawProfile) or {}
  local currentVersion = working.meta and working.meta.schemaVersion or 0

  if currentVersion < 1 then
    working.progression = working.progression or {}
    working.progression.checkpoints = working.progression.checkpoints or {}
    working.inventory = working.inventory or {}
    working.inventory.items = working.inventory.items or {}
    currentVersion = 1
  end

  if currentVersion < 2 then
    working.progression = working.progression or {}
    working.progression.unlockedPlaces = working.progression.unlockedPlaces or {}
    working.inventory = working.inventory or {}
    working.inventory.hotbar = working.inventory.hotbar or {}
    working.inventory.capacity = working.inventory.capacity or 20
    working.stats = working.stats or {}
    working.stats.deaths = working.stats.deaths or 0
    working.stats.lastSessionDurationSeconds = working.stats.lastSessionDurationSeconds or 0
    working.settings = working.settings or {}
    working.settings.inputHints = working.settings.inputHints ~= false
    working.places = working.places or {}
    working.places.lastTravelContext = working.places.lastTravelContext or nil
    currentVersion = 2
  end

  if currentVersion < 3 then
    working.meta = working.meta or {}
    working.meta.lastLoadAt = working.meta.lastLoadAt or 0
    working.meta.lastSaveAt = working.meta.lastSaveAt or 0
    working.meta.lastLoadStatus = working.meta.lastLoadStatus or "defaulted"
    working.meta.proofMarker = working.meta.proofMarker or ""
    working.meta.lastPersistenceMode = working.meta.lastPersistenceMode or "memory_fallback"
    currentVersion = 3
  end

  local defaults = ProfileDefaults.Create(userId)
  mergeMissing(working, defaults)
  working.meta.schemaVersion = ProfileSchema.CurrentVersion
  working.meta.userId = userId or working.meta.userId or 0
  working.meta.updatedAt = os.time()
  return working
end

return ProfileMigrations
`;
    case "InventoryState":
      return `--!strict
local InventoryState = {}

local function clone(value)
  if type(value) ~= "table" then
    return value
  end

  local copy = {}
  for key, entry in pairs(value) do
    copy[key] = clone(entry)
  end
  return copy
end

function InventoryState.Clone(items)
  return clone(items or {})
end

function InventoryState.Count(items, itemId)
  local entry = items and items[itemId]
  return entry and entry.quantity or 0
end

function InventoryState.Has(items, itemId, quantity)
  return InventoryState.Count(items, itemId) >= (quantity or 1)
end

function InventoryState.Add(items, itemId, quantity, stackable)
  local nextItems = clone(items or {})
  local entry = nextItems[itemId]
  local amount = quantity or 1
  if not entry then
    nextItems[itemId] = {
      id = itemId,
      quantity = stackable == false and 1 or amount,
      stackable = stackable ~= false
    }
    return nextItems
  end

  entry.quantity = (entry.quantity or 0) + amount
  return nextItems
end

function InventoryState.Remove(items, itemId, quantity)
  local nextItems = clone(items or {})
  local entry = nextItems[itemId]
  if not entry then
    return nextItems
  end

  entry.quantity = math.max(0, (entry.quantity or 0) - (quantity or 1))
  if entry.quantity <= 0 then
    nextItems[itemId] = nil
  end
  return nextItems
end

function InventoryState.Normalize(items)
  local nextItems = {}
  for itemId, entry in pairs(items or {}) do
    local quantity = math.max(0, tonumber(entry.quantity) or 0)
    if quantity > 0 then
      nextItems[itemId] = {
        id = entry.id or itemId,
        quantity = quantity,
        stackable = entry.stackable ~= false
      }
    end
  end
  return nextItems
end

function InventoryState.SetHotbarSlot(hotbar, slotIndex, itemId)
  local nextHotbar = clone(hotbar or {})
  nextHotbar[slotIndex] = itemId
  return nextHotbar
end

function InventoryState.ClearHotbarItem(hotbar, itemId)
  local nextHotbar = clone(hotbar or {})
  for slotIndex, entry in pairs(nextHotbar) do
    if entry == itemId then
      nextHotbar[slotIndex] = nil
    end
  end
  return nextHotbar
end

return InventoryState
`;
    case "EquipmentState":
      return `--!strict
local EquipmentState = {}

local function clone(value)
  if type(value) ~= "table" then
    return value
  end

  local copy = {}
  for key, entry in pairs(value) do
    copy[key] = clone(entry)
  end
  return copy
end

function EquipmentState.Clone(slots)
  return clone(slots or {})
end

function EquipmentState.Equip(slots, slotName, itemId)
  local nextSlots = clone(slots or {})
  nextSlots[slotName] = itemId
  return nextSlots
end

function EquipmentState.Unequip(slots, slotName)
  local nextSlots = clone(slots or {})
  nextSlots[slotName] = nil
  return nextSlots
end

function EquipmentState.GetEquippedItem(slots, slotName)
  return (slots or {})[slotName]
end

function EquipmentState.CanEquip(_slots, slotName, itemId)
  return slotName ~= nil and slotName ~= "" and itemId ~= nil and itemId ~= ""
end

function EquipmentState.UnequipItem(slots, itemId)
  local nextSlots = clone(slots or {})
  for slotName, equippedItemId in pairs(nextSlots) do
    if equippedItemId == itemId then
      nextSlots[slotName] = nil
    end
  end
  return nextSlots
end

return EquipmentState
`;
    case "PlaceRuntimeConfig":
      return `--!strict
local ProjectManifest = require(script.Parent.Parent.Generated.ProjectManifest)
local PlaceManifest = require(script.Parent.Parent.Generated.PlaceManifest)

return {
  Name = "PlaceRuntimeConfig",
  DefaultPlace = ProjectManifest.defaultPlace,
  Places = PlaceManifest
}
`;
    case "TravelManifest":
      return `--!strict
return ${toLuau(
        placeSpecs.map((placeSpec) => ({
          id: placeSpec.id,
          role: placeSpec.role,
          name: placeSpec.name,
          travelLabel: placeSpec.travelLabel ?? placeSpec.name,
          publishedPlaceId: placeSpec.publishedPlaceId ?? null,
          publishedTravelEnabled: placeSpec.publishedTravelEnabled ?? false,
          localTravelEnabled: placeSpec.localTravelEnabled ?? true,
          arrivalContextDefaults: placeSpec.arrivalContextDefaults ?? {},
          tags: placeSpec.tags ?? [],
          teleportTargets: placeSpec.teleportTargets
        }))
      )}
`;
    case "ZoneManifest":
      return `--!strict
return ${toLuau(
        placeSpecs.map((placeSpec) => ({
          id: placeSpec.id,
          role: placeSpec.role
        }))
      )}
`;
    case "UiTheme":
      {
        const preferredThemeId = [...(uiSpecs ?? [])]
          .reverse()
          .find((screen) => typeof screen?.themeRef === "string" && screen.themeRef.length > 0 && screen.themeRef !== "default_dark")?.themeRef
          ?? [...(uiSpecs ?? [])]
            .reverse()
            .find((screen) => typeof screen?.themeRef === "string" && screen.themeRef.length > 0)?.themeRef;
        const activeTheme = uiThemes?.find((theme) => theme.id === preferredThemeId)
          ?? uiThemes?.find((theme) => theme.id !== "default_dark")
          ?? uiThemes?.[uiThemes.length - 1]
          ?? {
          id: "default_dark",
          name: "Default Dark",
          tokens: {
            colors: {
              background: [14, 18, 28],
              surface: [25, 30, 43],
              accent: [91, 167, 255],
              text: [242, 240, 231],
              muted: [160, 170, 190],
              danger: [226, 71, 87],
              success: [116, 196, 118]
            },
            numbers: {
              padding: 14,
              cornerRadius: 12
            }
          }
        };
        const colorTokens = activeTheme.tokens?.colors ?? {};
        const background = colorTokens.background ?? [14, 18, 28];
        const surface = colorTokens.surface ?? colorTokens["surface.panel"] ?? [25, 30, 43];
        const accent = colorTokens.accent ?? colorTokens["accent.primary"] ?? [91, 167, 255];
        const text = colorTokens.text ?? colorTokens["text.primary"] ?? [242, 240, 231];
        const muted = colorTokens.muted ?? colorTokens["text.secondary"] ?? [160, 170, 190];
        const danger = colorTokens.danger ?? colorTokens["accent.danger"] ?? [226, 71, 87];
        const success = colorTokens.success ?? [116, 196, 118];
        const mergedColors = {
          background,
          surface,
          accent,
          text,
          muted,
          danger,
          success,
          ...colorTokens
        };
        const colorAssignments = Object.entries(mergedColors)
          .filter(([, value]) => Array.isArray(value) && value.length >= 3)
          .map(([tokenName, value]) => {
            const key = /^[A-Za-z_][A-Za-z0-9_]*$/.test(tokenName) ? tokenName : `[${JSON.stringify(tokenName)}]`;
            return `    ${key} = Color3.fromRGB(${value[0]}, ${value[1]}, ${value[2]})`;
          })
          .join(",\n");
        return `--!strict
return {
  Name = "UiTheme",
  ThemeId = ${toLuau(activeTheme.id)},
  ThemeName = ${toLuau(activeTheme.name)},
  Tokens = ${toLuau(activeTheme.tokens ?? {})},
  Colors = {
${colorAssignments}
  },
  CornerRadius = UDim.new(0, ${(activeTheme.tokens?.numbers?.cornerRadius ?? 12)}),
  Padding = ${(activeTheme.tokens?.numbers?.padding ?? 14)}
}
`;
      }
    case "UiSchemaRegistry":
      return `--!strict
return {
  version = "1.1",
  themes = ${toLuau(uiThemes ?? [])},
  componentMaps = ${toLuau(uiComponentMaps ?? [])},
  screens = ${toLuau(uiSpecs)}
}
`;
    case "UiComponentMapRegistry":
      return `--!strict
return ${toLuau(uiComponentMaps ?? [])}
`;
    case "UiRuntimeSnapshot":
      return `--!strict
local Players = game:GetService("Players")

local UiRuntimeSnapshot = {
  Name = "UiRuntimeSnapshot"
}

local function getRelativePath(root, instance)
  local segments = {}
  local current = instance
  while current and current ~= root do
    table.insert(segments, 1, current.Name)
    current = current.Parent
  end
  return table.concat(segments, "/")
end

local function collectTexts(instance)
  local summary = {}
  for _, descendant in ipairs(instance:GetDescendants()) do
    local path = getRelativePath(instance, descendant)
    if descendant:IsA("TextLabel") or descendant:IsA("TextButton") then
      summary[path] = {
        name = descendant.Name,
        text = descendant.Text,
        visible = descendant.Visible,
        className = descendant.ClassName
      }
    elseif descendant:IsA("Frame") and descendant.Name == "Fill" then
      summary[getRelativePath(instance, descendant.Parent) .. "/Fill"] = {
        name = descendant.Name,
        xScale = descendant.Size.X.Scale,
        yScale = descendant.Size.Y.Scale
      }
    elseif descendant:IsA("Frame") or descendant:IsA("ScrollingFrame") then
      if string.sub(descendant.Name, 1, 9) == "Dynamic__" then
        summary[path] = {
          name = descendant.Name,
          visible = descendant.Visible,
          className = descendant.ClassName,
          childCount = #descendant:GetChildren()
        }
      end
    end
  end
  return summary
end

function UiRuntimeSnapshot.Capture(screenName)
  local player = Players.LocalPlayer
  local playerGui = player and (player:FindFirstChildOfClass("PlayerGui") or player:FindFirstChild("PlayerGui"))
  if not playerGui then
    return {
      screens = {}
    }
  end

  local results = {
    screens = {}
  }

  for _, child in ipairs(playerGui:GetChildren()) do
    if child:IsA("ScreenGui") and (not screenName or child.Name == screenName) then
      results.screens[child.Name] = {
        enabled = child.Enabled,
        resetOnSpawn = child.ResetOnSpawn,
        descendants = collectTexts(child)
      }
    end
  end

  return results
end

return UiRuntimeSnapshot
`;
    case "InputActions":
      return `--!strict
return {
  Name = "InputActions",
  DefaultContext = "gameplay",
  Contexts = {
    gameplay = { "Interact", "Inventory" },
    menu = { "MenuBack" },
    disabled = {}
  },
  Actions = {
    Interact = {
      bindings = { Enum.KeyCode.E, Enum.KeyCode.ButtonX },
      contexts = { "gameplay" }
    },
    Inventory = {
      bindings = { Enum.KeyCode.Tab, Enum.KeyCode.DPadUp },
      contexts = { "gameplay" }
    },
    MenuBack = {
      bindings = { Enum.KeyCode.Escape, Enum.KeyCode.ButtonB },
      contexts = { "menu" }
    }
  }
}
`;
    case "AudioPolicy":
      return `--!strict
return {
  Name = "AudioPolicy",
  Channels = {
    ui = { owner = "client", defaultVolume = 0.7, requiresRemote = true, maxInstances = 4 },
    world_sfx = { owner = "server", defaultVolume = 0.85, requiresRemote = false, maxInstances = 12 },
    music = { owner = "client", defaultVolume = 0.5, requiresRemote = true, maxInstances = 1 },
    ambient = { owner = "server", defaultVolume = 0.4, requiresRemote = false, maxInstances = 2 }
  }
}
`;
    case "InteractionRules":
      return `--!strict
return {
  Name = "InteractionRules",
  DefaultPromptDistance = 10,
  DefaultHoldDuration = 0.25,
  CooldownSeconds = 0.25,
  RequiresServerValidation = true
}
`;
    case "PerformanceBudget":
      return `--!strict
return {
  Name = "PerformanceBudget",
  StartupWarningSeconds = 2.5,
  RuntimeWarningMs = 16.7,
  LongTaskWarningSeconds = 0.1,
  MaxDiagnostics = 50
}
`;
    case "SpawnTables":
      return `--!strict
return {
  Name = "SpawnTables",
  Tables = {}
}
`;
    case "NpcBehaviors":
      return `--!strict
return {
  Name = "NpcBehaviors",
  Behaviors = {
    idle = "idle",
    patrol = "patrol",
    investigate = "investigate",
    chase = "chase",
    ["return"] = "return"
  }
}
`;
    case "StatDefinitions":
      return `--!strict
return {
  Name = "StatDefinitions",
  DefaultLeaderboardStats = {
    { key = "points", label = "Points" },
    { key = "runsCompleted", label = "Runs" },
    { key = "keysCollectedLifetime", label = "Keys" }
  }
}
`;
    default:
      return null;
  }
}

export function buildBundledServerModule(moduleName, _context) {
  switch (moduleName) {
    case "PersistenceService":
      return `--!strict
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local ProfileDefaults = require(ReplicatedStorage.Shared.Modules.ProfileDefaults)
local ProfileMigrations = require(ReplicatedStorage.Shared.Modules.ProfileMigrations)

local PersistenceService = {
  Name = "PersistenceService",
  FeatureId = "system:data_persistence"
}

local STATE = {
  store = nil,
  mode = "memory_fallback",
  profiles = {},
  dirty = {},
  diagnostics = {},
  listeners = {},
  sessionStartedAt = {},
  lastSaveAt = 0,
  lastSaveReason = "never"
}

local function clone(value)
  if type(value) ~= "table" then
    return value
  end

  local copy = {}
  for key, entry in pairs(value) do
    copy[key] = clone(entry)
  end
  return copy
end

local function keyForUser(userId)
  local prefix = RunService:IsStudio() and "studio" or "live"
  return string.format("%s_player_%d", prefix, userId)
end

local function publishMode()
  ReplicatedStorage:SetAttribute("BloxkitPersistenceMode", STATE.mode)
  ReplicatedStorage:SetAttribute("BloxkitPersistenceDiagnosticsCount", #STATE.diagnostics)
  ReplicatedStorage:SetAttribute("BloxkitPersistenceStoreReady", STATE.store ~= nil)
  ReplicatedStorage:SetAttribute("BloxkitPersistenceLastSaveAt", STATE.lastSaveAt)
  ReplicatedStorage:SetAttribute("BloxkitPersistenceLastSaveReason", STATE.lastSaveReason)
end

local function recordDiagnostic(kind, message)
  table.insert(STATE.diagnostics, {
    kind = kind,
    message = message,
    at = os.time()
  })
  publishMode()
end

local function notifyProfileChanged(player)
  local profile = STATE.profiles[player.UserId]
  if not profile then
    return
  end

  for _, callback in pairs(STATE.listeners) do
    callback(player, clone(profile))
  end
end

local function ensureStore()
  if STATE.store or STATE.mode == "memory_fallback" and #STATE.diagnostics > 0 then
    return
  end

  local success, store = pcall(function()
    return DataStoreService:GetDataStore("BloxkitAIv2Profiles")
  end)

  if success and store then
    STATE.store = store
    STATE.mode = RunService:IsStudio() and "studio_datastore" or "live_datastore"
  else
    STATE.mode = "memory_fallback"
    recordDiagnostic("persistence_store_unavailable", tostring(store))
  end
  publishMode()
end

local function saveProfile(player, reason)
  local profile = STATE.profiles[player.UserId]
  if not profile then
    return false
  end

  profile.meta.updatedAt = os.time()
  profile.meta.lastSaveAt = profile.meta.updatedAt
  profile.meta.lastSaveReason = reason or "manual"
  profile.meta.lastPersistenceMode = STATE.mode
  STATE.lastSaveAt = profile.meta.lastSaveAt
  STATE.lastSaveReason = profile.meta.lastSaveReason
  STATE.dirty[player.UserId] = nil

  if not STATE.store then
    publishMode()
    return true
  end

  local success, result = pcall(function()
    STATE.store:SetAsync(keyForUser(player.UserId), profile)
  end)

  if not success then
    recordDiagnostic("persistence_save_failed", tostring(result))
    STATE.dirty[player.UserId] = true
    return false
  end
  publishMode()

  return true
end

local function loadProfile(player)
  ensureStore()
  local rawProfile = nil

  if STATE.store then
    local success, result = pcall(function()
      return STATE.store:GetAsync(keyForUser(player.UserId))
    end)

    if success then
      rawProfile = result
    else
      recordDiagnostic("persistence_load_failed", tostring(result))
    end
  end

  local profile = ProfileMigrations.Apply(rawProfile, player.UserId)
  profile.stats.sessionsJoined = (profile.stats.sessionsJoined or 0) + 1
  profile.meta.updatedAt = os.time()
  profile.meta.lastLoadAt = profile.meta.updatedAt
  profile.meta.lastLoadStatus = rawProfile and "loaded" or "defaulted"
  profile.meta.lastPersistenceMode = STATE.mode
  STATE.profiles[player.UserId] = profile
  STATE.dirty[player.UserId] = true
  STATE.sessionStartedAt[player.UserId] = os.clock()
  notifyProfileChanged(player)
  return profile
end

function PersistenceService.GetMode()
  return STATE.mode
end

function PersistenceService.GetDiagnostics()
  return clone(STATE.diagnostics)
end

function PersistenceService.GetDebugState()
  local profiles = {}
  for userId, profile in pairs(STATE.profiles) do
    profiles[tostring(userId)] = {
      profileId = profile.meta and profile.meta.profileId or "unknown",
      proofMarker = profile.meta and profile.meta.proofMarker or "",
      updatedAt = profile.meta and profile.meta.updatedAt or 0,
      lastLoadAt = profile.meta and profile.meta.lastLoadAt or 0,
      lastSaveAt = profile.meta and profile.meta.lastSaveAt or 0,
      lastSaveReason = profile.meta and profile.meta.lastSaveReason or "never"
    }
  end

  return {
    mode = STATE.mode,
    diagnostics = clone(STATE.diagnostics),
    diagnosticsCount = #STATE.diagnostics,
    storeReady = STATE.store ~= nil,
    lastSaveAt = STATE.lastSaveAt,
    lastSaveReason = STATE.lastSaveReason,
    dirtyUsers = clone(STATE.dirty),
    profiles = profiles
  }
end

function PersistenceService.Subscribe(name, callback)
  STATE.listeners[name] = callback
end

function PersistenceService.Unsubscribe(name)
  STATE.listeners[name] = nil
end

function PersistenceService.GetProfile(player)
  return STATE.profiles[player.UserId]
end

function PersistenceService.GetPublicProfile(player)
  local profile = STATE.profiles[player.UserId]
  return profile and clone(profile) or nil
end

function PersistenceService.GetProofMarker(player)
  local profile = STATE.profiles[player.UserId]
  if not profile or not profile.meta then
    return ""
  end
  return profile.meta.proofMarker or ""
end

function PersistenceService.SetProofMarker(player, marker)
  local value = tostring(marker or "")
  PersistenceService.UpdateProfile(player, function(profile)
    profile.meta.proofMarker = value
    profile.meta.lastPersistenceMode = STATE.mode
  end)
  return value
end

function PersistenceService.UpdateProfile(player, mutator)
  local profile = STATE.profiles[player.UserId]
  if not profile then
    profile = loadProfile(player)
  end

  if type(mutator) == "function" then
    mutator(profile)
  end
  profile.meta.updatedAt = os.time()
  STATE.dirty[player.UserId] = true
  notifyProfileChanged(player)
  return profile
end

function PersistenceService.MarkDirty(player)
  STATE.dirty[player.UserId] = true
end

function PersistenceService.SaveProfile(player, reason)
  return saveProfile(player, reason)
end

function PersistenceService.FlushAll(reason)
  for _, player in ipairs(Players:GetPlayers()) do
    saveProfile(player, reason or "flush_all")
  end
end

function PersistenceService.Initialize(_context)
  ensureStore()
  publishMode()

  for _, player in ipairs(Players:GetPlayers()) do
    loadProfile(player)
  end

  Players.PlayerAdded:Connect(function(player)
    loadProfile(player)
  end)

  Players.PlayerRemoving:Connect(function(player)
    local startedAt = STATE.sessionStartedAt[player.UserId]
    if startedAt then
      local elapsed = math.max(0, math.floor(os.clock() - startedAt))
      local profile = STATE.profiles[player.UserId]
      if profile then
        profile.stats.lastSessionDurationSeconds = elapsed
      end
    end
    saveProfile(player, "player_removing")
    STATE.profiles[player.UserId] = nil
    STATE.dirty[player.UserId] = nil
    STATE.sessionStartedAt[player.UserId] = nil
  end)

  game:BindToClose(function()
    PersistenceService.FlushAll("bind_to_close")
  end)
end

function PersistenceService.Start(_context)
  task.spawn(function()
    while task.wait(30) do
      for _, player in ipairs(Players:GetPlayers()) do
        if STATE.dirty[player.UserId] then
          saveProfile(player, "autosave")
        end
      end
    end
  end)
end

return PersistenceService
`;
    case "InventoryService":
      return `--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local InventoryState = require(ReplicatedStorage.Shared.Modules.InventoryState)
local PersistenceService = require(script.Parent.PersistenceService)

local InventoryService = {
  Name = "InventoryService",
  FeatureId = "system:inventory"
}

local function inventoryRemote()
  local remotes = ReplicatedStorage:FindFirstChild("Remotes")
  return remotes and remotes:FindFirstChild("InventoryUpdated")
end

function InventoryService.GetInventory(player)
  local profile = PersistenceService.GetProfile(player)
  if not profile then
    return {
      items = {},
      hotbar = {},
      capacity = 0
    }
  end
  return {
    items = InventoryState.Normalize(profile.inventory.items or {}),
    hotbar = profile.inventory.hotbar or {},
    capacity = profile.inventory.capacity or 20
  }
end

function InventoryService.SyncPlayer(player)
  local remote = inventoryRemote()
  if remote then
    remote:FireClient(player, InventoryService.GetInventory(player))
  end
end

function InventoryService.HasItem(player, itemId, quantity)
  local payload = InventoryService.GetInventory(player)
  return InventoryState.Has(payload.items, itemId, quantity)
end

function InventoryService.AddItem(player, itemId, quantity, stackable)
  PersistenceService.UpdateProfile(player, function(profile)
    profile.inventory.items = InventoryState.Normalize(
      InventoryState.Add(profile.inventory.items, itemId, quantity, stackable)
    )
  end)
  InventoryService.SyncPlayer(player)
end

function InventoryService.RemoveItem(player, itemId, quantity)
  PersistenceService.UpdateProfile(player, function(profile)
    profile.inventory.items = InventoryState.Normalize(
      InventoryState.Remove(profile.inventory.items, itemId, quantity)
    )
    profile.inventory.hotbar = InventoryState.ClearHotbarItem(profile.inventory.hotbar, itemId)
  end)
  InventoryService.SyncPlayer(player)
end

function InventoryService.SetHotbarSlot(player, slotIndex, itemId)
  PersistenceService.UpdateProfile(player, function(profile)
    profile.inventory.hotbar = InventoryState.SetHotbarSlot(profile.inventory.hotbar, slotIndex, itemId)
  end)
  InventoryService.SyncPlayer(player)
end

function InventoryService.Initialize(_context)
  PersistenceService.Subscribe("InventoryService", function(player)
    InventoryService.SyncPlayer(player)
  end)
end

function InventoryService.Start(_context)
  for _, player in ipairs(game:GetService("Players"):GetPlayers()) do
    InventoryService.SyncPlayer(player)
  end
end

return InventoryService
`;
    case "EquipmentService":
      return `--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local EquipmentState = require(ReplicatedStorage.Shared.Modules.EquipmentState)
local InventoryState = require(ReplicatedStorage.Shared.Modules.InventoryState)
local PersistenceService = require(script.Parent.PersistenceService)

local EquipmentService = {
  Name = "EquipmentService",
  FeatureId = "system:equipment"
}

local function equipmentRemote()
  local remotes = ReplicatedStorage:FindFirstChild("Remotes")
  return remotes and remotes:FindFirstChild("EquipmentUpdated")
end

function EquipmentService.GetEquipment(player)
  local profile = PersistenceService.GetProfile(player)
  if not profile then
    return {}
  end
  return EquipmentState.Clone(profile.equipment.slots or {})
end

function EquipmentService.SyncPlayer(player)
  local remote = equipmentRemote()
  if remote then
    remote:FireClient(player, {
      slots = EquipmentService.GetEquipment(player)
    })
  end
end

function EquipmentService.Equip(player, slotName, itemId)
  local profile = PersistenceService.GetProfile(player)
  if not profile or not InventoryState.Has(profile.inventory.items, itemId, 1) then
    return false
  end

  if not EquipmentState.CanEquip(profile.equipment.slots, slotName, itemId) then
    return false
  end

  PersistenceService.UpdateProfile(player, function(profile)
    profile.equipment.slots = EquipmentState.Equip(profile.equipment.slots, slotName, itemId)
  end)
  EquipmentService.SyncPlayer(player)
  return true
end

function EquipmentService.Unequip(player, slotName)
  PersistenceService.UpdateProfile(player, function(profile)
    profile.equipment.slots = EquipmentState.Unequip(profile.equipment.slots, slotName)
  end)
  EquipmentService.SyncPlayer(player)
end

function EquipmentService.Initialize(_context)
  PersistenceService.Subscribe("EquipmentService", function(player)
    local profile = PersistenceService.GetProfile(player)
    if not profile then
      return
    end

    local nextSlots = EquipmentState.Clone(profile.equipment.slots or {})
    local changed = false

    for slotName, equippedItemId in pairs(nextSlots) do
      if not InventoryState.Has(profile.inventory.items, equippedItemId, 1) then
        nextSlots = EquipmentState.Unequip(nextSlots, slotName)
        changed = true
      end
    end

    if changed then
      PersistenceService.UpdateProfile(player, function(liveProfile)
        liveProfile.equipment.slots = nextSlots
      end)
      return
    end

    EquipmentService.SyncPlayer(player)
  end)
end

function EquipmentService.Start(_context)
  for _, player in ipairs(game:GetService("Players"):GetPlayers()) do
    EquipmentService.SyncPlayer(player)
  end
end

return EquipmentService
`;
    case "LeaderstatsService":
      return `--!strict
local Players = game:GetService("Players")

local PersistenceService = require(script.Parent.PersistenceService)
local StatDefinitions = require(game:GetService("ReplicatedStorage").Shared.Modules.StatDefinitions)

local LeaderstatsService = {
  Name = "LeaderstatsService",
  FeatureId = "system:leaderboards"
}

local function syncPlayer(player)
  local profile = PersistenceService.GetProfile(player)
  if not profile then
    return
  end

  local folder = player:FindFirstChild("leaderstats")
  if not folder then
    folder = Instance.new("Folder")
    folder.Name = "leaderstats"
    folder.Parent = player
  end

  for _, statDefinition in ipairs(StatDefinitions.DefaultLeaderboardStats) do
    local value = folder:FindFirstChild(statDefinition.label)
    if not value then
      value = Instance.new("IntValue")
      value.Name = statDefinition.label
      value.Parent = folder
    end
    value.Value = profile.stats[statDefinition.key] or 0
  end
end

function LeaderstatsService.Initialize(_context)
  PersistenceService.Subscribe("LeaderstatsService", function(player)
    syncPlayer(player)
  end)

  Players.PlayerAdded:Connect(function(player)
    task.defer(function()
      task.wait(0.1)
      syncPlayer(player)
    end)
  end)
end

function LeaderstatsService.Start(_context)
  for _, player in ipairs(Players:GetPlayers()) do
    syncPlayer(player)
  end
end

return LeaderstatsService
`;
    case "PlaceRuntimeService":
      return `--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local PlaceRuntimeConfig = require(ReplicatedStorage.Shared.Modules.PlaceRuntimeConfig)

local PlaceRuntimeService = {
  Name = "PlaceRuntimeService",
  FeatureId = "system:place_management"
}

function PlaceRuntimeService.GetDefaultPlace()
  return PlaceRuntimeConfig.DefaultPlace
end

function PlaceRuntimeService.GetPlaces()
  return PlaceRuntimeConfig.Places
end

function PlaceRuntimeService.GetPlaceById(placeId)
  for _, place in ipairs(PlaceRuntimeConfig.Places) do
    if place.id == placeId then
      return place
    end
  end
  return nil
end

function PlaceRuntimeService.Initialize(_context)
end

function PlaceRuntimeService.Start(_context)
end

return PlaceRuntimeService
`;
    case "TravelService":
      return `--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Players = game:GetService("Players")
local TravelManifest = require(ReplicatedStorage.Shared.Modules.TravelManifest)
local PlaceRuntimeConfig = require(ReplicatedStorage.Shared.Modules.PlaceRuntimeConfig)

local TravelService = {
  Name = "TravelService",
  FeatureId = "system:teleportation"
}

local state = {
  currentPlaceByUserId = {},
  pendingTravelByUserId = {}
}

local function getRemote()
  local remotes = ReplicatedStorage:FindFirstChild("Remotes")
  return remotes and remotes:FindFirstChild("TravelStatusChanged")
end

function TravelService.GetTravelManifest()
  return TravelManifest
end

function TravelService.CanTravel(fromPlaceId, toPlaceId)
  for _, place in ipairs(TravelManifest) do
    if place.id == fromPlaceId then
      if place.localTravelEnabled == false then
        return false
      end
      for _, target in ipairs(place.teleportTargets or {}) do
        if target == toPlaceId then
          return true
        end
      end
    end
  end
  return false
end

function TravelService.GetPlaceDefinition(placeId)
  for _, place in ipairs(TravelManifest) do
    if place.id == placeId then
      return place
    end
  end
  return nil
end

function TravelService.BuildPublishedTravelRequest(fromPlaceId, toPlaceId, context)
  local fromPlace = TravelService.GetPlaceDefinition(fromPlaceId)
  local toPlace = TravelService.GetPlaceDefinition(toPlaceId)
  if not fromPlace or not toPlace then
    return nil
  end

  if toPlace.publishedTravelEnabled ~= true or not toPlace.publishedPlaceId then
    return nil
  end

  local mergedContext = {}
  for key, value in pairs(toPlace.arrivalContextDefaults or {}) do
    mergedContext[key] = value
  end
  for key, value in pairs(context or {}) do
    mergedContext[key] = value
  end

  return {
    mode = "published_teleport",
    fromPlaceId = fromPlaceId,
    toPlaceId = toPlaceId,
    targetPublishedPlaceId = tostring(toPlace.publishedPlaceId),
    label = toPlace.travelLabel or toPlace.name,
    context = mergedContext
  }
end

function TravelService.GetCurrentPlace(player)
  return state.currentPlaceByUserId[player.UserId]
end

function TravelService.GetPendingTravel(player)
  return state.pendingTravelByUserId[player.UserId]
end

function TravelService.BeginLocalTravel(player, fromPlaceId, toPlaceId, context)
  if not TravelService.CanTravel(fromPlaceId, toPlaceId) then
    return false
  end

  state.pendingTravelByUserId[player.UserId] = {
    fromPlaceId = fromPlaceId,
    toPlaceId = toPlaceId,
    context = context or {},
    startedAt = os.clock()
  }

  local remote = getRemote()
  if remote then
    remote:FireClient(player, {
      phase = "pending",
      fromPlaceId = fromPlaceId,
      toPlaceId = toPlaceId,
      context = context or {}
    })
  end

  return true
end

function TravelService.CompleteLocalTravel(player)
  local pending = state.pendingTravelByUserId[player.UserId]
  if not pending then
    return nil
  end

  state.currentPlaceByUserId[player.UserId] = pending.toPlaceId
  state.pendingTravelByUserId[player.UserId] = nil

  local remote = getRemote()
  if remote then
    remote:FireClient(player, {
      phase = "completed",
      fromPlaceId = pending.fromPlaceId,
      toPlaceId = pending.toPlaceId,
      context = pending.context
    })
  end

  return pending
end

function TravelService.Initialize(_context)
  local defaultPlaceId = PlaceRuntimeConfig.DefaultPlace or (TravelManifest[1] and TravelManifest[1].id or nil)
  for _, player in ipairs(Players:GetPlayers()) do
    state.currentPlaceByUserId[player.UserId] = defaultPlaceId
    state.pendingTravelByUserId[player.UserId] = nil
  end

  Players.PlayerAdded:Connect(function(player)
    state.currentPlaceByUserId[player.UserId] = defaultPlaceId
    state.pendingTravelByUserId[player.UserId] = nil
  end)

  Players.PlayerRemoving:Connect(function(player)
    state.currentPlaceByUserId[player.UserId] = nil
    state.pendingTravelByUserId[player.UserId] = nil
  end)
end

function TravelService.Start(_context)
end

return TravelService
`;
    case "ZoneService":
      return `--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")

local ZoneManifest = require(ReplicatedStorage.Shared.Modules.ZoneManifest)

local ZoneService = {
  Name = "ZoneService",
  FeatureId = "system:zones"
}

local state = {
  zoneByUserId = {}
}

local function getRemote()
  local remotes = ReplicatedStorage:FindFirstChild("Remotes")
  return remotes and remotes:FindFirstChild("ZoneChanged")
end

function ZoneService.GetZones()
  return ZoneManifest
end

function ZoneService.GetZoneById(zoneId)
  for _, zone in ipairs(ZoneManifest) do
    if zone.id == zoneId then
      return zone
    end
  end
  return nil
end

function ZoneService.GetPlayerZone(player)
  return state.zoneByUserId[player.UserId]
end

function ZoneService.SetPlayerZone(player, zoneId, reason)
  state.zoneByUserId[player.UserId] = zoneId
  local remote = getRemote()
  if remote then
    remote:FireClient(player, {
      zoneId = zoneId,
      reason = reason or "server"
    })
  end
end

function ZoneService.Initialize(_context)
  local defaultZone = ZoneManifest[1] and ZoneManifest[1].id or nil
  for _, player in ipairs(Players:GetPlayers()) do
    ZoneService.SetPlayerZone(player, defaultZone, "initialize")
  end

  Players.PlayerAdded:Connect(function(player)
    ZoneService.SetPlayerZone(player, defaultZone, "join")
  end)

  Players.PlayerRemoving:Connect(function(player)
    state.zoneByUserId[player.UserId] = nil
  end)
end

function ZoneService.Start(_context)
end

return ZoneService
`;
    case "AudioService":
      return `--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local AudioPolicy = require(ReplicatedStorage.Shared.Modules.AudioPolicy)
local AssetRegistry = require(ReplicatedStorage.Shared.Generated.AssetRegistry)

local AudioService = {
  Name = "AudioService",
  FeatureId = "system:audio"
}

local assetIndex = nil

local function getRemote()
  local remotes = ReplicatedStorage:FindFirstChild("Remotes")
  return remotes and remotes:FindFirstChild("AudioRequested")
end

local function ensureAssetIndex()
  if assetIndex then
    return assetIndex
  end

  assetIndex = {}
  for _, asset in ipairs(AssetRegistry) do
    assetIndex[asset.id] = asset
  end

  return assetIndex
end

function AudioService.GetPolicy()
  return AudioPolicy
end

function AudioService.GetAsset(assetId)
  return ensureAssetIndex()[assetId]
end

function AudioService.Resolve(assetId, channelName)
  local asset = AudioService.GetAsset(assetId)
  if not asset then
    return nil
  end

  local channel = AudioPolicy.Channels[channelName or "world_sfx"]
  return {
    asset = asset,
    channel = channelName or "world_sfx",
    policy = channel,
    assetId = asset.assetId or asset.fallbackId or ""
  }
end

function AudioService.RequestClientPlayback(player, assetId, channelName, overrides)
  local resolved = AudioService.Resolve(assetId, channelName)
  if not resolved then
    return false
  end

  local remote = getRemote()
  if remote then
    remote:FireClient(player, {
      assetId = resolved.assetId,
      registryId = assetId,
      channel = resolved.channel,
      volume = overrides and overrides.volume or (resolved.policy and resolved.policy.defaultVolume or 1)
    })
  end

  return true
end

function AudioService.Initialize(_context)
  ensureAssetIndex()
end

function AudioService.Start(_context)
end

return AudioService
`;
    case "InteractionService":
      return `--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local InteractionRules = require(ReplicatedStorage.Shared.Modules.InteractionRules)

local InteractionService = {
  Name = "InteractionService",
  FeatureId = "system:proximity"
}

local registry = {}

function InteractionService.Register(name, config)
  registry[name] = config
end

function InteractionService.Get(name)
  return registry[name]
end

function InteractionService.GetDefaults()
  return InteractionRules
end

function InteractionService.EnsurePrompt(instance, config)
  local prompt = instance:FindFirstChildOfClass("ProximityPrompt")
  if not prompt then
    prompt = Instance.new("ProximityPrompt")
    prompt.Parent = instance
  end

  local merged = config or {}
  prompt.MaxActivationDistance = merged.maxDistance or InteractionRules.DefaultPromptDistance
  prompt.HoldDuration = merged.holdDuration or InteractionRules.DefaultHoldDuration
  prompt.ActionText = merged.actionText or "Use"
  prompt.ObjectText = merged.objectText or instance.Name
  return prompt
end

function InteractionService.Initialize(_context)
end

function InteractionService.Start(_context)
end

return InteractionService
`;
    case "ProfilingService":
      return `--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local PerformanceBudget = require(ReplicatedStorage.Shared.Modules.PerformanceBudget)

local ProfilingService = {
  Name = "ProfilingService",
  FeatureId = "system:profiling"
}

local startedAt = os.clock()
local diagnostics = {}
local spans = {}

local function pushDiagnostic(kind, data)
  if #diagnostics >= PerformanceBudget.MaxDiagnostics then
    return
  end

  table.insert(diagnostics, data and {
    kind = kind,
    data = data
  } or {
    kind = kind
  })
end

function ProfilingService.Initialize(_context)
  local elapsed = os.clock() - startedAt
  if elapsed > PerformanceBudget.StartupWarningSeconds then
    pushDiagnostic("startup_budget_exceeded", {
      seconds = elapsed
    })
  end
end

function ProfilingService.Start(_context)
end

function ProfilingService.BeginSpan(name)
  local token = string.format("%s:%0.6f", name, os.clock())
  spans[token] = {
    name = name,
    startedAt = os.clock()
  }
  return token
end

function ProfilingService.EndSpan(token)
  local span = spans[token]
  if not span then
    return nil
  end

  spans[token] = nil
  local duration = os.clock() - span.startedAt
  if duration > PerformanceBudget.LongTaskWarningSeconds then
    pushDiagnostic("long_task_detected", {
      name = span.name,
      seconds = duration
    })
  end

  return duration
end

function ProfilingService.Measure(name, callback)
  local token = ProfilingService.BeginSpan(name)
  local success, result = pcall(callback)
  local duration = ProfilingService.EndSpan(token)
  if not success then
    error(result)
  end
  return result, duration
end

function ProfilingService.GetDiagnostics()
  return diagnostics
end

return ProfilingService
`;
    case "SpawnService":
      return `--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local SpawnTables = require(ReplicatedStorage.Shared.Modules.SpawnTables)

local SpawnService = {
  Name = "SpawnService",
  FeatureId = "system:spawning"
}

local state = {
  tables = {}
}

function SpawnService.GetSpawnTables()
  return state.tables
end

function SpawnService.RegisterSpawnPoint(tableName, value)
  state.tables[tableName] = state.tables[tableName] or {}
  table.insert(state.tables[tableName], value)
end

function SpawnService.GetNextSpawnPoint(tableName, index)
  local entries = state.tables[tableName] or {}
  return entries[index or 1]
end

function SpawnService.Initialize(_context)
  state.tables = SpawnTables.Tables or {}
end

function SpawnService.Start(_context)
end

return SpawnService
`;
    case "NpcDirector":
      return `--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local NpcBehaviors = require(ReplicatedStorage.Shared.Modules.NpcBehaviors)

local NpcDirector = {
  Name = "NpcDirector",
  FeatureId = "system:npc_ai"
}

local state = {
  npcs = {}
}

function NpcDirector.GetBehaviors()
  return NpcBehaviors
end

function NpcDirector.RegisterNpc(name, instance, behavior)
  state.npcs[name] = {
    instance = instance,
    behavior = behavior or NpcBehaviors.Behaviors.idle
  }
end

function NpcDirector.SetBehavior(name, behavior)
  if state.npcs[name] then
    state.npcs[name].behavior = behavior
  end
end

function NpcDirector.GetNpcState(name)
  return state.npcs[name]
end

function NpcDirector.Initialize(_context)
end

function NpcDirector.Start(_context)
end

return NpcDirector
`;
    default:
      return null;
  }
}

export function buildBundledClientModule(moduleName, context) {
  switch (moduleName) {
    case "UiRuntimeController":
      return `--!strict
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local UiTheme = require(ReplicatedStorage.Shared.Modules.UiTheme)
local UiSchemaRegistry = require(ReplicatedStorage.Shared.Modules.UiSchemaRegistry)

local UiRuntimeController = {
  Name = "UiRuntimeController",
  FeatureId = "system:ui"
}

local state = {
  screens = {}
}

local function getPlayerGui()
  local player = Players.LocalPlayer
  return player and (player:FindFirstChildOfClass("PlayerGui") or player:FindFirstChild("PlayerGui")) or nil
end

local function cloneTable(source)
  local clone = {}
  for key, value in pairs(source or {}) do
    clone[key] = typeof(value) == "table" and cloneTable(value) or value
  end
  return clone
end

local function getScreenSpecs()
  return UiSchemaRegistry.screens or UiSchemaRegistry
end

local function getThemeTokens()
  return UiTheme.Tokens or {}
end

local function getTokenNumber(tokenName, fallback)
  if not tokenName then
    return fallback
  end

  local numbers = getThemeTokens().numbers or {}
  return numbers[tokenName] or fallback
end

local function getTokenColor(tokenName, fallback)
  if not tokenName then
    return fallback
  end

  local color = UiTheme.Colors[tokenName]
  if color then
    return color
  end

  local tokenColors = getThemeTokens().colors or {}
  local rawColor = tokenColors[tokenName]
  if typeof(rawColor) == "table" and #rawColor >= 3 then
    return Color3.fromRGB(rawColor[1], rawColor[2], rawColor[3])
  end

  local aliases = {
    ["surface.panel"] = UiTheme.Colors.surface,
    ["surface.popup"] = UiTheme.Colors.surface,
    ["surface.background"] = UiTheme.Colors.background,
    ["text.primary"] = UiTheme.Colors.text,
    ["text.secondary"] = UiTheme.Colors.muted,
    ["accent.primary"] = UiTheme.Colors.accent,
    ["accent.danger"] = UiTheme.Colors.danger
  }

  return aliases[tokenName] or fallback
end

local function mergeStyle(baseStyle, overrideStyle)
  local merged = {}
  for key, value in pairs(baseStyle or {}) do
    merged[key] = typeof(value) == "table" and cloneTable(value) or value
  end
  for key, value in pairs(overrideStyle or {}) do
    merged[key] = typeof(value) == "table" and cloneTable(value) or value
  end
  return merged
end

local function resolveStyle(style)
  if not style or not style.variant then
    return style
  end

  local variants = {
    ["panel.shell"] = {
      surfaceToken = "panel_shell",
      borderToken = "panel_shell_border",
      borderWidth = getTokenNumber("borderWidth", 3),
      radiusToken = "shellRadius",
      gradient = {
        fromToken = "panel_shell_alt",
        toToken = "panel_shell",
        rotation = 90
      },
      textToken = "white_text"
    },
    ["panel.wood"] = {
      surfaceToken = "panel_wood",
      borderToken = "stroke_dark",
      borderWidth = getTokenNumber("borderWidth", 3),
      radiusToken = "panelRadius",
      gradient = {
        fromToken = "wood_frame",
        toToken = "panel_wood_alt",
        rotation = 90
      },
      textToken = "white_text"
    },
    ["panel.cream"] = {
      surfaceToken = "panel_cream",
      borderToken = "stroke_soft",
      borderWidth = getTokenNumber("lightBorderWidth", 2),
      radiusToken = "panelRadius",
      gradient = {
        fromToken = "panel_cream",
        toToken = "panel_cream_alt",
        rotation = 90
      },
      textToken = "text_dark"
    },
    ["panel.sky"] = {
      surfaceToken = "panel_sky",
      borderToken = "stroke_dark",
      borderWidth = getTokenNumber("borderWidth", 3),
      radiusToken = "panelRadius",
      gradient = {
        fromToken = "panel_sky",
        toToken = "panel_sky_alt",
        rotation = 90
      },
      textToken = "white_text"
    },
    ["button.success"] = {
      surfaceToken = "green_action",
      borderToken = "green_action_2",
      borderWidth = getTokenNumber("borderWidth", 3),
      radiusToken = "buttonRadius",
      gradient = {
        rotation = 90,
        stops = {
          { position = 0, token = "green_action" },
          { position = 0.5, token = "green_action" },
          { position = 0.5, token = "green_action_2" },
          { position = 1, token = "green_action_2" }
        }
      },
      textToken = "white_text",
      textStrokeToken = "stroke_dark",
      textStrokeTransparency = 0,
      fontPreset = "arcade",
      depthShadowToken = "green_action_2",
      depthOffset = 6
    },
    ["button.danger"] = {
      surfaceToken = "red_action",
      borderToken = "red_action_2",
      borderWidth = getTokenNumber("borderWidth", 3),
      radiusToken = "buttonRadius",
      gradient = {
        rotation = 90,
        stops = {
          { position = 0, token = "red_action" },
          { position = 0.5, token = "red_action" },
          { position = 0.5, token = "red_action_2" },
          { position = 1, token = "red_action_2" }
        }
      },
      textToken = "white_text",
      textStrokeToken = "stroke_dark",
      textStrokeTransparency = 0,
      fontPreset = "arcade",
      depthShadowToken = "red_action_2",
      depthOffset = 6
    },
    ["button.feature"] = {
      surfaceToken = "yellow_feature",
      borderToken = "orange_feature_2",
      borderWidth = getTokenNumber("borderWidth", 3),
      radiusToken = "buttonRadius",
      gradient = {
        rotation = 90,
        stops = {
          { position = 0, token = "yellow_feature" },
          { position = 0.5, token = "yellow_feature" },
          { position = 0.5, token = "orange_feature" },
          { position = 1, token = "orange_feature" }
        }
      },
      textToken = "white_text",
      textStrokeToken = "stroke_dark",
      textStrokeTransparency = 0,
      fontPreset = "arcade",
      depthShadowToken = "orange_feature_2",
      depthOffset = 6
    },
    ["button.cyan"] = {
      surfaceToken = "cyan_action",
      borderToken = "cyan_action_2",
      borderWidth = getTokenNumber("borderWidth", 4),
      radiusToken = "buttonRadius",
      gradient = {
        rotation = 90,
        stops = {
          { position = 0, token = "cyan_action" },
          { position = 0.5, token = "cyan_action" },
          { position = 0.5, token = "cyan_action_2" },
          { position = 1, token = "cyan_action_2" }
        }
      },
      textToken = "white_text",
      textStrokeToken = "stroke_dark",
      textStrokeTransparency = 0,
      fontPreset = "arcade",
      depthShadowToken = "cyan_action_2",
      depthOffset = 6
    },
    ["button.purple"] = {
      surfaceToken = "purple_action",
      borderToken = "purple_action_2",
      borderWidth = getTokenNumber("borderWidth", 4),
      radiusToken = "buttonRadius",
      gradient = {
        rotation = 90,
        stops = {
          { position = 0, token = "purple_action" },
          { position = 0.5, token = "purple_action" },
          { position = 0.5, token = "purple_action_2" },
          { position = 1, token = "purple_action_2" }
        }
      },
      textToken = "white_text",
      textStrokeToken = "stroke_dark",
      textStrokeTransparency = 0,
      fontPreset = "arcade",
      depthShadowToken = "purple_action_2",
      depthOffset = 6
    },
    ["button.neutral"] = {
      surfaceToken = "sky_blue",
      borderToken = "stroke_dark",
      borderWidth = getTokenNumber("borderWidth", 3),
      radiusToken = "buttonRadius",
      gradient = {
        fromToken = "sky_blue",
        toToken = "sky_blue_2",
        rotation = 90
      },
      textToken = "white_text",
      textStrokeToken = "stroke_dark",
      textStrokeTransparency = 0,
      fontPreset = "button"
    },
    ["slot.inventory"] = {
      surfaceToken = "slot_inventory",
      borderToken = "stroke_soft",
      borderWidth = getTokenNumber("lightBorderWidth", 2),
      radiusToken = "slotRadius",
      gradient = {
        fromToken = "slot_inventory",
        toToken = "slot_inventory_alt",
        rotation = 90
      },
      textToken = "text_dark"
    },
    ["card.hero"] = {
      surfaceToken = "hero_surface",
      borderToken = "stroke_dark",
      borderWidth = getTokenNumber("borderWidth", 3),
      radiusToken = "cardRadius",
      gradient = {
        fromToken = "hero_surface",
        toToken = "hero_surface_alt",
        rotation = 90
      },
      textToken = "white_text"
    },
    ["text.title"] = {
      textToken = "white_text",
      textStrokeToken = "stroke_dark",
      textStrokeTransparency = 0,
      fontPreset = "title"
    },
    ["text.label"] = {
      textToken = "white_text",
      textStrokeToken = "stroke_dark",
      textStrokeTransparency = getTokenNumber("bodyStrokeTransparency", 0.1),
      fontPreset = "label"
    },
    ["badge.rarity"] = {
      surfaceToken = "green_action",
      borderToken = "stroke_dark",
      borderWidth = getTokenNumber("lightBorderWidth", 2),
      radiusToken = "badgeRadius",
      textToken = "white_text",
      textStrokeToken = "stroke_dark",
      textStrokeTransparency = 0,
      fontPreset = "button"
    }
  }

  local variantStyle = variants[style.variant]
  if not variantStyle then
    return style
  end

  return mergeStyle(variantStyle, style)
end

local function getFontForComponent(component, fallbackBold, fallbackRegular)
  local style = component and component.style or nil
  local preset = style and style.fontPreset or nil
  if preset == "arcade" then
    return Enum.Font.Cartoon
  end
  if preset == "title" or preset == "button" then
    return Enum.Font.FredokaOne
  end
  if preset == "label" then
    return Enum.Font.GothamBold
  end
  if component and component.weight == "bold" then
    return fallbackBold or Enum.Font.GothamBold
  end
  return fallbackRegular or Enum.Font.GothamMedium
end

local function applyTextAlignment(label, component)
  local align = component and component.props and component.props.align or nil
  if align == "center" then
    label.TextXAlignment = Enum.TextXAlignment.Center
  elseif align == "right" then
    label.TextXAlignment = Enum.TextXAlignment.Right
  else
    label.TextXAlignment = Enum.TextXAlignment.Left
  end
end

local function getValueAtPath(target, valuePath)
  if not valuePath or valuePath == "" then
    return nil
  end

  local current = target
  for segment in string.gmatch(valuePath, "[^%.]+") do
    if typeof(current) ~= "table" then
      return nil
    end
    current = current[segment]
    if current == nil then
      return nil
    end
  end

  return current
end

local function setValueAtPath(target, valuePath, value)
  if not valuePath or valuePath == "" then
    return
  end

  local current = target
  local segments = {}
  for segment in string.gmatch(valuePath, "[^%.]+") do
    table.insert(segments, segment)
  end

  if #segments == 0 then
    return
  end

  for index = 1, #segments - 1 do
    local segment = segments[index]
    if typeof(current[segment]) ~= "table" then
      current[segment] = {}
    end
    current = current[segment]
  end

  current[segments[#segments]] = value
end

local resolveUdim2

local function applyLayoutPosition(instance, component)
  local layout = component and component.layout or nil
  if not layout then
    return
  end
  if layout.position then
    instance.Position = resolveUdim2(layout, "position", instance.Position)
  end
  if layout.anchorX ~= nil or layout.anchorY ~= nil then
    instance.AnchorPoint = Vector2.new(layout.anchorX or 0, layout.anchorY or 0)
  end
end

local function applyStroke(target, style)
  if not style or (not style.borderToken and not style.borderColorToken) then
    return
  end

  local stroke = Instance.new("UIStroke")
  stroke.Color = getTokenColor(style.borderToken or style.borderColorToken, UiTheme.Colors.border or UiTheme.Colors.surface)
  stroke.Thickness = style.borderWidth or getTokenNumber("borderWidth", 1)
  stroke.Transparency = style.borderTransparency or 0
  stroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
  stroke.LineJoinMode = Enum.LineJoinMode.Round
  stroke.Parent = target
end

local function applyGradient(target, style)
  local gradientSpec = style and style.gradient
  if not gradientSpec then
    return
  end

  local gradient = Instance.new("UIGradient")
  if gradientSpec.stops and #gradientSpec.stops >= 2 then
    local keypoints = {}
    for _, stop in ipairs(gradientSpec.stops) do
      table.insert(keypoints, ColorSequenceKeypoint.new(
        stop.position or 0,
        getTokenColor(stop.token, UiTheme.Colors.surface)
      ))
    end
    gradient.Color = ColorSequence.new(keypoints)
  else
    gradient.Color = ColorSequence.new({
      ColorSequenceKeypoint.new(0, getTokenColor(gradientSpec.fromToken, UiTheme.Colors.background)),
      ColorSequenceKeypoint.new(1, getTokenColor(gradientSpec.toToken, UiTheme.Colors.surface))
    })
  end
  gradient.Rotation = gradientSpec.rotation or 0
  gradient.Parent = target
end

local function applyTextStroke(target, style)
  if not style or not style.textStrokeToken then
    return
  end

  target.TextStrokeColor3 = getTokenColor(style.textStrokeToken, UiTheme.Colors.border or UiTheme.Colors.background)
  target.TextStrokeTransparency = style.textStrokeTransparency or 0
end

local function applyCorner(target, radiusToken)
  local corner = Instance.new("UICorner")
  corner.CornerRadius = UDim.new(0, getTokenNumber(radiusToken, UiTheme.Tokens and UiTheme.Tokens.numbers and UiTheme.Tokens.numbers.cornerRadius or 12))
  corner.Parent = target
end

local function applyPadding(target, paddingToken, fallback)
  local amount = getTokenNumber(paddingToken, fallback or UiTheme.Padding)
  local padding = Instance.new("UIPadding")
  padding.PaddingTop = UDim.new(0, amount)
  padding.PaddingBottom = UDim.new(0, amount)
  padding.PaddingLeft = UDim.new(0, amount)
  padding.PaddingRight = UDim.new(0, amount)
  padding.Parent = target
end

local function applyPatternOverlay(target, style)
  local pattern = style and style.pattern
  if not pattern or not pattern.kind then
    return
  end

  local overlay = Instance.new("Frame")
  overlay.Name = "PatternOverlay"
  overlay.Size = UDim2.fromScale(1, 1)
  overlay.BackgroundTransparency = 1
  overlay.ZIndex = 0
  overlay.Parent = target

  local columns = pattern.columns or 5
  local rows = pattern.rows or 4
  local glyph = pattern.kind == "stars" and "★" or pattern.kind == "rings" and "◎" or "●"
  local color = getTokenColor(pattern.colorToken, UiTheme.Colors.border or UiTheme.Colors.surface)
  local transparency = pattern.transparency or 0.82
  local size = pattern.size or 18

  for row = 0, rows - 1 do
    for column = 0, columns - 1 do
      local mark = Instance.new("TextLabel")
      mark.Name = string.format("Pattern__%d_%d", row, column)
      mark.BackgroundTransparency = 1
      mark.Size = UDim2.fromOffset(size + 8, size + 8)
      mark.Position = UDim2.new(
        columns <= 1 and 0.5 or (column / (columns - 1)),
        columns <= 1 and -(size // 2) or -(size // 2),
        rows <= 1 and 0.5 or (row / (rows - 1)),
        rows <= 1 and -(size // 2) or -(size // 2)
      )
      mark.Text = glyph
      mark.TextColor3 = color
      mark.TextTransparency = transparency
      mark.Font = Enum.Font.GothamBlack
      mark.TextSize = size
      mark.Parent = overlay
    end
  end
end

local function applySkinImage(target, style)
  if not style or not style.skinImage then
    return nil
  end

  target.BackgroundTransparency = 1

  local skin = Instance.new(target:IsA("TextButton") and "ImageButton" or "ImageLabel")
  skin.Name = "Skin"
  skin.BackgroundTransparency = 1
  skin.Size = UDim2.fromScale(1, 1)
  skin.Image = style.skinImage
  skin.ScaleType = Enum.ScaleType.Slice
  if style.sliceCenter and #style.sliceCenter == 4 then
    skin.SliceCenter = Rect.new(style.sliceCenter[1], style.sliceCenter[2], style.sliceCenter[3], style.sliceCenter[4])
  end
  skin.ImageColor3 = getTokenColor(style.imageColorToken, Color3.fromRGB(255, 255, 255))
  skin.ImageTransparency = style.imageTransparency or 0
  skin.ZIndex = 0
  skin.Parent = target
  return skin
end

local function getLayoutPadding(layout, style)
  return layout and layout.padding or (style and style.paddingToken) or nil
end

local function getLayoutSpacing(layout)
  return layout and layout.spacing or 8
end

local function getSurfaceTransparency(componentKind, style, fallback)
  if style and style.surfaceTransparency ~= nil then
    return style.surfaceTransparency
  end
  return fallback
end

resolveUdim2 = function(layout, key, fallback)
  if not layout or not layout[key] then
    return fallback
  end

  local value = layout[key]
  return UDim2.new(value.xScale or 0, value.xOffset or 0, value.yScale or 0, value.yOffset or 0)
end

local function configureContainerLayout(container, component)
  local layoutSpec = component.layout or {}
  local flow = layoutSpec.flow or "vertical"

  if flow == "grid" then
    local grid = Instance.new("UIGridLayout")
    grid.CellPadding = UDim2.fromOffset(layoutSpec.spacing or 8, layoutSpec.spacing or 8)
    grid.CellSize = UDim2.fromOffset(layoutSpec.cellWidth or 96, layoutSpec.cellHeight or 96)
    grid.FillDirectionMaxCells = layoutSpec.columns or 4
    grid.Parent = container
    return
  end

  if flow == "none" then
    return
  end

  local list = Instance.new("UIListLayout")
  list.Padding = UDim.new(0, getLayoutSpacing(layoutSpec))
  list.FillDirection = flow == "horizontal" and Enum.FillDirection.Horizontal or Enum.FillDirection.Vertical
  list.SortOrder = Enum.SortOrder.LayoutOrder
  list.Parent = container
end

local function setVisibility(instance, component, value)
  if component.hideWhenEmpty ~= true then
    instance.Visible = true
    return
  end
  instance.Visible = not (value == nil or value == "")
end

local function formatBoundValue(component, fallbackValue, value)
  local resolved = value
  if resolved == nil then
    resolved = fallbackValue
  end

  if resolved == nil then
    resolved = component.text or component.id
  end

  local textValue = typeof(resolved) == "string" and resolved or tostring(resolved)
  if component.format and string.find(component.format, "{value}", 1, true) then
    return string.gsub(component.format, "{value}", textValue)
  end
  return textValue
end

local function normalizeCollectionItems(values, emptyText)
  local normalized = values
  if typeof(normalized) == "string" then
    normalized = { normalized }
  end
  if typeof(normalized) ~= "table" then
    normalized = {}
  end
  if #normalized == 0 and emptyText then
    normalized = { { label = emptyText, description = "" } }
  end

  local items = {}
  for index, item in ipairs(normalized) do
    if typeof(item) == "table" then
      local normalizedItem = {}
      for key, value in pairs(item) do
        normalizedItem[key] = typeof(value) == "table" and cloneTable(value) or value
      end
      table.insert(items, {
        id = normalizedItem.id or string.format("item_%d", index),
        label = normalizedItem.label or normalizedItem.title or normalizedItem.text or tostring(normalizedItem.value or index),
        value = normalizedItem.value,
        description = normalizedItem.description or "",
        badge = normalizedItem.badge,
        selected = normalizedItem.selected == true,
        icon = normalizedItem.icon,
        quantity = normalizedItem.quantity,
        rarity = normalizedItem.rarity,
        type = normalizedItem.type,
        equipped = normalizedItem.equipped == true,
        quantityLabel = normalizedItem.quantityLabel,
        rarityLabel = normalizedItem.rarityLabel,
        rarityStars = normalizedItem.rarityStars,
        statusLabel = normalizedItem.statusLabel,
        primaryActionLabel = normalizedItem.primaryActionLabel,
        sellLabel = normalizedItem.sellLabel,
        typeLabel = normalizedItem.typeLabel
      })
    else
      table.insert(items, {
        id = string.format("item_%d", index),
        label = tostring(item),
        value = nil,
        description = "",
        badge = nil,
        selected = false
      })
    end
  end

  return items
end

local function clearDynamicChildren(container)
  for _, child in ipairs(container:GetChildren()) do
    if string.sub(child.Name, 1, 9) == "Dynamic__" then
      child:Destroy()
    end
  end
end

local function rarityColorForItem(item)
  if typeof(item) ~= "table" or typeof(item.rarity) ~= "string" then
    return UiTheme.Colors.border or UiTheme.Colors.surface
  end

  return getTokenColor("rarity_" .. string.lower(item.rarity), UiTheme.Colors.border or UiTheme.Colors.surface)
end

local updateScreen

local function createTextLike(parent, component)
  local label = Instance.new("TextLabel")
  label.Name = component.id
  label.BackgroundTransparency = getSurfaceTransparency(component.kind, component.style, component.kind == "Badge" and 0.08 or component.kind == "PillBadge" and 0.04 or 1)
  label.BackgroundColor3 = (component.kind == "Badge" or component.kind == "PillBadge" or component.kind == "IconBadge")
    and getTokenColor(component.style and component.style.surfaceToken, UiTheme.Colors.surface)
    or UiTheme.Colors.background
  label.Text = component.text or component.id
  label.TextWrapped = component.wrap ~= false
  label.TextYAlignment = (component.kind == "Badge" or component.kind == "PillBadge" or component.kind == "IconBadge")
    and Enum.TextYAlignment.Center
    or Enum.TextYAlignment.Top
  label.TextColor3 = getTokenColor(component.style and component.style.textToken, (component.kind == "Badge" or component.kind == "PillBadge") and UiTheme.Colors.accent or UiTheme.Colors.text)
  label.Font = getFontForComponent(component, Enum.Font.GothamBold, Enum.Font.GothamMedium)
  label.TextSize = component.size or ((component.kind == "Badge" or component.kind == "PillBadge") and 15 or 16)
  label.AutomaticSize = component.height and Enum.AutomaticSize.None or Enum.AutomaticSize.Y
  label.Size = resolveUdim2(component.layout, "size", UDim2.new(1, 0, 0, component.height or 24))
  label.Parent = parent
  applyLayoutPosition(label, component)
  applyTextAlignment(label, component)
  if component.props and component.props.align == "center" and component.wrap == false then
    label.TextYAlignment = Enum.TextYAlignment.Center
  end
  if component.kind == "Badge" or component.kind == "PillBadge" or component.kind == "IconBadge" then
    applyCorner(label, component.style and component.style.radiusToken)
  end
  applyStroke(label, component.style)
  applyGradient(label, component.style)
  applyTextStroke(label, component.style)

  local shadow = nil
  local parentHasManagedLayout = parent:FindFirstChildOfClass("UIListLayout") ~= nil or parent:FindFirstChildOfClass("UIGridLayout") ~= nil
  if component.props and component.props.shadow == true and not parentHasManagedLayout then
    shadow = Instance.new("TextLabel")
    shadow.Name = component.id .. "_shadow"
    shadow.BackgroundTransparency = 1
    shadow.Size = label.Size
    shadow.Position = label.Position + UDim2.fromOffset(component.props.shadowOffsetX or 3, component.props.shadowOffsetY or 3)
    shadow.AnchorPoint = label.AnchorPoint
    shadow.TextWrapped = label.TextWrapped
    shadow.TextYAlignment = label.TextYAlignment
    shadow.TextXAlignment = label.TextXAlignment
    shadow.TextColor3 = getTokenColor(component.props.shadowColorToken, Color3.fromRGB(0, 0, 0))
    shadow.TextTransparency = component.props.shadowTransparency or 0.45
    shadow.Font = label.Font
    shadow.TextSize = label.TextSize
    shadow.ZIndex = math.max((label.ZIndex or 1) - 1, 0)
    shadow.Parent = parent
  end

  return {
    instance = label,
    update = function(screenState)
      local value = component.bind and getValueAtPath(screenState, component.bind) or component.text
      local rendered = formatBoundValue(component, component.text, value)
      local iconText = component.props and component.props.iconText or nil
      if iconText and rendered ~= "" then
        rendered = string.format("%s  %s", iconText, rendered)
      elseif iconText and (component.kind == "IconBadge") then
        rendered = iconText
      end
      label.Text = rendered
      if shadow then
        shadow.Text = rendered
      end
      if component.kind == "PillBadge" and component.props and component.props.rarityBind then
        local rarity = getValueAtPath(screenState, component.props.rarityBind)
        if typeof(rarity) == "string" then
          label.BackgroundColor3 = getTokenColor("rarity_" .. string.lower(rarity), label.BackgroundColor3)
        end
      end
      setVisibility(label, component, value)
    end
  }
end

local function createButtonComponent(parent, component)
  local wrapper = Instance.new("Frame")
  wrapper.Name = component.id
  wrapper.Size = resolveUdim2(component.layout, "size", UDim2.new(1, 0, 0, component.height or 36))
  wrapper.BackgroundTransparency = 1
  wrapper.Parent = parent
  applyLayoutPosition(wrapper, component)

  local depthOffset = component.style and (component.style.depthOffset or component.style.buttonDepth) or 0
  local shadow = nil
  if depthOffset > 0 then
    shadow = Instance.new("Frame")
    shadow.Name = "DepthShadow"
    shadow.Position = UDim2.fromOffset(0, depthOffset)
    shadow.Size = UDim2.new(1, 0, 1, -depthOffset)
    shadow.BackgroundColor3 = getTokenColor(component.style and component.style.depthShadowToken, UiTheme.Colors.border)
    shadow.BackgroundTransparency = component.style and component.style.depthShadowTransparency or 0
    shadow.ZIndex = 0
    shadow.Parent = wrapper
    applyCorner(shadow, component.style and component.style.radiusToken)
  end

  local button = Instance.new("TextButton")
  button.Name = "Button"
  button.Size = UDim2.new(1, 0, 1, -depthOffset)
  button.BackgroundColor3 = getTokenColor(component.style and component.style.surfaceToken, UiTheme.Colors.surface)
  button.BackgroundTransparency = getSurfaceTransparency(component.kind, component.style, 0)
  button.TextColor3 = getTokenColor(component.style and component.style.textToken, UiTheme.Colors.text)
  button.Font = getFontForComponent(component, Enum.Font.GothamBold, Enum.Font.GothamMedium)
  button.TextSize = component.size or 16
  button.Text = component.text or component.id
  button.AutoButtonColor = false
  button.Parent = wrapper
  applyCorner(button, component.style and component.style.radiusToken)
  applyStroke(button, component.style)
  applyGradient(button, component.style)
  applyTextStroke(button, component.style)
  applySkinImage(button, component.style)

  return {
    instance = wrapper,
    update = function(screenState)
      local value = component.bind and getValueAtPath(screenState, component.bind) or component.text
      button.Text = formatBoundValue(component, component.text, value)
      setVisibility(wrapper, component, value)
    end
  }
end

local function createProgressBarComponent(parent, component)
  local container = Instance.new("Frame")
  container.Name = component.id
  container.Size = UDim2.new(1, 0, 0, component.height or 44)
  container.BackgroundTransparency = 1
  container.Parent = parent

  local label = Instance.new("TextLabel")
  label.Name = component.id .. "_label"
  label.Size = UDim2.new(1, 0, 0, 18)
  label.BackgroundTransparency = 1
  label.Text = component.title or component.text or component.id
  label.TextColor3 = UiTheme.Colors.text
  label.TextXAlignment = Enum.TextXAlignment.Left
  label.Font = Enum.Font.GothamMedium
  label.TextSize = component.size or 14
  label.Parent = container

  local track = Instance.new("Frame")
  track.Name = "Track"
  track.Position = UDim2.fromOffset(0, 22)
  track.Size = UDim2.new(1, 0, 0, 14)
  track.BackgroundColor3 = getTokenColor(component.style and component.style.surfaceToken, UiTheme.Colors.surface)
  track.Parent = container
  applyCorner(track, component.style and component.style.radiusToken)
  applyStroke(track, component.style)

  local fill = Instance.new("Frame")
  fill.Name = "Fill"
  fill.Size = UDim2.new(component.progress or 0.5, 0, 1, 0)
  fill.BackgroundColor3 = getTokenColor(component.style and component.style.accentToken, UiTheme.Colors.accent)
  fill.Parent = track
  applyCorner(fill, component.style and component.style.radiusToken)
  applyGradient(fill, component.style)

  return {
    instance = container,
    update = function(screenState)
      local labelValue = component.bind and getValueAtPath(screenState, component.bind) or component.text
      label.Text = formatBoundValue(component, component.text, labelValue)
      local progressValue = component.progress
      if component.progressBind then
        progressValue = getValueAtPath(screenState, component.progressBind)
      elseif component.bind and typeof(getValueAtPath(screenState, component.bind)) == "number" then
        progressValue = getValueAtPath(screenState, component.bind)
      end
      fill.Size = UDim2.new(math.clamp(tonumber(progressValue) or 0, 0, 1), 0, 1, 0)
      setVisibility(container, component, labelValue)
    end
  }
end

local function createListComponent(parent, component)
  local container = Instance.new("Frame")
  container.Name = component.id
  container.Size = resolveUdim2(component.layout, "size", UDim2.new(1, 0, 0, component.height or 84))
  container.BackgroundColor3 = getTokenColor(component.style and component.style.surfaceToken, UiTheme.Colors.surface)
  container.BackgroundTransparency = 0.08
  container.Parent = parent
  applyCorner(container, component.style and component.style.radiusToken)
  applyStroke(container, component.style)
  applyGradient(container, component.style)

  applyPadding(container, component.style and component.style.paddingToken, 10)

  local layout = Instance.new("UIListLayout")
  layout.Padding = UDim.new(0, 4)
  layout.SortOrder = Enum.SortOrder.LayoutOrder
  layout.Parent = container

  local heading = Instance.new("TextLabel")
  heading.Name = "Heading"
  heading.Size = UDim2.new(1, 0, 0, 18)
  heading.BackgroundTransparency = 1
  heading.Text = component.text or component.id
  heading.TextColor3 = UiTheme.Colors.text
  heading.TextXAlignment = Enum.TextXAlignment.Left
  heading.Font = Enum.Font.GothamBold
  heading.TextSize = component.size or 14
  heading.Parent = container

  local function renderItems(items)
    clearDynamicChildren(container)
    local values = normalizeCollectionItems(items ~= nil and items or component.items or {}, component.emptyText)

    for index, item in ipairs(values) do
      local row = Instance.new("TextLabel")
      row.Name = string.format("Dynamic__%d", index)
      row.Size = UDim2.new(1, 0, 0, item.description ~= "" and 30 or 18)
      row.BackgroundTransparency = 1
      row.Text = item.badge and string.format("%s  %s", item.badge, item.label) or item.label
      if item.value ~= nil and item.value ~= "" then
        row.Text = string.format("%s  |  %s", row.Text, tostring(item.value))
      end
      if item.description ~= "" then
        row.Text = string.format("%s\\n%s", row.Text, item.description)
      end
      row.TextWrapped = item.description ~= ""
      row.TextColor3 = item.selected and UiTheme.Colors.accent or UiTheme.Colors.muted
      row.TextXAlignment = Enum.TextXAlignment.Left
      row.TextYAlignment = Enum.TextYAlignment.Top
      row.Font = item.selected and Enum.Font.GothamBold or Enum.Font.GothamMedium
      row.TextSize = 13
      row.Parent = container
    end
  end

  renderItems(component.items or {})

  return {
    instance = container,
    update = function(screenState)
      local items = nil
      if component.itemsBind then
        items = getValueAtPath(screenState, component.itemsBind)
      elseif component.bind then
        items = getValueAtPath(screenState, component.bind)
      end
      renderItems(items)
      setVisibility(container, component, items)
    end
  }
end

local function createTabsComponent(screenRecord, parent, component)
  local container = Instance.new("Frame")
  container.Name = component.id
  container.Size = resolveUdim2(component.layout, "size", UDim2.new(1, 0, 0, component.height or 42))
  container.BackgroundTransparency = 1
  container.Parent = parent

  local layout = Instance.new("UIListLayout")
  layout.FillDirection = Enum.FillDirection.Horizontal
  layout.Padding = UDim.new(0, getLayoutSpacing(component.layout or {}))
  layout.SortOrder = Enum.SortOrder.LayoutOrder
  layout.Parent = container

  local function renderTabs(items, selectedId)
    clearDynamicChildren(container)
    local values = normalizeCollectionItems(items ~= nil and items or component.items or {}, component.emptyText)
    for index, item in ipairs(values) do
      local isSelected = item.selected or (selectedId ~= nil and tostring(selectedId) == tostring(item.id))
      local button = Instance.new("TextButton")
      button.Name = string.format("Dynamic__%d", index)
      button.Size = UDim2.new(0, component.width or 96, 1, 0)
      button.BackgroundColor3 = isSelected and UiTheme.Colors.accent or UiTheme.Colors.surface
      button.BackgroundTransparency = 0.05
      button.TextColor3 = UiTheme.Colors.text
      button.Text = item.label
      button.Font = isSelected and Enum.Font.GothamBold or Enum.Font.GothamMedium
      button.TextSize = component.size or 14
      button.Parent = container
      applyCorner(button, component.style and component.style.radiusToken)
      applyStroke(button, component.style)
      applyGradient(button, component.style)
      applyTextStroke(button, component.style)
      if component.localSelectStatePath then
        button.MouseButton1Click:Connect(function()
          setValueAtPath(screenRecord.state, component.localSelectStatePath, item.id or item.label)
          updateScreen(screenRecord)
        end)
      end
    end
  end

  return {
    instance = container,
    update = function(screenState)
      local items = component.itemsBind and getValueAtPath(screenState, component.itemsBind) or component.items
      local selectedId = component.selectedBind and getValueAtPath(screenState, component.selectedBind) or component.bind and getValueAtPath(screenState, component.bind) or nil
      renderTabs(items, selectedId)
      setVisibility(container, component, items)
    end
  }
end

local function createImageComponent(parent, component)
  local image = Instance.new("ImageLabel")
  image.Name = component.id
  image.BackgroundTransparency = 1
  image.Size = resolveUdim2(component.layout, "size", UDim2.new(0, component.width or 64, 0, component.height or 64))
  image.Image = component.props and component.props.image or ""
  image.Parent = parent
  applyLayoutPosition(image, component)
  return {
    instance = image,
    update = function(screenState)
      local value = component.bind and getValueAtPath(screenState, component.bind)
      if typeof(value) == "string" then
        image.Image = value
      end
    end
  }
end

local function createContainerComponent(parent, component)
  local instance
  if component.kind == "ScrollArea" then
    instance = Instance.new("ScrollingFrame")
    instance.CanvasSize = UDim2.new(0, 0, 1, 0)
    instance.ScrollBarThickness = 6
    instance.AutomaticCanvasSize = Enum.AutomaticSize.Y
  else
    instance = Instance.new("Frame")
  end

  instance.Name = component.id
  instance.Size = resolveUdim2(component.layout, "size", UDim2.new(1, 0, 0, component.height or 120))
  instance.BackgroundColor3 = getTokenColor(component.style and component.style.surfaceToken, UiTheme.Colors.surface)
  instance.BackgroundTransparency = getSurfaceTransparency(component.kind, component.style, component.kind == "TopBar" and 0.02 or component.kind == "Toast" and 0.02 or 0.08)
  instance.ClipsDescendants = component.kind == "CardGrid" or component.kind == "DetailHeroCard"
  instance.Parent = parent
  applyLayoutPosition(instance, component)
  applyCorner(instance, component.style and component.style.radiusToken)
  applyStroke(instance, component.style)
  applyGradient(instance, component.style)
  if not component.layout or component.layout.flow == nil or component.layout.flow == "none" then
    applyPatternOverlay(instance, component.style)
  end
  applySkinImage(instance, component.style)
  if component.layout and component.layout.flow ~= nil then
    applyPadding(instance, component.style and component.style.paddingToken, getLayoutPadding(component.layout, component.style) or 10)
    configureContainerLayout(instance, component)
  end

  if component.kind == "Modal" or component.kind == "Dialog" then
    instance.AnchorPoint = Vector2.new(0.5, 0.5)
    instance.Position = resolveUdim2(component.layout, "position", UDim2.new(0.5, 0, 0.5, 0))
    instance.Size = resolveUdim2(component.layout, "size", UDim2.new(0, component.width or 340, 0, component.height or 180))
    instance.ZIndex = 20
  elseif component.kind == "Toast" then
    instance.AnchorPoint = Vector2.new(1, 0)
    instance.Position = resolveUdim2(component.layout, "position", UDim2.new(1, -24, 0, 24))
    instance.Size = resolveUdim2(component.layout, "size", UDim2.new(0, component.width or 260, 0, component.height or 80))
    instance.ZIndex = 15
  end

  local title
  if component.title or component.text then
    title = Instance.new("TextLabel")
    title.Name = component.id .. "_title"
    title.Size = UDim2.new(1, 0, 0, 20)
    title.BackgroundTransparency = 1
    title.TextXAlignment = Enum.TextXAlignment.Left
    title.TextColor3 = getTokenColor(component.style and component.style.textToken, UiTheme.Colors.text)
    title.Font = getFontForComponent(component, Enum.Font.GothamBold, Enum.Font.GothamMedium)
    title.TextSize = component.size or 16
    title.Text = component.title or component.text or component.id
    title.Parent = instance
    applyTextStroke(title, component.style)
  end

  local body
  if component.bind then
    body = Instance.new("TextLabel")
    body.Name = component.id .. "_body"
    body.Size = UDim2.new(1, 0, 0, component.height and math.max(component.height - 36, 20) or 48)
    body.BackgroundTransparency = 1
    body.TextWrapped = true
    body.TextXAlignment = Enum.TextXAlignment.Left
    body.TextYAlignment = Enum.TextYAlignment.Top
    body.TextColor3 = getTokenColor(component.style and component.style.textToken, UiTheme.Colors.muted)
    body.Font = getFontForComponent(component, Enum.Font.GothamMedium, Enum.Font.GothamMedium)
    body.TextSize = component.size or 14
    body.Text = component.text or ""
    body.Parent = instance
    applyTextStroke(body, component.style)
  end

  return {
    instance = instance,
    update = function(screenState)
      if title then
        local titleValue = component.titleBind and getValueAtPath(screenState, component.titleBind) or component.title or component.text or component.id
        title.Text = formatBoundValue(component, component.title or component.text, titleValue)
      end
      local value = component.bind and getValueAtPath(screenState, component.bind) or component.text or component.title
      if body then
        body.Text = formatBoundValue(component, component.text, value)
      end
      setVisibility(instance, component, value)
    end
  }
end

local function createPanelHeaderComponent(parent, component)
  local container = Instance.new("Frame")
  container.Name = component.id
  container.Size = resolveUdim2(component.layout, "size", UDim2.new(1, 0, 0, component.height or 60))
  container.BackgroundTransparency = 1
  container.Parent = parent

  local row = Instance.new("UIListLayout")
  row.FillDirection = Enum.FillDirection.Horizontal
  row.Padding = UDim.new(0, 16)
  row.VerticalAlignment = Enum.VerticalAlignment.Center
  row.SortOrder = Enum.SortOrder.LayoutOrder
  row.Parent = container

  local iconHolder = Instance.new("Frame")
  iconHolder.Name = "IconHolder"
  iconHolder.Size = UDim2.fromOffset(component.width or 52, component.width or 52)
  iconHolder.BackgroundColor3 = getTokenColor(component.style and component.style.accentToken, UiTheme.Colors.accent)
  iconHolder.Parent = container
  applyCorner(iconHolder, component.style and component.style.radiusToken)
  applyStroke(iconHolder, {
    borderToken = "stroke_dark",
    borderWidth = getTokenNumber("lightBorderWidth", 2)
  })
  applyGradient(iconHolder, component.style)

  local iconLabel = Instance.new("TextLabel")
  iconLabel.Name = "Icon"
  iconLabel.Size = UDim2.fromScale(1, 1)
  iconLabel.BackgroundTransparency = 1
  iconLabel.TextColor3 = getTokenColor(component.style and component.style.textToken, UiTheme.Colors.text)
  iconLabel.TextScaled = true
  iconLabel.Font = Enum.Font.GothamBold
  iconLabel.Text = component.props and component.props.iconText or ""
  iconLabel.Parent = iconHolder

  local title = Instance.new("TextLabel")
  title.Name = "Title"
  title.Size = UDim2.new(1, -((component.width or 52) + 16), 1, 0)
  title.BackgroundTransparency = 1
  applyTextAlignment(title, component)
  title.TextYAlignment = Enum.TextYAlignment.Center
  title.TextColor3 = getTokenColor(component.style and component.style.textToken, UiTheme.Colors.text)
  title.Font = getFontForComponent(component, Enum.Font.FredokaOne, Enum.Font.GothamBold)
  title.TextSize = component.size or 24
  title.Text = component.text or component.title or component.id
  title.Parent = container
  applyTextStroke(title, component.style)

  return {
    instance = container,
    update = function(screenState)
      local value = component.bind and getValueAtPath(screenState, component.bind) or component.text
      title.Text = formatBoundValue(component, component.text, value)
      setVisibility(container, component, value)
    end
  }
end

local function createStatCardComponent(parent, component)
  local card = Instance.new("Frame")
  card.Name = component.id
  card.Size = resolveUdim2(component.layout, "size", UDim2.new(0.5, -9, 0, component.height or 96))
  card.BackgroundColor3 = getTokenColor(component.style and component.style.surfaceToken, UiTheme.Colors.surface)
  card.BackgroundTransparency = getSurfaceTransparency(component.kind, component.style, 0.02)
  card.Parent = parent
  applyCorner(card, component.style and component.style.radiusToken)
  applyStroke(card, component.style)

  local padding = Instance.new("UIPadding")
  padding.PaddingTop = UDim.new(0, 16)
  padding.PaddingBottom = UDim.new(0, 16)
  padding.PaddingLeft = UDim.new(0, 18)
  padding.PaddingRight = UDim.new(0, 18)
  padding.Parent = card

  local layout = Instance.new("UIListLayout")
  layout.Padding = UDim.new(0, 10)
  layout.SortOrder = Enum.SortOrder.LayoutOrder
  layout.Parent = card

  local heading = Instance.new("TextLabel")
  heading.Name = "Heading"
  heading.Size = UDim2.new(1, 0, 0, 18)
  heading.BackgroundTransparency = 1
  heading.TextXAlignment = Enum.TextXAlignment.Left
  heading.TextColor3 = getTokenColor("text_dark_soft", UiTheme.Colors.muted)
  heading.Font = getFontForComponent({ weight = "bold", style = { fontPreset = "label" } }, Enum.Font.GothamBold, Enum.Font.GothamMedium)
  heading.TextSize = 14
  heading.Text = component.title or component.text or component.id
  heading.Parent = card

  local value = Instance.new("TextLabel")
  value.Name = "Value"
  value.Size = UDim2.new(1, 0, 0, 36)
  value.BackgroundTransparency = 1
  value.TextXAlignment = Enum.TextXAlignment.Left
  value.TextColor3 = getTokenColor(component.style and component.style.textToken, UiTheme.Colors.text)
  value.Font = getFontForComponent(component, Enum.Font.FredokaOne, Enum.Font.GothamBold)
  value.TextSize = component.size or 22
  value.Text = component.text or ""
  value.Parent = card
  applyTextStroke(value, component.style)

  return {
    instance = card,
    update = function(screenState)
      local boundValue = component.bind and getValueAtPath(screenState, component.bind) or component.text
      value.Text = formatBoundValue(component, component.text, boundValue)
      setVisibility(card, component, boundValue)
    end
  }
end

local function createDetailHeroCardComponent(parent, component)
  local card = Instance.new("Frame")
  card.Name = component.id
  card.Size = resolveUdim2(component.layout, "size", UDim2.new(1, 0, 0, component.height or 240))
  card.BackgroundColor3 = getTokenColor(component.style and component.style.surfaceToken, UiTheme.Colors.surface)
  card.BackgroundTransparency = getSurfaceTransparency(component.kind, component.style, 0.03)
  card.Parent = parent
  applyCorner(card, component.style and component.style.radiusToken)
  applyStroke(card, component.style)
  applyGradient(card, component.style)

  local iconHolder = Instance.new("Frame")
  iconHolder.Name = "Hero"
  iconHolder.AnchorPoint = Vector2.new(0.5, 0.5)
  iconHolder.Position = UDim2.new(0.5, 0, 0.56, 0)
  iconHolder.Size = UDim2.fromOffset(250, 206)
  iconHolder.BackgroundColor3 = getTokenColor("panel_cream", UiTheme.Colors.surface)
  iconHolder.BackgroundTransparency = 0.06
  iconHolder.Parent = card
  applyCorner(iconHolder, "cardRadius")
  applyStroke(iconHolder, {
    borderToken = "stroke_soft",
    borderWidth = getTokenNumber("lightBorderWidth", 2)
  })

  local icon = Instance.new("TextLabel")
  icon.Name = "Icon"
  icon.Size = UDim2.fromScale(1, 1)
  icon.BackgroundTransparency = 1
  icon.Text = ""
  icon.TextColor3 = getTokenColor("text_dark", UiTheme.Colors.text)
  icon.Font = Enum.Font.FredokaOne
  icon.TextScaled = true
  icon.Parent = iconHolder

  local badge = Instance.new("TextLabel")
  badge.Name = "Badge"
  badge.AnchorPoint = Vector2.new(1, 0)
  badge.Position = UDim2.new(1, -12, 0, 12)
  badge.Size = UDim2.fromOffset(184, 50)
  badge.BackgroundColor3 = getTokenColor("green_action", UiTheme.Colors.accent)
  badge.BackgroundTransparency = 0.04
  badge.Text = ""
  badge.TextColor3 = UiTheme.Colors.text
  badge.Font = Enum.Font.FredokaOne
  badge.TextSize = 18
  badge.Visible = false
  badge.Parent = card
  applyCorner(badge, "badgeRadius")
  applyStroke(badge, {
    borderToken = "stroke_dark",
    borderWidth = getTokenNumber("lightBorderWidth", 2)
  })
  applyTextStroke(badge, {
    textStrokeToken = "stroke_dark",
    textStrokeTransparency = 0
  })

  return {
    instance = card,
    update = function(screenState)
      local item = component.itemBind and getValueAtPath(screenState, component.itemBind) or nil
      icon.Text = typeof(item) == "table" and tostring(item.icon or "") or ""
      if typeof(item) == "table" then
        local rarityColor = rarityColorForItem(item)
        local stroke = card:FindFirstChildOfClass("UIStroke")
        if stroke then
          stroke.Color = rarityColor
        end
        badge.Text = item.statusLabel or ""
        badge.Visible = badge.Text ~= ""
      end
      setVisibility(card, component, item)
    end
  }
end

local function createGridLikeComponent(screenRecord, parent, component)
  local record = createContainerComponent(parent, component)
  local container = record.instance

  if not container:FindFirstChildOfClass("UIListLayout") and not container:FindFirstChildOfClass("UIGridLayout") then
    if component.kind == "InventoryGrid" or component.kind == "Grid" or component.kind == "CardGrid" then
      local grid = Instance.new("UIGridLayout")
      grid.CellPadding = UDim2.fromOffset((component.layout and component.layout.spacing) or 8, (component.layout and component.layout.spacing) or 8)
      grid.CellSize = UDim2.fromOffset((component.layout and component.layout.cellWidth) or 148, (component.layout and component.layout.cellHeight) or 72)
      grid.FillDirectionMaxCells = (component.layout and component.layout.columns) or 1
      grid.Parent = container
    else
      local list = Instance.new("UIListLayout")
      list.Padding = UDim.new(0, (component.layout and component.layout.spacing) or 6)
      list.SortOrder = Enum.SortOrder.LayoutOrder
      list.Parent = container
    end
  end

  local function itemMatchesSelection(item, selectedValue)
    if selectedValue == nil then
      return item.selected == true
    end
    if typeof(selectedValue) == "table" then
      local matchField = component.localSelectMatchField or "id"
      return selectedValue[matchField] ~= nil and selectedValue[matchField] == item[matchField]
    end
    return selectedValue == item.id or selectedValue == item.label
  end

  local function renderItems(items, selectedValue)
    clearDynamicChildren(container)
    local values = normalizeCollectionItems(items ~= nil and items or component.items or {}, component.emptyText)
    local capacity = component.capacity or #values
    for index, item in ipairs(values) do
      local isSelected = itemMatchesSelection(item, selectedValue)
      local card = component.localSelectStatePath and Instance.new("TextButton") or Instance.new("Frame")
      card.Name = string.format("Dynamic__%d", index)
      card.Size = UDim2.new(1, 0, 0, component.kind == "InventoryGrid" and 58 or component.kind == "CardGrid" and ((component.layout and component.layout.cellHeight) or 176) or 64)
      card.BackgroundColor3 = getTokenColor(component.style and component.style.surfaceToken, component.kind == "CardGrid" and getTokenColor("card", UiTheme.Colors.surface) or UiTheme.Colors.surface)
      card.BackgroundTransparency = component.kind == "CardGrid" and 0.02 or (isSelected and 0 or 0.04)
      card.ClipsDescendants = true
      card.Parent = container
      applyCorner(card, component.style and component.style.radiusToken)
      applyStroke(card, {
        borderToken = isSelected and (component.style and component.style.selectedBorderToken) or component.style and component.style.borderToken,
        borderWidth = isSelected and 3 or component.style and component.style.borderWidth,
        borderTransparency = component.style and component.style.borderTransparency
      })
      if card:IsA("TextButton") then
        card.Text = ""
        card.AutoButtonColor = false
        card.MouseButton1Click:Connect(function()
          setValueAtPath(screenRecord.state, component.localSelectStatePath, cloneTable(item))
          updateScreen(screenRecord)
        end)
      end

      if component.kind == "CardGrid" then
        local aspect = Instance.new("UIAspectRatioConstraint")
        aspect.AspectRatio = 1
        aspect.Parent = card

        local rarityBar = Instance.new("Frame")
        rarityBar.Name = "RarityBar"
        rarityBar.Size = UDim2.new(1, 0, 0, 8)
        rarityBar.Position = UDim2.new(0, 0, 0, 0)
        rarityBar.BackgroundColor3 = rarityColorForItem(item)
        rarityBar.BorderSizePixel = 0
        rarityBar.Parent = card

        local stars = Instance.new("TextLabel")
        stars.Name = "Stars"
        stars.Size = UDim2.new(0, 84, 0, 24)
        stars.Position = UDim2.fromOffset(12, 12)
        stars.BackgroundTransparency = 1
        stars.Text = item.rarityStars or item.badge or ""
        stars.TextXAlignment = Enum.TextXAlignment.Left
        stars.TextColor3 = rarityColorForItem(item)
        stars.Font = Enum.Font.GothamBold
        stars.TextSize = 16
        stars.Parent = card

        local status = Instance.new("TextLabel")
        status.Name = "Status"
        status.Size = UDim2.fromOffset(34, 34)
        status.Position = UDim2.new(1, -46, 0, 12)
        status.BackgroundColor3 = item.equipped and getTokenColor("accent", UiTheme.Colors.accent) or getTokenColor("surface_alt", UiTheme.Colors.surface)
        status.BackgroundTransparency = item.equipped and 0 or 0.22
        status.Text = item.equipped and "●" or ""
        status.TextColor3 = UiTheme.Colors.text
        status.Font = Enum.Font.GothamBold
        status.TextSize = 18
        status.Parent = card
        applyCorner(status, "badgeRadius")

        local icon = Instance.new("TextLabel")
        icon.Name = "Icon"
        icon.Size = UDim2.new(1, -32, 1, -48)
        icon.Position = UDim2.fromOffset(16, 26)
        icon.BackgroundTransparency = 1
        icon.Text = item.icon or ""
        icon.TextColor3 = getTokenColor("text_dark", UiTheme.Colors.text)
        icon.Font = Enum.Font.FredokaOne
        icon.TextScaled = true
        icon.Parent = card

        local quantity = Instance.new("TextLabel")
        quantity.Name = "Quantity"
        quantity.Size = UDim2.fromOffset(48, 40)
        quantity.Position = UDim2.new(1, -60, 1, -52)
        quantity.BackgroundColor3 = getTokenColor("panel_shell", UiTheme.Colors.surface)
        quantity.BackgroundTransparency = 0.03
        quantity.Text = item.quantity and item.quantity > 1 and tostring(item.quantity) or ""
        quantity.TextColor3 = getTokenColor("white_text", UiTheme.Colors.text)
        quantity.Font = Enum.Font.FredokaOne
        quantity.TextSize = 20
        quantity.Parent = card
        applyCorner(quantity, "badgeRadius")
        applyStroke(quantity, {
          borderToken = "stroke_dark",
          borderWidth = 2
        })
        applyTextStroke(quantity, {
          textStrokeToken = "stroke_dark",
          textStrokeTransparency = 0
        })
      else
        local padding = Instance.new("UIPadding")
        padding.PaddingTop = UDim.new(0, 8)
        padding.PaddingBottom = UDim.new(0, 8)
        padding.PaddingLeft = UDim.new(0, 10)
        padding.PaddingRight = UDim.new(0, 10)
        padding.Parent = card

        local layout = Instance.new("UIListLayout")
        layout.Padding = UDim.new(0, 2)
        layout.SortOrder = Enum.SortOrder.LayoutOrder
        layout.Parent = card

        local title = Instance.new("TextLabel")
        title.Name = "Title"
        title.Size = UDim2.new(1, 0, 0, 18)
        title.BackgroundTransparency = 1
        title.TextXAlignment = Enum.TextXAlignment.Left
        title.TextColor3 = UiTheme.Colors.text
        title.Font = Enum.Font.GothamBold
        title.TextSize = 14
        title.Text = item.label
        title.Parent = card
        applyTextStroke(title, component.style)

        if item.icon then
          local icon = Instance.new("TextLabel")
          icon.Name = "Icon"
          icon.Size = UDim2.new(1, 0, 0, component.kind == "InventoryGrid" and 44 or 20)
          icon.BackgroundTransparency = 1
          icon.Text = item.icon
          icon.TextXAlignment = Enum.TextXAlignment.Left
          icon.TextColor3 = UiTheme.Colors.text
          icon.Font = Enum.Font.GothamBold
          icon.TextSize = component.kind == "InventoryGrid" and 30 or 18
          icon.Parent = card
          applyTextStroke(icon, component.style)
        end

        if item.value ~= nil or item.badge ~= nil then
          local value = Instance.new("TextLabel")
          value.Name = "Value"
          value.Size = UDim2.new(1, 0, 0, 16)
          value.BackgroundTransparency = 1
          value.TextXAlignment = Enum.TextXAlignment.Left
          value.TextColor3 = UiTheme.Colors.accent
          value.Font = Enum.Font.GothamMedium
          value.TextSize = 12
          local valueText = item.value ~= nil and tostring(item.value) or ""
          if item.badge then
            valueText = valueText ~= "" and string.format("%s  |  %s", item.badge, valueText) or item.badge
          end
          value.Text = valueText
          value.Parent = card
          applyTextStroke(value, component.style)
        end

        if item.description ~= "" then
          local description = Instance.new("TextLabel")
          description.Name = "Description"
          description.Size = UDim2.new(1, 0, 0, 28)
          description.BackgroundTransparency = 1
          description.TextXAlignment = Enum.TextXAlignment.Left
          description.TextYAlignment = Enum.TextYAlignment.Top
          description.TextWrapped = true
          description.TextColor3 = UiTheme.Colors.muted
          description.Font = Enum.Font.GothamMedium
          description.TextSize = 12
          description.Text = item.description
          description.Parent = card
          applyTextStroke(description, component.style)
        end
      end
    end

    if component.kind == "CardGrid" and capacity > #values then
      for index = #values + 1, capacity do
        local placeholder = Instance.new("Frame")
        placeholder.Name = string.format("Dynamic__%d", index)
        placeholder.Size = UDim2.new(1, 0, 0, (component.layout and component.layout.cellHeight) or 176)
        placeholder.BackgroundColor3 = getTokenColor("slot_placeholder", UiTheme.Colors.surface)
        placeholder.BackgroundTransparency = 0.18
        placeholder.Parent = container
        applyCorner(placeholder, component.style and component.style.radiusToken)
        applyStroke(placeholder, {
          borderToken = "stroke_soft",
          borderWidth = 2,
          borderTransparency = 0.35
        })
      end
    end
  end

  return {
    instance = container,
    update = function(screenState)
      record.update(screenState)
      local items = component.itemsBind and getValueAtPath(screenState, component.itemsBind) or component.items
      local selectedValue = component.localSelectStatePath and getValueAtPath(screenState, component.localSelectStatePath) or nil
      renderItems(items, selectedValue)
      setVisibility(container, component, items)
    end
  }
end

updateScreen = function(screenRecord)
  for _, widget in pairs(screenRecord.widgets) do
    widget.update(screenRecord.state)
  end
end

local function applyVisibilityStatePath(screenSpec, screenRecord, visible)
  local path = screenSpec.visibilityStatePath
  if not path or path == "" then
    return
  end
  if not screenRecord or not screenRecord.state then
    return
  end
  setValueAtPath(screenRecord.state, path, visible)
  if updateScreen then
    updateScreen(screenRecord)
  end
end

local function subscribeScreen(screenRecord, screenSpec)
  if not screenSpec.stateRemote then
    return
  end

  local remotes = ReplicatedStorage:FindFirstChild("Remotes")
  local remote = remotes and remotes:FindFirstChild(screenSpec.stateRemote)
  if not remote or not remote:IsA("RemoteEvent") then
    return
  end

  screenRecord.connection = remote.OnClientEvent:Connect(function(payload)
    if typeof(payload) == "table" then
      for key, value in pairs(payload) do
        screenRecord.state[key] = value
      end
      updateScreen(screenRecord)
    end
  end)
end

local function buildComponentLookup(screenSpec)
  local byId = {}
  local referenced = {}

  for _, component in ipairs(screenSpec.components or {}) do
    byId[component.id] = component
    for _, childId in ipairs(component.children or {}) do
      referenced[childId] = true
    end
    if component.parent then
      referenced[component.id] = true
    end
  end

  for _, component in ipairs(screenSpec.components or {}) do
    if component.parent and byId[component.parent] then
      byId[component.parent].children = byId[component.parent].children or {}
      local alreadyLinked = false
      for _, childId in ipairs(byId[component.parent].children) do
        if childId == component.id then
          alreadyLinked = true
          break
        end
      end
      if not alreadyLinked then
        table.insert(byId[component.parent].children, component.id)
      end
    end
  end

  local rootIds = {}
  for _, component in ipairs(screenSpec.components or {}) do
    if not component.parent and not referenced[component.id] then
      table.insert(rootIds, component.id)
    end
  end

  return byId, rootIds
end

local function createWidget(screenRecord, parent, component)
  local resolvedComponent = cloneTable(component)
  resolvedComponent.style = resolveStyle(component.style)
  component = resolvedComponent
  if component.kind == "Text" or component.kind == "Badge" or component.kind == "SectionHeader" or component.kind == "PillBadge" or component.kind == "IconBadge" then
    return createTextLike(parent, component)
  end
  if component.kind == "Button" or component.kind == "IconButton" then
    return createButtonComponent(parent, component)
  end
  if component.kind == "PanelHeader" then
    return createPanelHeaderComponent(parent, component)
  end
  if component.kind == "StatCard" then
    return createStatCardComponent(parent, component)
  end
  if component.kind == "DetailHeroCard" then
    return createDetailHeroCardComponent(parent, component)
  end
  if component.kind == "Tabs" then
    return createTabsComponent(screenRecord, parent, component)
  end
  if component.kind == "ProgressBar" or component.kind == "CurrencyBar" then
    return createProgressBarComponent(parent, component)
  end
  if component.kind == "List" then
    return createListComponent(parent, component)
  end
  if component.kind == "Image" then
    return createImageComponent(parent, component)
  end
  if component.kind == "Grid" or component.kind == "InventoryGrid" or component.kind == "ItemSlot" or component.kind == "ShopOfferCard" or component.kind == "QuestRow" or component.kind == "CardGrid" or component.kind == "InventoryItemCard" or component.kind == "EmptyItemSlot" then
    return createGridLikeComponent(screenRecord, parent, component)
  end
  return createContainerComponent(parent, component)
end

local function mountComponentTree(screenRecord, parent, componentLookup, componentId)
  local component = componentLookup[componentId]
  if not component then
    return
  end

  local widget = createWidget(screenRecord, parent, component)
  if widget then
    if widget.instance and widget.instance:IsA("GuiObject") then
      widget.instance.LayoutOrder = screenRecord.nextLayoutOrder or 0
      screenRecord.nextLayoutOrder = (screenRecord.nextLayoutOrder or 0) + 1
    end
    screenRecord.widgets[component.id] = widget
    parent = widget.instance or parent
  end

  for _, childId in ipairs(component.children or {}) do
    mountComponentTree(screenRecord, parent, componentLookup, childId)
  end
end

local function ensureScreen(screenSpec)
  if state.screens[screenSpec.id] then
    return state.screens[screenSpec.id].gui
  end

  local playerGui = getPlayerGui()
  if not playerGui then
    return nil
  end

  local layout = screenSpec.layout or {}
  local viewport = workspace.CurrentCamera and workspace.CurrentCamera.ViewportSize or Vector2.new(layout.width or 430, layout.height or 150)
  local availableWidth = viewport.X and viewport.X > 200 and (viewport.X - 96) or (layout.width or layout.maxWidth or 430)
  local availableHeight = viewport.Y and viewport.Y > 200 and (viewport.Y - 96) or (layout.height or layout.maxHeight or 150)
  local authoredWidth = layout.maxWidth or layout.width or availableWidth
  local authoredHeight = layout.maxHeight or layout.height or availableHeight
  local fitWidth = math.max(math.floor(availableWidth * 0.84), 320)
  local fitHeight = math.max(math.floor(availableHeight * 0.84), 220)
  local shellWidth = math.min(authoredWidth, fitWidth)
  local shellHeight = math.min(authoredHeight, fitHeight)
  local shellScale = math.min(shellWidth / authoredWidth, shellHeight / authoredHeight)
  local gui = Instance.new("ScreenGui")
  gui.Name = screenSpec.name or screenSpec.id
  gui.ResetOnSpawn = false
  gui.IgnoreGuiInset = not (screenSpec.safeArea == true)
  gui.Parent = playerGui

  local panel = Instance.new("Frame")
  panel.Name = "Panel"
  panel.Size = resolveUdim2(layout, "size", UDim2.fromOffset(authoredWidth, authoredHeight))
  panel.Position = resolveUdim2(layout, "position", UDim2.fromOffset(layout.x or 20, layout.y or 20))
  panel.AnchorPoint = Vector2.new(layout.anchorX or 0, layout.anchorY or 0)
  panel.BackgroundColor3 = getTokenColor(screenSpec.style and screenSpec.style.surfaceToken, UiTheme.Colors.background)
  panel.BackgroundTransparency = getSurfaceTransparency("ScreenRoot", screenSpec.style, 0.12)
  panel.Parent = gui
  applyCorner(panel, screenSpec.style and screenSpec.style.radiusToken)
  applyStroke(panel, screenSpec.style)
  applyGradient(panel, screenSpec.style)

  if shellScale < 0.999 then
    local uiScale = Instance.new("UIScale")
    uiScale.Scale = shellScale
    uiScale.Parent = panel
  end

  applyPadding(panel, screenSpec.style and screenSpec.style.paddingToken, layout.padding or UiTheme.Padding)
  if layout.flow ~= nil then
    configureContainerLayout(panel, {
      layout = {
        flow = layout.flow,
        spacing = layout.spacing or 8
      }
    })
  end

  local screenRecord = {
    gui = gui,
    widgets = {},
    state = cloneTable(screenSpec.initialState or {}),
    nextLayoutOrder = 0,
    visible = true
  }

  local componentLookup, rootIds = buildComponentLookup(screenSpec)
  for _, rootId in ipairs(rootIds) do
    mountComponentTree(screenRecord, panel, componentLookup, rootId)
  end

  updateScreen(screenRecord)
  subscribeScreen(screenRecord, screenSpec)

  state.screens[screenSpec.id] = screenRecord

  local initialVisible = true
  if screenSpec.defaultVisible == false then
    initialVisible = false
  end
  gui.Enabled = initialVisible
  screenRecord.visible = initialVisible

  return gui
end

local function findScreenSpec(screenId)
  for _, screenSpec in ipairs(getScreenSpecs()) do
    if screenSpec.id == screenId then
      return screenSpec
    end
  end
  return nil
end

function UiRuntimeController.IsScreenVisible(screenId)
  local record = state.screens[screenId]
  if record then
    if record.visible ~= nil then
      return record.visible == true
    end
    return record.gui and record.gui.Enabled == true or false
  end
  return false
end

function UiRuntimeController.SetScreenVisibility(screenId, visible)
  visible = visible == true
  local record = state.screens[screenId]
  if not record then
    local screenSpec = findScreenSpec(screenId)
    if not screenSpec then
      return false
    end
    ensureScreen(screenSpec)
    record = state.screens[screenId]
    if not record then
      return false
    end
  end
  if record.gui then
    record.gui.Enabled = visible
  end
  record.visible = visible
  local screenSpec = findScreenSpec(screenId)
  if screenSpec then
    applyVisibilityStatePath(screenSpec, record, visible)
  end
  return visible
end

function UiRuntimeController.ToggleScreenVisibility(screenId)
  local current = UiRuntimeController.IsScreenVisible(screenId)
  return UiRuntimeController.SetScreenVisibility(screenId, not current)
end

function UiRuntimeController.Initialize(_context)
  for _, screenSpec in ipairs(getScreenSpecs()) do
    if screenSpec.autoRender == true or screenSpec.defaultVisible == true then
      ensureScreen(screenSpec)
    end
  end
end

function UiRuntimeController.Start(_context)
end

return UiRuntimeController
`;
    case "InputContextController":
      return `--!strict
local ContextActionService = game:GetService("ContextActionService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local InputActions = require(ReplicatedStorage.Shared.Modules.InputActions)

local InputContextController = {
  Name = "InputContextController",
  FeatureId = "system:input"
}

local currentContext = InputActions.DefaultContext
local contextStack = { InputActions.DefaultContext }

local function noopAction(_actionName, _inputState, _inputObject)
  return Enum.ContextActionResult.Pass
end

local function unbindAll()
  for actionName in pairs(InputActions.Actions) do
    ContextActionService:UnbindAction(actionName)
  end
end

local function bindContext(contextName)
  unbindAll()
  local allowedActions = {}
  for _, actionName in ipairs(InputActions.Contexts[contextName] or {}) do
    allowedActions[actionName] = true
  end

  for actionName, actionDefinition in pairs(InputActions.Actions) do
    if allowedActions[actionName] then
      local keys = {}
      for _, keyCode in ipairs(actionDefinition.bindings or {}) do
        table.insert(keys, keyCode)
      end
      if #keys > 0 then
        ContextActionService:BindAction(actionName, noopAction, false, unpack(keys))
      end
    end
  end
end

function InputContextController.Initialize(_context)
  bindContext(currentContext)
end

function InputContextController.Start(_context)
end

function InputContextController.SetContext(contextName)
  currentContext = contextName
  contextStack[#contextStack] = contextName
  bindContext(contextName)
end

function InputContextController.PushContext(contextName)
  table.insert(contextStack, contextName)
  currentContext = contextName
  bindContext(contextName)
end

function InputContextController.PopContext()
  if #contextStack > 1 then
    table.remove(contextStack, #contextStack)
  end
  currentContext = contextStack[#contextStack]
  bindContext(currentContext)
  return currentContext
end

function InputContextController.GetContext()
  return currentContext
end

return InputContextController
`;
    default:
      return null;
  }
}
