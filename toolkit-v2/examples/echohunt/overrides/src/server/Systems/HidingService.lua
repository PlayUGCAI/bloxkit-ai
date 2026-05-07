--!nonstrict

local RuntimeState = require(script.Parent.RuntimeState)

local HidingService = {
  Name = "HidingService",
  FeatureId = "core_loop"
}

local function pushHud()
  require(script.Parent.HudStateService).PushAll()
end

local function toggleHide(player)
  if RuntimeState.GetState().roundState ~= "Day1" and not RuntimeState.IsHidden(player) then
    return
  end

  local hidden = not RuntimeState.IsHidden(player)
  RuntimeState.SetHidden(player, hidden)
  RuntimeState.TeleportPlayer(
    player,
    hidden and RuntimeState.GetState().world.lockerInside.Position or RuntimeState.GetState().world.lockerOutside.Position
  )
  pushHud()
end

function HidingService.ResetForRound()
  for _, player in ipairs(RuntimeState.GetAllPlayers()) do
    RuntimeState.SetHidden(player, false)
  end
  RuntimeState.GetState().world.lockerPrompt.ActionText = "Hide"
end

function HidingService.Initialize(context)
  local state = RuntimeState.Initialize(context)
  state.world.lockerPrompt.Triggered:Connect(toggleHide)
end

function HidingService.Start(_context)
end

return HidingService
