--!nonstrict

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local UiRuntimeSnapshot = require(ReplicatedStorage.Shared.Modules.UiRuntimeSnapshot)

local ScrapSimulatorPlayflowDriver = {
  Name = "ScrapSimulatorPlayflowDriver",
  FeatureId = "core_loop"
}

local function getPlayer()
  return Players.LocalPlayer
end

local function getRootPart()
  local player = getPlayer()
  return player and player.Character and player.Character:FindFirstChild("HumanoidRootPart")
end

local function getRemotes()
  return ReplicatedStorage:FindFirstChild("Remotes")
end

local function getRemote(name)
  local remotes = getRemotes()
  return remotes and remotes:FindFirstChild(name)
end

local function fireRemote(name, ...)
  local remote = getRemote(name)
  if remote then
    remote:FireServer(...)
    return true
  end
  return false
end

local function getHudPanel()
  local player = getPlayer()
  return player
    and player:FindFirstChildOfClass("PlayerGui")
    and player.PlayerGui:FindFirstChild("ScrapSimulatorHUD")
    and player.PlayerGui.ScrapSimulatorHUD:FindFirstChild("Panel")
end

local function readHud()
  local snapshot = UiRuntimeSnapshot.Capture("ScrapSimulatorHUD")
  local screen = snapshot.screens and snapshot.screens.ScrapSimulatorHUD
  local descendants = screen and screen.descendants or {}
  local texts = {}
  for key, value in pairs(descendants) do
    if typeof(value) == "table" and value.text ~= nil then
      texts[key] = value.text
    end
  end
  return texts
end

local function snapshot(label)
  local rootPart = getRootPart()
  return {
    label = label,
    position = rootPart and tostring(rootPart.Position) or "no_root",
    persistenceMode = ReplicatedStorage:GetAttribute("BloxkitPersistenceMode"),
    hud = readHud()
  }
end

local function snapshotScreen(label, screenName)
  return {
    label = label,
    screen = UiRuntimeSnapshot.Capture(screenName)
  }
end

local function waitForCondition(predicate, timeoutSeconds, stepSeconds)
  local deadline = os.clock() + timeoutSeconds
  local step = stepSeconds or 0.1
  while os.clock() < deadline do
    local ok, result = pcall(predicate)
    if ok and result then
      return result
    end
    task.wait(step)
  end
  return nil
end

local function waitForHudContains(key, expectedText, timeoutSeconds)
  return waitForCondition(function()
    local value = readHud()[key]
    return value and string.find(value, expectedText, 1, true) and value or false
  end, timeoutSeconds or 4, 0.1)
end

local function moveTo(position)
  local rootPart = getRootPart()
  if rootPart then
    rootPart.CFrame = CFrame.new(position)
  end
end

local function getCurrentZoneName()
  local zoneText = readHud().zone_text or "Zone: Starter Yard"
  return string.gsub(zoneText, "^Zone:%s*", "")
end

local function getZoneFolder(zoneName)
  local world = Workspace:FindFirstChild("ScrapMagnetWorld")
  local zones = world and world:FindFirstChild("Zones")
  return zones and zones:FindFirstChild(zoneName)
end

local function getActiveNode(zoneName)
  local zoneFolder = getZoneFolder(zoneName)
  local nodes = zoneFolder and zoneFolder:FindFirstChild("ScrapNodes")
  if not nodes then
    return nil
  end

  local bestNode = nil
  for _, child in ipairs(nodes:GetChildren()) do
    if child:IsA("BasePart") and child:GetAttribute("Active") ~= false then
      if not bestNode or child.Position.Y < bestNode.Position.Y then
        bestNode = child
      end
    end
  end

  return bestNode
end

local function moveToActiveNode()
  local node = getActiveNode(getCurrentZoneName())
  if not node then
    return false
  end

  moveTo(node.Position + Vector3.new(0, 4, 0))
  task.wait(0.15)
  return true
end

function ScrapSimulatorPlayflowDriver.ApplyDevPreset(presetId)
  fireRemote("DevPresetRequested", presetId)
  task.wait(0.3)
  return snapshot(string.format("preset_%s", presetId))
end

function ScrapSimulatorPlayflowDriver.RunCollectScrapLoop()
  local timeline = {}
  table.insert(timeline, snapshot("before_collect"))

  moveToActiveNode()

  for _ = 1, 4 do
    fireRemote("MagnetPulseRequested")
    task.wait(0.25)
  end

  waitForCondition(function()
    local text = readHud().inventory_text or ""
    return text ~= "Inventory: 0 / 25" and text or false
  end, 3, 0.1)
  table.insert(timeline, snapshot("after_collect"))
  return timeline
end

function ScrapSimulatorPlayflowDriver.RunSellLoop()
  local timeline = ScrapSimulatorPlayflowDriver.RunCollectScrapLoop()
  fireRemote("SellRequested")
  waitForHudContains("inventory_text", "Inventory: 0 /", 3)
  table.insert(timeline, snapshot("after_sell"))
  return timeline
end

function ScrapSimulatorPlayflowDriver.RunUpgradeLoop()
  local timeline = {}
  table.insert(timeline, ScrapSimulatorPlayflowDriver.ApplyDevPreset("starter_plus"))
  fireRemote("UpgradeRequested", "radius")
  task.wait(0.2)
  table.insert(timeline, snapshot("after_upgrade"))
  return timeline
end

function ScrapSimulatorPlayflowDriver.RunDailyRewardLoop()
  local timeline = {}
  table.insert(timeline, snapshot("before_daily"))
  fireRemote("DailyRewardRequested")
  task.wait(0.2)
  table.insert(timeline, snapshot("after_daily"))
  return timeline
end

function ScrapSimulatorPlayflowDriver.RunOpenCrateLoop()
  local timeline = {}
  table.insert(timeline, ScrapSimulatorPlayflowDriver.ApplyDevPreset("zone_two_ready"))
  fireRemote("OpenCrateRequested")
  task.wait(0.3)
  table.insert(timeline, snapshot("after_crate"))
  return timeline
end

function ScrapSimulatorPlayflowDriver.RunUnlockZoneLoop()
  local timeline = {}
  table.insert(timeline, ScrapSimulatorPlayflowDriver.ApplyDevPreset("zone_two_ready"))
  fireRemote("NextZoneRequested")
  waitForHudContains("zone_text", "Industrial Dump", 4)
  table.insert(timeline, snapshot("after_zone_unlock"))
  return timeline
end

function ScrapSimulatorPlayflowDriver.RunRebirthLoop()
  local timeline = {}
  table.insert(timeline, ScrapSimulatorPlayflowDriver.ApplyDevPreset("rebirth_ready"))
  fireRemote("RebirthRequested")
  waitForHudContains("rebirth_text", "Rebirths: 1", 4)
  table.insert(timeline, snapshot("after_rebirth"))
  return timeline
end

function ScrapSimulatorPlayflowDriver.RunConsolePanelLoop()
  local timeline = {}
  table.insert(timeline, snapshotScreen("before_console", "ScrapSimulatorConsole"))
  ScrapSimulatorPlayflowDriver.ApplyDevPreset("starter_plus")
  task.wait(0.2)
  table.insert(timeline, snapshotScreen("after_console_preset", "ScrapSimulatorConsole"))
  return timeline
end

return ScrapSimulatorPlayflowDriver
