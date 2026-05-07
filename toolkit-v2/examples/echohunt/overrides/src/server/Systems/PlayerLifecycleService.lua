--!nonstrict

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local DayConfig = require(ReplicatedStorage.Shared.Modules.DayConfig)
local RuntimeState = require(script.Parent.RuntimeState)

local PlayerLifecycleService = {
  Name = "PlayerLifecycleService",
  FeatureId = "core_loop"
}

local function getSpawnPosition(player)
  local state = RuntimeState.GetState()
  local playerState = RuntimeState.GetPlayerState(player)

  if state.roundState == "SafeRoom" then
    return state.world.safeSpawn.Position
  end

  if state.roundState == "Day1" and playerState.queued then
    local spawnIndex = (player.UserId % #DayConfig.DaySpawns) + 1
    return state.world.daySpawns[spawnIndex].Position
  end

  return state.world.hubSpawn.Position
end

local function placeCharacter(player)
  local rootPart = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
  if not rootPart then
    return
  end

  RuntimeState.TeleportPlayer(player, getSpawnPosition(player))
end

local function attachPlayer(player)
  RuntimeState.EnsurePlayer(player)

  player.CharacterAdded:Connect(function()
    task.defer(function()
      task.wait(0.2)
      placeCharacter(player)
    end)
  end)

  if player.Character then
    task.defer(function()
      task.wait(0.2)
      placeCharacter(player)
    end)
  end
end

function PlayerLifecycleService.Initialize(context)
  RuntimeState.Initialize(context)

  for _, player in ipairs(Players:GetPlayers()) do
    attachPlayer(player)
  end

  Players.PlayerAdded:Connect(attachPlayer)
end

function PlayerLifecycleService.Start(_context)
end

return PlayerLifecycleService
