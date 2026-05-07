--!nonstrict

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local StarterConfig = require(ReplicatedStorage.Shared.Modules.StarterConfig)

local StarterWorldService = {
  Name = "StarterWorldService",
  FeatureId = "starter_world"
}

local function ensurePart(parent, name, properties)
  local instance = parent:FindFirstChild(name)
  if not instance then
    instance = Instance.new(properties.ClassName or "Part")
    instance.Name = name
    instance.Parent = parent
  end

  for key, value in pairs(properties) do
    if key ~= "ClassName" then
      instance[key] = value
    end
  end

  return instance
end

function StarterWorldService.Initialize(_context)
  local root = Workspace:FindFirstChild("GeneratedWorld")
  if not root then
    root = Instance.new("Folder")
    root.Name = "GeneratedWorld"
    root.Parent = Workspace
  end

  ensurePart(root, "Baseplate", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.Slate,
    Color = Color3.fromRGB(62, 69, 82),
    Size = Vector3.new(160, 2, 160),
    Position = Vector3.new(0, 0, 0)
  })

  ensurePart(root, "Spawn", {
    ClassName = "SpawnLocation",
    Anchored = true,
    CanCollide = true,
    Neutral = true,
    Material = Enum.Material.Neon,
    Color = Color3.fromRGB(91, 167, 255),
    Size = Vector3.new(8, 1, 8),
    Position = StarterConfig.SpawnPosition
  })

  ensurePart(root, "WelcomeMarker", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.SmoothPlastic,
    Color = Color3.fromRGB(240, 198, 67),
    Size = Vector3.new(18, 10, 1),
    Position = Vector3.new(0, 7, -18)
  })
end

function StarterWorldService.Start(_context)
end

return StarterWorldService
