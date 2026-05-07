--!nonstrict

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local DayConfig = require(ReplicatedStorage.Shared.Modules.DayConfig)
local RuntimeState = require(script.Parent.RuntimeState)

local QueueService = {
  Name = "QueueService",
  FeatureId = "core_loop"
}

local countdownActive = false

local function pushQueueState()
  RuntimeState.FireAll("QueueStateChanged", {
    queueCount = #RuntimeState.GetQueuedPlayers()
  })
  local HudStateService = require(script.Parent.HudStateService)
  HudStateService.PushAll()
end

local function beginCountdown()
  if countdownActive then
    return
  end

  countdownActive = true
  task.spawn(function()
    for count = DayConfig.QueueCountdown, 1, -1 do
      RuntimeState.SetRoundState("Countdown", string.format("Day 1 begins in %d...", count))
      RuntimeState.FireAll("RoundStateChanged", {
        status = "Countdown",
        objective = RuntimeState.GetState().objective
      })
      pushQueueState()
      task.wait(1)
    end

    countdownActive = false
    local DayProgressionService = require(script.Parent.DayProgressionService)
    DayProgressionService.StartRound()
  end)
end

function QueueService.Initialize(context)
  local state = RuntimeState.Initialize(context)
  state.world.queuePrompt.Triggered:Connect(function(player)
    if RuntimeState.GetState().roundState == "Day1" then
      return
    end

    RuntimeState.SetQueued(player, true)
    pushQueueState()

    if #RuntimeState.GetQueuedPlayers() >= DayConfig.QueueMinimumPlayers then
      beginCountdown()
    end
  end)
end

function QueueService.Start(_context)
  RuntimeState.SetRoundState("Lobby", DayConfig.ObjectiveLobby)
  pushQueueState()
end

return QueueService
