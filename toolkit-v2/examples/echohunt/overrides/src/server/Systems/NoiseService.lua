--!nonstrict

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local NoiseConfig = require(ReplicatedStorage.Shared.Modules.NoiseConfig)
local RuntimeState = require(script.Parent.RuntimeState)

local NoiseService = {
  Name = "NoiseService",
  FeatureId = "clicker_ai"
}

local function registerNoise(player, position, strength)
  if RuntimeState.GetState().roundState ~= "Day1" or RuntimeState.IsHidden(player) then
    return
  end

  local playerState = RuntimeState.GetPlayerState(player)
  if os.clock() - playerState.lastNoiseAt < NoiseConfig.NoiseCooldown then
    return
  end

  RuntimeState.RegisterNoise(player, position, strength)
  RuntimeState.FireAll("NoisePing", {
    sourceUserId = player.UserId,
    position = position,
    strength = strength
  })
end

local function attachCharacter(player, character)
  local humanoid = character:FindFirstChildOfClass("Humanoid")
  local rootPart = character:FindFirstChild("HumanoidRootPart")
  if not humanoid or not rootPart then
    return
  end

  humanoid.Running:Connect(function(speed)
    if speed >= NoiseConfig.SprintThreshold then
      registerNoise(player, rootPart.Position, 1)
    end
  end)

  humanoid.StateChanged:Connect(function(_, newState)
    if newState == Enum.HumanoidStateType.Landed then
      registerNoise(player, rootPart.Position, NoiseConfig.JumpNoiseStrength)
    end
  end)
end

function NoiseService.Initialize(context)
  RuntimeState.Initialize(context)
end

function NoiseService.Start(_context)
  for _, player in ipairs(Players:GetPlayers()) do
    player.CharacterAdded:Connect(function(character)
      attachCharacter(player, character)
    end)
    if player.Character then
      attachCharacter(player, player.Character)
    end
  end

  Players.PlayerAdded:Connect(function(player)
    player.CharacterAdded:Connect(function(character)
      attachCharacter(player, character)
    end)
  end)
end

return NoiseService
