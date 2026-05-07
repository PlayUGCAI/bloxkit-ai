--!nonstrict

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local EscapeConfig = require(ReplicatedStorage.Shared.Modules.EscapeConfig)
local RuntimeState = require(script.Parent.RuntimeState)

local EscapeService = {
  Name = "EscapeService",
  FeatureId = "core_loop"
}

function EscapeService.LockExit()
  local world = RuntimeState.GetState().world
  world.exitDoor.Color = Color3.fromRGB(174, 45, 45)
  world.exitPrompt.Enabled = false
  world.exitPrompt.ActionText = EscapeConfig.ExitPromptTextLocked
end

function EscapeService.UnlockExit()
  local world = RuntimeState.GetState().world
  local objective = "The exit is unlocked. Reach the door!"
  world.exitDoor.Color = Color3.fromRGB(56, 208, 115)
  world.exitPrompt.Enabled = true
  world.exitPrompt.ActionText = EscapeConfig.ExitPromptTextOpen
  RuntimeState.SetThreat("Escape route is open")
  RuntimeState.SetRoundState(RuntimeState.GetState().roundState, objective)
  RuntimeState.FireAll("RoundStateChanged", {
    status = RuntimeState.GetState().roundState,
    objective = objective
  })
  require(script.Parent.HudStateService).PushAll()
end

function EscapeService.Initialize(context)
  local state = RuntimeState.Initialize(context)
  state.world.exitPrompt.Triggered:Connect(function(player)
    if RuntimeState.GetState().roundState ~= "Day1" then
      return
    end
    if RuntimeState.GetState().collectedKeys < RuntimeState.GetState().totalKeys then
      return
    end

    require(script.Parent.DayProgressionService).FinishRound(player)
  end)
end

function EscapeService.Start(_context)
  EscapeService.LockExit()
end

return EscapeService
