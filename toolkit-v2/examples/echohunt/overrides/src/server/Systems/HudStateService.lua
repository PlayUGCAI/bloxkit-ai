--!nonstrict

local Players = game:GetService("Players")
local RuntimeState = require(script.Parent.RuntimeState)

local HudStateService = {
  Name = "HudStateService",
  FeatureId = "ui_hud"
}

local function buildHudPayload(player)
  local state = RuntimeState.GetState()
  local playerState = RuntimeState.GetPlayerState(player)
  local humanoid = player.Character and player.Character:FindFirstChildOfClass("Humanoid")

  return {
    status = state.roundState,
    objective = state.objective,
    keyText = string.format("Keys: %d/%d", state.collectedKeys, state.totalKeys),
    healthText = string.format("Health: %d", math.floor(humanoid and humanoid.Health or 100)),
    healthPercent = humanoid and humanoid.MaxHealth > 0 and (humanoid.Health / humanoid.MaxHealth) or 1,
    threat = string.format("Threat: %s", state.threat),
    hidden = playerState.hidden,
    queueText = string.format("Queue: %d players", #RuntimeState.GetQueuedPlayers()),
    inventoryText = string.format("Inventory: %d keys", playerState.keys)
  }
end

function HudStateService.PushToPlayer(player)
  RuntimeState.FireClient(player, "HudStateChanged", buildHudPayload(player))
  RuntimeState.FireClient(player, "InventoryUpdated", {
    inventoryText = buildHudPayload(player).inventoryText
  })
end

function HudStateService.PushAll()
  for _, player in ipairs(RuntimeState.GetAllPlayers()) do
    HudStateService.PushToPlayer(player)
  end
end

function HudStateService.Initialize(context)
  RuntimeState.Initialize(context)
  for _, player in ipairs(Players:GetPlayers()) do
    HudStateService.PushToPlayer(player)
  end
end

function HudStateService.Start(_context)
  Players.PlayerAdded:Connect(function(player)
    player.CharacterAdded:Connect(function(character)
      local humanoid = character:FindFirstChildOfClass("Humanoid")
      if humanoid then
        humanoid.HealthChanged:Connect(function()
          HudStateService.PushToPlayer(player)
        end)
      end

      task.defer(function()
        HudStateService.PushToPlayer(player)
      end)
    end)

    task.defer(function()
      HudStateService.PushToPlayer(player)
    end)
  end)
end

return HudStateService
