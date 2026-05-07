--!nonstrict

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local DayConfig = require(ReplicatedStorage.Shared.Modules.DayConfig)
local LootConfig = require(ReplicatedStorage.Shared.Modules.LootConfig)
local EscapeConfig = require(ReplicatedStorage.Shared.Modules.EscapeConfig)
local ClickerConfig = require(ReplicatedStorage.Shared.Modules.ClickerConfig)

local EnvironmentBuilder = {}

local function ensureFolder(parent, name)
  local folder = parent:FindFirstChild(name)
  if folder then
    return folder
  end

  folder = Instance.new("Folder")
  folder.Name = name
  folder.Parent = parent
  return folder
end

local function ensurePart(parent, name, properties)
  local part = parent:FindFirstChild(name)
  if not part then
    part = Instance.new("Part")
    part.Name = name
    part.Parent = parent
  end

  for key, value in pairs(properties) do
    part[key] = value
  end

  return part
end

local function ensurePrompt(part, name, actionText, objectText, holdDuration)
  local prompt = part:FindFirstChild(name)
  if not prompt then
    prompt = Instance.new("ProximityPrompt")
    prompt.Name = name
    prompt.Parent = part
  end

  prompt.ActionText = actionText
  prompt.ObjectText = objectText
  prompt.HoldDuration = holdDuration or 0
  prompt.MaxActivationDistance = 10
  prompt.RequiresLineOfSight = false
  return prompt
end

local function ensureMarker(parent, name, position)
  return ensurePart(parent, name, {
    Anchored = true,
    CanCollide = false,
    Transparency = 1,
    Size = Vector3.new(1, 1, 1),
    Position = position
  })
end

function EnvironmentBuilder.EnsureWorld()
  local root = ensureFolder(Workspace, "EchohuntGenerated")

  ensurePart(root, "SharedFloor", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.Concrete,
    Color = Color3.fromRGB(72, 71, 76),
    Size = Vector3.new(320, 2, 120),
    Position = Vector3.new(120, 0, 0)
  })

  local hub = ensureFolder(root, "Hub")
  local day = ensureFolder(root, "Day1")
  local safeRoom = ensureFolder(root, "SafeRoom")
  local interactables = ensureFolder(root, "Interactables")

  ensurePart(hub, "HubPad", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.SmoothPlastic,
    Color = Color3.fromRGB(240, 198, 67),
    Size = Vector3.new(16, 1, 16),
    Position = Vector3.new(0, 1.5, 0)
  })

  local queueStand = ensurePart(interactables, "QueueStand", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.Metal,
    Color = Color3.fromRGB(229, 184, 59),
    Size = Vector3.new(6, 6, 6),
    Position = Vector3.new(0, 4, -10)
  })
  local queuePrompt = ensurePrompt(queueStand, "QueuePrompt", "Queue For Day 1", "Alarm Lever", 0.4)

  ensurePart(day, "ProductionFloor", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.Metal,
    Color = Color3.fromRGB(84, 87, 95),
    Size = Vector3.new(120, 1, 80),
    Position = Vector3.new(168, 1.5, 0)
  })

  ensurePart(day, "AssemblyWall", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.DiamondPlate,
    Color = Color3.fromRGB(58, 63, 74),
    Size = Vector3.new(4, 16, 28),
    Position = Vector3.new(168, 8, 0)
  })

  local locker = ensurePart(interactables, "Locker", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.Metal,
    Color = Color3.fromRGB(93, 108, 123),
    Size = Vector3.new(6, 10, 6),
    Position = Vector3.new(150, 5, 20)
  })
  local lockerPrompt = ensurePrompt(locker, "LockerPrompt", "Hide", "Storage Locker", 0.25)
  local lockerInside = ensureMarker(interactables, "LockerInside", Vector3.new(150, 5, 20))
  local lockerOutside = ensureMarker(interactables, "LockerOutside", Vector3.new(150, 5, 28))

  local exitDoor = ensurePart(interactables, "ExitDoor", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.Neon,
    Color = Color3.fromRGB(174, 45, 45),
    Size = Vector3.new(10, 12, 2),
    Position = EscapeConfig.ExitPosition
  })
  local exitPrompt = ensurePrompt(
    exitDoor,
    "ExitPrompt",
    EscapeConfig.ExitPromptTextLocked,
    "Factory Exit",
    EscapeConfig.ExitHoldDuration
  )

  local keyFolder = ensureFolder(day, "KeySpawns")
  local keySpawns = {}
  for index, position in ipairs(LootConfig.KeySpawns) do
    keySpawns[index] = ensureMarker(keyFolder, string.format("KeySpawn_%d", index), position)
  end

  local patrolFolder = ensureFolder(day, "PatrolPoints")
  local patrolPoints = {}
  for index, position in ipairs(ClickerConfig.PatrolPoints) do
    patrolPoints[index] = ensureMarker(patrolFolder, string.format("Patrol_%d", index), position)
  end

  local clicker = ensurePart(day, "ClickerCore", {
    Anchored = true,
    CanCollide = false,
    Shape = Enum.PartType.Ball,
    Material = Enum.Material.Neon,
    Color = Color3.fromRGB(226, 71, 87),
    Size = Vector3.new(4, 4, 4),
    Position = ClickerConfig.SpawnPosition
  })

  ensurePart(safeRoom, "SafeRoomFloor", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.WoodPlanks,
    Color = Color3.fromRGB(110, 79, 63),
    Size = Vector3.new(44, 1, 28),
    Position = Vector3.new(246, 1.5, 0)
  })

  local hubSpawn = ensureMarker(root, "HubSpawn", DayConfig.HubSpawn)
  local safeSpawn = ensureMarker(root, "SafeSpawn", DayConfig.SafeRoomSpawn)

  local daySpawns = {}
  for index, position in ipairs(DayConfig.DaySpawns) do
    daySpawns[index] = ensureMarker(root, string.format("DaySpawn_%d", index), position)
  end

  return {
    root = root,
    hub = hub,
    day = day,
    safeRoom = safeRoom,
    queuePrompt = queuePrompt,
    exitPrompt = exitPrompt,
    lockerPrompt = lockerPrompt,
    lockerInside = lockerInside,
    lockerOutside = lockerOutside,
    clicker = clicker,
    exitDoor = exitDoor,
    keyFolder = keyFolder,
    keySpawns = keySpawns,
    patrolPoints = patrolPoints,
    hubSpawn = hubSpawn,
    daySpawns = daySpawns,
    safeSpawn = safeSpawn
  }
end

return EnvironmentBuilder
