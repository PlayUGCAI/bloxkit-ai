--!strict

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local TravelService = require(script.Parent.TravelService)
local ZoneService = require(script.Parent.ZoneService)

local TravelShowcaseService = {
  Name = "TravelShowcaseService",
  FeatureId = "travel_showcase"
}

local PLACE_ORDER = { "hub", "gallery_wing", "control_room" }
local PLACE_PROGRESS = {
  hub = 0.1,
  gallery_wing = 0.55,
  control_room = 1
}
local stateByUserId = {}

local function getRemote(name)
  local remotes = ReplicatedStorage:FindFirstChild("Remotes")
  return remotes and remotes:FindFirstChild(name)
end

local function buildWorld()
  local world = Workspace:FindFirstChild("PortalPlazaWorld")
  if world then
    return world
  end

  world = Instance.new("Folder")
  world.Name = "PortalPlazaWorld"
  world.Parent = Workspace

  local base = Instance.new("Part")
  base.Name = "PlazaBase"
  base.Size = Vector3.new(180, 2, 180)
  base.Anchored = true
  base.Position = Vector3.new(0, -2, 0)
  base.Material = Enum.Material.SmoothPlastic
  base.Color = Color3.fromRGB(31, 38, 53)
  base.Parent = world

  local status = Instance.new("Part")
  status.Name = "StatusBoard"
  status.Size = Vector3.new(24, 12, 1)
  status.Anchored = true
  status.Position = Vector3.new(0, 12, -60)
  status.Material = Enum.Material.Neon
  status.Color = Color3.fromRGB(91, 167, 255)
  status.Parent = world

  local portals = Instance.new("Folder")
  portals.Name = "Portals"
  portals.Parent = world

  local definitions = {
    hub = Vector3.new(0, 2, 0),
    gallery_wing = Vector3.new(-38, 2, 18),
    control_room = Vector3.new(38, 2, 18)
  }

  for placeId, position in pairs(definitions) do
    local pad = Instance.new("Part")
    pad.Name = placeId
    pad.Size = Vector3.new(14, 1, 14)
    pad.Anchored = true
    pad.Position = position
    pad.Material = Enum.Material.Neon
    pad.Color = Color3.fromRGB(75, 118, 221)
    pad.Parent = portals
  end

  local spawn = Instance.new("SpawnLocation")
  spawn.Name = "Spawn"
  spawn.Anchored = true
  spawn.Size = Vector3.new(10, 1, 10)
  spawn.Position = Vector3.new(0, 1, 0)
  spawn.Neutral = true
  spawn.Parent = world

  return world
end

local function getPlaceRows()
  local rows = {}
  for _, place in ipairs(TravelService.GetTravelManifest()) do
    table.insert(rows, {
      id = place.id,
      label = place.travelLabel or place.name or place.id,
      value = string.upper(place.role or "subplace"),
      description = string.format("Targets: %s", table.concat(place.teleportTargets or {}, ", ")),
      badge = place.publishedTravelEnabled and "Published" or "Local"
    })
  end
  return rows
end

local function getRouteCards(fromPlaceId)
  local cards = {}
  local place = TravelService.GetPlaceDefinition(fromPlaceId)
  for _, targetId in ipairs(place and place.teleportTargets or {}) do
    local target = TravelService.GetPlaceDefinition(targetId)
    table.insert(cards, {
      id = string.format("%s_to_%s", fromPlaceId, targetId),
      label = string.format("Travel to %s", target and (target.travelLabel or target.name) or targetId),
      value = "Local route",
      description = "Preview route generated from place spec metadata.",
      badge = "Travel"
    })
  end
  return cards
end

local function serializePublishedPreview(preview)
  if not preview then
    return "Published teleport preview pending configuration."
  end

  local contextCount = 0
  for _ in pairs(preview.context or {}) do
    contextCount += 1
  end

  return string.format(
    "Mode: %s | Target PlaceId: %s | Label: %s | Context keys: %d",
    tostring(preview.mode),
    tostring(preview.targetPublishedPlaceId),
    tostring(preview.label),
    contextCount
  )
end

local function buildState(player)
  local existing = stateByUserId[player.UserId] or {}
  local currentPlaceId = existing.currentPlaceId or TravelService.GetCurrentPlace(player) or "hub"
  local place = TravelService.GetPlaceDefinition(currentPlaceId)
  local previewTarget = place and place.teleportTargets and place.teleportTargets[1]
  local preview = previewTarget and TravelService.BuildPublishedTravelRequest(currentPlaceId, previewTarget, {
    source = "travel_showcase_preview"
  }) or nil

  local tags = {}
  for _, tag in ipairs(place and place.tags or {}) do
    table.insert(tags, {
      label = tag,
      badge = "tag"
    })
  end

  return {
    currentPlaceId = currentPlaceId,
    currentPlaceName = place and (place.travelLabel or place.name) or currentPlaceId,
    travelStatus = string.format("Current place: %s", place and (place.travelLabel or place.name) or currentPlaceId),
    travelProgress = PLACE_PROGRESS[currentPlaceId] or 0,
    routeRows = getPlaceRows(),
    routeCards = getRouteCards(currentPlaceId),
    placeTags = tags,
    publishedSummary = serializePublishedPreview(preview),
    publishedPreview = preview
  }
end

local function syncState(player)
  local nextState = buildState(player)
  stateByUserId[player.UserId] = nextState

  local remote = getRemote("TravelShowcaseStateChanged")
  if remote then
    remote:FireClient(player, nextState)
  end

  return nextState
end

local function moveCharacterToPlace(player, placeId)
  local world = Workspace:FindFirstChild("PortalPlazaWorld")
  local portals = world and world:FindFirstChild("Portals")
  local target = portals and portals:FindFirstChild(placeId)
  local character = player.Character
  local rootPart = character and character:FindFirstChild("HumanoidRootPart")
  if target and rootPart then
    rootPart.CFrame = target.CFrame + Vector3.new(0, 4, 0)
  end
end

local function handleAction(player, payload)
  if type(payload) ~= "table" then
    return syncState(player)
  end

  local action = payload.action
  if action == "travel_to" then
    local fromPlaceId = (stateByUserId[player.UserId] and stateByUserId[player.UserId].currentPlaceId) or "hub"
    local toPlaceId = payload.placeId
    if TravelService.BeginLocalTravel(player, fromPlaceId, toPlaceId, { source = "travel_showcase" }) then
      TravelService.CompleteLocalTravel(player)
      ZoneService.SetPlayerZone(player, toPlaceId, "travel_showcase")
      moveCharacterToPlace(player, toPlaceId)
    end
    return syncState(player)
  end

  if action == "published_preview" then
    return buildState(player).publishedPreview
  end

  if action == "seed_demo_state" then
    return syncState(player)
  end

  return syncState(player)
end

function TravelShowcaseService.Initialize(_context)
  buildWorld()

  local actionRemote = getRemote("TravelShowcaseAction")
  if actionRemote and actionRemote:IsA("RemoteFunction") then
    actionRemote.OnServerInvoke = handleAction
  end

  Players.PlayerAdded:Connect(function(player)
    stateByUserId[player.UserId] = { currentPlaceId = "hub" }
    player.CharacterAdded:Connect(function()
      task.wait(0.1)
      moveCharacterToPlace(player, (stateByUserId[player.UserId] and stateByUserId[player.UserId].currentPlaceId) or "hub")
      syncState(player)
    end)
    task.defer(function()
      syncState(player)
    end)
  end)

  Players.PlayerRemoving:Connect(function(player)
    stateByUserId[player.UserId] = nil
  end)
end

function TravelShowcaseService.Start(_context)
  for _, player in ipairs(Players:GetPlayers()) do
    stateByUserId[player.UserId] = stateByUserId[player.UserId] or { currentPlaceId = "hub" }
    moveCharacterToPlace(player, stateByUserId[player.UserId].currentPlaceId)
    syncState(player)
  end
end

return TravelShowcaseService
