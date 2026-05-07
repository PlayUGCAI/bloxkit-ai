--!nonstrict

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local DayConfig = require(ReplicatedStorage.Shared.Modules.DayConfig)
local UiRuntimeSnapshot = require(ReplicatedStorage.Shared.Modules.UiRuntimeSnapshot)

local EchohuntPlayflowDriver = {
  Name = "EchohuntPlayflowDriver",
  FeatureId = "core_loop"
}

local function getPlayer()
  return Players.LocalPlayer
end

local function getRootPart()
  local player = getPlayer()
  return player and player.Character and player.Character:FindFirstChild("HumanoidRootPart")
end

local function getHumanoid()
  local player = getPlayer()
  return player and player.Character and player.Character:FindFirstChildOfClass("Humanoid")
end

local function getHudPanel()
  local player = getPlayer()
  return player
    and player:FindFirstChildOfClass("PlayerGui")
    and player.PlayerGui:FindFirstChild("EchohuntHud")
    and player.PlayerGui.EchohuntHud:FindFirstChild("Panel")
end

local function readHud()
  local snapshot = UiRuntimeSnapshot.Capture("EchohuntHUD")
  local screen = snapshot.screens and snapshot.screens.EchohuntHUD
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
  local humanoid = getHumanoid()
  return {
    label = label,
    position = rootPart and tostring(rootPart.Position) or "no_root",
    health = humanoid and humanoid.Health or -1,
    hud = readHud()
  }
end

local function moveTo(position)
  local rootPart = getRootPart()
  if rootPart then
    rootPart.CFrame = CFrame.new(position)
  end
end

local function holdPrompt(prompt, seconds)
  prompt:InputHoldBegin()
  task.wait(seconds)
  prompt:InputHoldEnd()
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

local function waitForHudText(expectedRoundState, timeoutSeconds)
  return waitForCondition(function()
    local stateText = readHud().round_status
    if stateText == expectedRoundState then
      return true
    end
    return false
  end, timeoutSeconds, 0.1) and true or false
end

local function waitForHumanoidState(predicate, timeoutSeconds)
  return waitForCondition(function()
    local humanoid = getHumanoid()
    if not humanoid then
      return false
    end
    return predicate(humanoid)
  end, timeoutSeconds, 0.1)
end

local function waitForAliveCharacter(timeoutSeconds)
  return waitForCondition(function()
    local player = getPlayer()
    local character = player and player.Character
    local humanoid = getHumanoid()
    local rootPart = getRootPart()
    if not character or not humanoid or not rootPart then
      return false
    end

    if humanoid.Health > 0 then
      return {
        character = character,
        humanoid = humanoid,
        rootPart = rootPart
      }
    end

    return false
  end, timeoutSeconds, 0.1)
end

local function isNearAnySpawn(position, spawns, tolerance)
  for _, spawnPosition in ipairs(spawns) do
    if (position - spawnPosition).Magnitude <= tolerance then
      return true
    end
  end
  return false
end

function EchohuntPlayflowDriver.QueueForDayOne()
  local queueStand = Workspace.EchohuntGenerated.Interactables.QueueStand
  moveTo(queueStand.Position + Vector3.new(0, 4, 5))
  task.wait(0.2)
  holdPrompt(queueStand.QueuePrompt, 0.6)
end

function EchohuntPlayflowDriver.CollectAllKeys()
  for index = 1, 3 do
    local key = Workspace.EchohuntGenerated.Day1.KeySpawns:FindFirstChild(string.format("Key_%d", index))
    if key then
      moveTo(key.Position + Vector3.new(0, 1, 0))
      task.wait(0.3)
    end
  end
end

function EchohuntPlayflowDriver.WaitForDayOne()
  return waitForHudText("Day1", 6)
end

function EchohuntPlayflowDriver.EnterLocker()
  local locker = Workspace.EchohuntGenerated.Interactables.Locker
  moveTo(locker.Position + Vector3.new(0, 3, 2))
  task.wait(0.2)
  holdPrompt(locker.LockerPrompt, 0.4)
end

function EchohuntPlayflowDriver.ExitLocker()
  local locker = Workspace.EchohuntGenerated.Interactables.Locker
  holdPrompt(locker.LockerPrompt, 0.4)
end

function EchohuntPlayflowDriver.TriggerExit()
  local exitDoor = Workspace.EchohuntGenerated.Interactables.ExitDoor
  moveTo(exitDoor.Position + Vector3.new(0, 3, 4))
  task.wait(0.3)
  holdPrompt(exitDoor.ExitPrompt, 1.5)
end

function EchohuntPlayflowDriver.RunEscapeLoop()
  local timeline = {}

  EchohuntPlayflowDriver.QueueForDayOne()
  table.insert(timeline, snapshot("after_queue"))

  EchohuntPlayflowDriver.WaitForDayOne()
  table.insert(timeline, snapshot("after_countdown"))

  EchohuntPlayflowDriver.CollectAllKeys()
  table.insert(timeline, snapshot("after_keys"))

  EchohuntPlayflowDriver.TriggerExit()
  waitForHudText("SafeRoom", 3)
  table.insert(timeline, snapshot("after_exit"))

  waitForHudText("Lobby", 8)
  table.insert(timeline, snapshot("after_reset"))

  return timeline
end

function EchohuntPlayflowDriver.RunHideLoop()
  local timeline = {}

  EchohuntPlayflowDriver.QueueForDayOne()
  EchohuntPlayflowDriver.WaitForDayOne()
  table.insert(timeline, snapshot("before_hide"))

  EchohuntPlayflowDriver.EnterLocker()
  task.wait(0.5)
  table.insert(timeline, snapshot("after_hide"))

  task.wait(2.5)
  table.insert(timeline, snapshot("while_hidden"))

  EchohuntPlayflowDriver.ExitLocker()
  task.wait(0.5)
  table.insert(timeline, snapshot("after_unhide"))

  return timeline
end

function EchohuntPlayflowDriver.RunDeathRespawnLoop()
  local timeline = {}

  EchohuntPlayflowDriver.QueueForDayOne()
  EchohuntPlayflowDriver.WaitForDayOne()
  table.insert(timeline, snapshot("before_damage"))

  local clicker = Workspace.EchohuntGenerated.Day1.ClickerCore
  moveTo(clicker.Position + Vector3.new(0, 0, 2))
  waitForHumanoidState(function(humanoid)
    return humanoid.Health < humanoid.MaxHealth
  end, 3)
  table.insert(timeline, snapshot("after_damage"))

  waitForCondition(function()
    local humanoid = getHumanoid()
    return humanoid and humanoid.Health <= 0
  end, 5, 0.1)
  table.insert(timeline, snapshot("after_death"))

  waitForAliveCharacter(8)
  waitForCondition(function()
    local rootPart = getRootPart()
    if not rootPart then
      return false
    end
    return isNearAnySpawn(rootPart.Position, DayConfig.DaySpawns, 12)
  end, 6, 0.1)
  table.insert(timeline, snapshot("after_respawn"))

  return timeline
end

function EchohuntPlayflowDriver.RunRespawnThenEscapeLoop()
  local result = {
    death = EchohuntPlayflowDriver.RunDeathRespawnLoop()
  }

  local escape = {}
  EchohuntPlayflowDriver.CollectAllKeys()
  table.insert(escape, snapshot("after_keys"))

  EchohuntPlayflowDriver.TriggerExit()
  waitForHudText("SafeRoom", 3)
  table.insert(escape, snapshot("after_exit"))

  waitForHudText("Lobby", 8)
  table.insert(escape, snapshot("after_reset"))

  result.escape = escape
  result.final = snapshot("final")

  return result
end

function EchohuntPlayflowDriver.Snapshot(label)
  return snapshot(label or "snapshot")
end

return EchohuntPlayflowDriver
