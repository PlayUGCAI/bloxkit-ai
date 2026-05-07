--!nonstrict

local Workspace = game:GetService("Workspace")
local RuntimeState = require(script.Parent.RuntimeState)

local DetectionService = {
  Name = "DetectionService",
  FeatureId = "clicker_ai"
}

local function getRootPart(player)
  local character = player.Character
  if not character then
    return nil
  end
  return character:FindFirstChild("HumanoidRootPart")
end

function DetectionService.GetVisiblePlayers(origin, clickerPart)
  local visiblePlayers = {}

  for _, player in ipairs(RuntimeState.GetAlivePlayers()) do
    local rootPart = getRootPart(player)
    if rootPart and not RuntimeState.IsHidden(player) then
      local direction = rootPart.Position - origin
      local params = RaycastParams.new()
      params.FilterType = Enum.RaycastFilterType.Exclude
      params.FilterDescendantsInstances = { clickerPart, player.Character }

      local rayResult = Workspace:Raycast(origin, direction, params)
      if rayResult == nil then
        table.insert(visiblePlayers, player)
      end
    end
  end

  return visiblePlayers
end

function DetectionService.GetNearestPlayer(origin, candidates)
  local nearestPlayer = nil
  local nearestDistance = math.huge

  for _, player in ipairs(candidates) do
    local rootPart = getRootPart(player)
    if rootPart then
      local distance = (rootPart.Position - origin).Magnitude
      if distance < nearestDistance then
        nearestDistance = distance
        nearestPlayer = player
      end
    end
  end

  return nearestPlayer, nearestDistance
end

function DetectionService.Initialize(context)
  RuntimeState.Initialize(context)
end

function DetectionService.Start(_context)
end

return DetectionService
