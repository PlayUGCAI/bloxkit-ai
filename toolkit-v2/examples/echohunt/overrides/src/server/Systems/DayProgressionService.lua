--!nonstrict

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local DayConfig = require(ReplicatedStorage.Shared.Modules.DayConfig)
local RuntimeState = require(script.Parent.RuntimeState)
local PersistenceService = require(script.Parent.PersistenceService)

local DayProgressionService = {
  Name = "DayProgressionService",
  FeatureId = "core_loop"
}

local function pushRoundState()
  RuntimeState.FireAll("RoundStateChanged", {
    status = RuntimeState.GetState().roundState,
    objective = RuntimeState.GetState().objective
  })

  local HudStateService = require(script.Parent.HudStateService)
  HudStateService.PushAll()
end

function DayProgressionService.StartRound()
  local state = RuntimeState.GetState()
  local queuedPlayers = RuntimeState.GetQueuedPlayers()
  if #queuedPlayers == 0 then
    queuedPlayers = RuntimeState.GetAllPlayers()
  end
  if #queuedPlayers == 0 then
    RuntimeState.SetRoundState("Lobby", DayConfig.ObjectiveLobby)
    pushRoundState()
    return
  end

  state.roundToken += 1
  RuntimeState.ResetKeys()
  RuntimeState.ResetRoundForPlayers(queuedPlayers)
  RuntimeState.SetThreat("Searching")
  RuntimeState.SetClickerState("Patrol")
  RuntimeState.SetRoundState("Day1", DayConfig.ObjectiveDay)

  for index, player in ipairs(queuedPlayers) do
    local spawnPoint = state.world.daySpawns[((index - 1) % #state.world.daySpawns) + 1]
    PersistenceService.UpdateProfile(player, function(profile)
      profile.places.lastPlaceId = "factory_day1"
    end)
    RuntimeState.TeleportPlayer(player, spawnPoint.Position)
  end

  require(script.Parent.HidingService).ResetForRound()
  require(script.Parent.LootService).ResetForRound()
  require(script.Parent.EscapeService).LockExit()
  require(script.Parent.ClickerService).ResetForRound()
  pushRoundState()
end

function DayProgressionService.FinishRound()
  local state = RuntimeState.GetState()
  local token = state.roundToken
  RuntimeState.SetThreat("Safe")
  RuntimeState.SetClickerState("Idle")
  RuntimeState.SetRoundState("SafeRoom", DayConfig.ObjectiveSafeRoom)

  for _, player in ipairs(RuntimeState.GetAlivePlayers()) do
    PersistenceService.UpdateProfile(player, function(profile)
      profile.stats.runsCompleted = (profile.stats.runsCompleted or 0) + 1
      profile.stats.points = (profile.stats.points or 0) + 100
      profile.places.lastPlaceId = "hub"
    end)
    RuntimeState.TeleportPlayer(player, state.world.safeSpawn.Position)
  end

  RuntimeState.ClearQueue()
  pushRoundState()

  task.spawn(function()
    task.wait(DayConfig.ResetDelay)
    if RuntimeState.GetState().roundToken ~= token then
      return
    end

    RuntimeState.SetRoundState("Lobby", DayConfig.ObjectiveLobby)
    RuntimeState.ResetKeys()
    RuntimeState.SetThreat("Calm")
    RuntimeState.SetClickerState("Idle")
    RuntimeState.ClearNoise()
    for _, player in ipairs(RuntimeState.GetAllPlayers()) do
      RuntimeState.RestorePlayer(player)
      RuntimeState.TeleportPlayer(player, state.world.hubSpawn.Position)
      RuntimeState.SetHidden(player, false)
    end
    require(script.Parent.LootService).ResetToLobby()
    require(script.Parent.EscapeService).LockExit()
    require(script.Parent.ClickerService).ResetToLobby()
    pushRoundState()
  end)
end

function DayProgressionService.Initialize(context)
  RuntimeState.Initialize(context)
end

function DayProgressionService.Start(_context)
end

return DayProgressionService
