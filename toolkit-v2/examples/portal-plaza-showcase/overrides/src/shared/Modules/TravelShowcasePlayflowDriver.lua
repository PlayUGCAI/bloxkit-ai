--!nonstrict

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local UiRuntimeSnapshot = require(ReplicatedStorage.Shared.Modules.UiRuntimeSnapshot)

local TravelShowcasePlayflowDriver = {
  Name = "TravelShowcasePlayflowDriver",
  FeatureId = "travel_showcase"
}

local function getRemote()
  local remotes = ReplicatedStorage:FindFirstChild("Remotes")
  return remotes and remotes:FindFirstChild("TravelShowcaseAction")
end

local function invoke(payload)
  local remote = getRemote()
  if remote then
    return remote:InvokeServer(payload)
  end
  return nil
end

local function snapshot(label)
  return {
    label = label,
    persistenceMode = ReplicatedStorage:GetAttribute("BloxkitPersistenceMode"),
    screen = UiRuntimeSnapshot.Capture("PortalPlazaConsole")
  }
end

function TravelShowcasePlayflowDriver.RunConsoleVisible()
  invoke({ action = "seed_demo_state" })
  task.wait(0.2)
  return {
    snapshot("console_visible")
  }
end

function TravelShowcasePlayflowDriver.RunLocalPlaceCycle()
  local timeline = {}
  table.insert(timeline, snapshot("before_cycle"))

  invoke({ action = "travel_to", placeId = "gallery_wing" })
  task.wait(0.2)
  table.insert(timeline, snapshot("after_gallery"))

  invoke({ action = "travel_to", placeId = "control_room" })
  task.wait(0.2)
  table.insert(timeline, snapshot("after_control_room"))

  invoke({ action = "travel_to", placeId = "hub" })
  task.wait(0.2)
  table.insert(timeline, snapshot("after_return_hub"))

  return timeline
end

function TravelShowcasePlayflowDriver.RunPublishedRequestPreview()
  local preview = invoke({ action = "published_preview" })
  return {
    preview = preview,
    screen = UiRuntimeSnapshot.Capture("PortalPlazaConsole")
  }
end

return TravelShowcasePlayflowDriver
