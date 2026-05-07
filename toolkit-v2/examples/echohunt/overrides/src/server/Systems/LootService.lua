--!nonstrict

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local LootConfig = require(ReplicatedStorage.Shared.Modules.LootConfig)
local RuntimeState = require(script.Parent.RuntimeState)
local PersistenceService = require(script.Parent.PersistenceService)

local LootService = {
  Name = "LootService",
  FeatureId = "core_loop"
}

local keys = {}

local function pushHud()
  require(script.Parent.HudStateService).PushAll()
end

local function collectKey(keyPart, player)
  if keyPart:GetAttribute("Collected") or RuntimeState.GetState().roundState ~= "Day1" then
    return
  end

  keyPart:SetAttribute("Collected", true)
  keyPart.Transparency = 1
  keyPart.CanTouch = false
  keyPart.CanCollide = false
  RuntimeState.AddPlayerKey(player)
  PersistenceService.UpdateProfile(player, function(profile)
    profile.stats.keysCollectedLifetime = (profile.stats.keysCollectedLifetime or 0) + 1
  end)
  pushHud()

  if RuntimeState.GetState().collectedKeys >= RuntimeState.GetState().totalKeys then
    require(script.Parent.EscapeService).UnlockExit()
  end
end

function LootService.ResetForRound()
  local state = RuntimeState.GetState()
  state.totalKeys = LootConfig.RequiredKeys
  state.collectedKeys = 0

  for index, spawnPoint in ipairs(state.world.keySpawns) do
    local key = keys[index]
    if not key then
      key = Instance.new("Part")
      key.Name = string.format("Key_%d", index)
      key.Anchored = true
      key.Material = Enum.Material.Neon
      key.Color = LootConfig.KeyColor
      key.Shape = Enum.PartType.Ball
      key.Size = Vector3.new(2.5, 2.5, 2.5)
      key.Parent = state.world.keyFolder

      key.Touched:Connect(function(hit)
        local character = hit.Parent
        local player = character and Players:GetPlayerFromCharacter(character)
        if player then
          collectKey(key, player)
        end
      end)

      keys[index] = key
    end

    key.Position = spawnPoint.Position
    key.Transparency = 0
    key.CanTouch = true
    key.CanCollide = false
    key:SetAttribute("Collected", false)
  end
end

function LootService.ResetToLobby()
  for _, key in ipairs(keys) do
    key.Transparency = 1
    key.CanTouch = false
  end
  pushHud()
end

function LootService.Initialize(context)
  RuntimeState.Initialize(context)
end

function LootService.Start(_context)
  LootService.ResetToLobby()
end

return LootService
