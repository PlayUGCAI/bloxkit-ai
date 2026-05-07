--!nonstrict

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local DayConfig = require(ReplicatedStorage.Shared.Modules.DayConfig)
local LootConfig = require(ReplicatedStorage.Shared.Modules.LootConfig)
local EnvironmentBuilder = require(script.Parent.EnvironmentBuilder)

local RuntimeState = {}

local state = {
  initialized = false,
  projectManifest = nil,
  world = nil,
  remotesFolder = nil,
  queuedPlayers = {},
  playerStates = {},
  roundState = "Lobby",
  objective = DayConfig.ObjectiveLobby,
  totalKeys = LootConfig.RequiredKeys,
  collectedKeys = 0,
  threat = "Calm",
  clickerState = "Idle",
  lastNoise = nil,
  roundToken = 0
}

local CHARACTER_TELEPORT_OFFSET = Vector3.new(0, 4, 0)

local function getHumanoid(player)
  local character = player.Character
  if not character then
    return nil
  end
  return character:FindFirstChildOfClass("Humanoid")
end

local function getRootPart(player)
  local character = player.Character
  if not character then
    return nil
  end
  return character:FindFirstChild("HumanoidRootPart")
end

function RuntimeState.Initialize(projectManifest)
  if state.initialized then
    return state
  end

  state.initialized = true
  state.projectManifest = projectManifest
  state.world = EnvironmentBuilder.EnsureWorld()
  state.remotesFolder = ReplicatedStorage:FindFirstChild("Remotes")

  for _, player in ipairs(Players:GetPlayers()) do
    RuntimeState.EnsurePlayer(player)
  end

  Players.PlayerAdded:Connect(function(player)
    RuntimeState.EnsurePlayer(player)
  end)

  Players.PlayerRemoving:Connect(function(player)
    state.queuedPlayers[player.UserId] = nil
    state.playerStates[player.UserId] = nil
  end)

  return state
end

function RuntimeState.GetState()
  return state
end

function RuntimeState.GetRemote(name)
  if not state.remotesFolder then
    state.remotesFolder = ReplicatedStorage:FindFirstChild("Remotes")
  end
  if not state.remotesFolder then
    return nil
  end
  return state.remotesFolder:FindFirstChild(name)
end

function RuntimeState.FireAll(name, payload)
  local remote = RuntimeState.GetRemote(name)
  if remote then
    remote:FireAllClients(payload)
  end
end

function RuntimeState.FireClient(player, name, payload)
  local remote = RuntimeState.GetRemote(name)
  if remote then
    remote:FireClient(player, payload)
  end
end

function RuntimeState.EnsurePlayer(player)
  local playerState = state.playerStates[player.UserId]
  if playerState then
    return playerState
  end

  playerState = {
    queued = false,
    hidden = false,
    escaped = false,
    keys = 0,
    lastNoiseAt = 0,
    lastHitAt = 0
  }

  state.playerStates[player.UserId] = playerState

  player.CharacterAdded:Connect(function()
    playerState.hidden = false
    playerState.escaped = false
  end)

  return playerState
end

function RuntimeState.GetPlayerState(player)
  return state.playerStates[player.UserId] or RuntimeState.EnsurePlayer(player)
end

function RuntimeState.SetQueued(player, queued)
  local playerState = RuntimeState.GetPlayerState(player)
  playerState.queued = queued
  state.queuedPlayers[player.UserId] = queued and player or nil
end

function RuntimeState.GetQueuedPlayers()
  local players = {}
  for _, player in pairs(state.queuedPlayers) do
    if player and player.Parent == Players then
      table.insert(players, player)
    end
  end
  return players
end

function RuntimeState.ClearQueue()
  for userId, playerState in pairs(state.playerStates) do
    playerState.queued = false
    state.queuedPlayers[userId] = nil
  end
end

function RuntimeState.ResetRoundForPlayers(players)
  for _, player in ipairs(players) do
    local playerState = RuntimeState.GetPlayerState(player)
    playerState.hidden = false
    playerState.escaped = false
    playerState.keys = 0
    local humanoid = getHumanoid(player)
    if humanoid then
      humanoid.Health = humanoid.MaxHealth
      humanoid.WalkSpeed = 16
      humanoid.JumpPower = 50
    end
  end
end

function RuntimeState.RestorePlayer(player)
  local playerState = RuntimeState.GetPlayerState(player)
  playerState.hidden = false
  playerState.escaped = false

  local humanoid = getHumanoid(player)
  if humanoid then
    humanoid.Health = humanoid.MaxHealth
    humanoid.WalkSpeed = 16
    humanoid.JumpPower = 50
  end
end

function RuntimeState.SetRoundState(roundState, objective)
  state.roundState = roundState
  if objective then
    state.objective = objective
  end
end

function RuntimeState.SetThreat(threat)
  state.threat = threat
end

function RuntimeState.SetClickerState(clickerState)
  state.clickerState = clickerState
end

function RuntimeState.SetHidden(player, hidden)
  local playerState = RuntimeState.GetPlayerState(player)
  playerState.hidden = hidden
  local humanoid = getHumanoid(player)
  if humanoid then
    humanoid.WalkSpeed = hidden and 0 or 16
    humanoid.JumpPower = hidden and 0 or 50
  end
end

function RuntimeState.IsHidden(player)
  return RuntimeState.GetPlayerState(player).hidden
end

function RuntimeState.AddPlayerKey(player)
  local playerState = RuntimeState.GetPlayerState(player)
  playerState.keys += 1
  state.collectedKeys += 1
end

function RuntimeState.ResetKeys()
  state.collectedKeys = 0
  for _, playerState in pairs(state.playerStates) do
    playerState.keys = 0
  end
end

function RuntimeState.RegisterNoise(player, position, strength)
  local playerState = RuntimeState.GetPlayerState(player)
  playerState.lastNoiseAt = os.clock()
  state.lastNoise = {
    playerUserId = player.UserId,
    position = position,
    strength = strength,
    at = os.clock()
  }
end

function RuntimeState.GetNoise()
  return state.lastNoise
end

function RuntimeState.ClearNoise()
  state.lastNoise = nil
end

function RuntimeState.TeleportPlayer(player, position)
  local rootPart = getRootPart(player)
  if rootPart then
    rootPart.CFrame = CFrame.new(position + CHARACTER_TELEPORT_OFFSET)
  end
end

function RuntimeState.DamagePlayer(player, amount)
  local playerState = RuntimeState.GetPlayerState(player)
  if os.clock() - playerState.lastHitAt < 0.9 then
    return
  end

  playerState.lastHitAt = os.clock()
  local humanoid = getHumanoid(player)
  if humanoid then
    humanoid:TakeDamage(amount)
  end
end

function RuntimeState.GetAlivePlayers()
  local players = {}
  for _, player in ipairs(Players:GetPlayers()) do
    local humanoid = getHumanoid(player)
    if humanoid and humanoid.Health > 0 then
      table.insert(players, player)
    end
  end
  return players
end

function RuntimeState.GetAllPlayers()
  return Players:GetPlayers()
end

return RuntimeState
