--!nonstrict

local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local ClickerConfig = require(ReplicatedStorage.Shared.Modules.ClickerConfig)
local RuntimeState = require(script.Parent.RuntimeState)
local DetectionService = require(script.Parent.DetectionService)

local ClickerService = {
  Name = "ClickerService",
  FeatureId = "clicker_ai"
}

local patrolIndex = 1
local chaseTarget = nil

local function getRootPart(player)
  local character = player.Character
  if not character then
    return nil
  end
  return character:FindFirstChild("HumanoidRootPart")
end

local function setClickerState(newState, targetPlayer)
  local state = RuntimeState.GetState()
  if state.clickerState == newState and chaseTarget == targetPlayer then
    return
  end

  chaseTarget = targetPlayer
  RuntimeState.SetClickerState(newState)
  RuntimeState.SetThreat(
    newState == "Chase" and "The Clicker hears you"
      or newState == "Investigate" and "The Clicker is investigating a sound"
      or newState == "Scream" and "Echolocation scream"
      or "Searching"
  )

  RuntimeState.FireAll("ClickerStateChanged", {
    state = newState,
    targetUserId = targetPlayer and targetPlayer.UserId or 0
  })
  require(script.Parent.HudStateService).PushAll()
end

local function moveTowards(targetPosition, speed, deltaTime)
  local clicker = RuntimeState.GetState().world.clicker
  local current = clicker.Position
  local offset = targetPosition - current
  if offset.Magnitude < 0.1 then
    return
  end

  local step = math.min(offset.Magnitude, speed * deltaTime)
  clicker.CFrame = CFrame.new(current + offset.Unit * step)
end

function ClickerService.ResetForRound()
  local clicker = RuntimeState.GetState().world.clicker
  clicker.Transparency = 0
  clicker.Position = ClickerConfig.SpawnPosition
  patrolIndex = 1
  chaseTarget = nil
  setClickerState("Patrol", nil)
end

function ClickerService.ResetToLobby()
  local clicker = RuntimeState.GetState().world.clicker
  clicker.Position = ClickerConfig.SpawnPosition
  clicker.Transparency = 1
  chaseTarget = nil
  setClickerState("Idle", nil)
end

function ClickerService.Initialize(context)
  RuntimeState.Initialize(context)
end

function ClickerService.Start(_context)
  local lastScreamAt = 0

  RunService.Heartbeat:Connect(function(deltaTime)
    local state = RuntimeState.GetState()
    if state.roundState ~= "Day1" then
      return
    end

    local clicker = state.world.clicker
    local visiblePlayers = DetectionService.GetVisiblePlayers(clicker.Position, clicker)
    local noise = RuntimeState.GetNoise()
    local activeNoise = noise and (os.clock() - noise.at) <= ClickerConfig.NoiseMemorySeconds and noise or nil

    if os.clock() - lastScreamAt >= ClickerConfig.ScreamInterval then
      lastScreamAt = os.clock()
      if #visiblePlayers > 0 then
        local nearestVisible = DetectionService.GetNearestPlayer(clicker.Position, visiblePlayers)
        setClickerState("Scream", nearestVisible)
      end
    end

    if not chaseTarget and #visiblePlayers > 0 then
      chaseTarget = DetectionService.GetNearestPlayer(clicker.Position, visiblePlayers)
      setClickerState("Chase", chaseTarget)
    end

    if chaseTarget then
      local rootPart = getRootPart(chaseTarget)
      local humanoid = chaseTarget.Character and chaseTarget.Character:FindFirstChildOfClass("Humanoid")
      if not rootPart or not humanoid or humanoid.Health <= 0 or RuntimeState.IsHidden(chaseTarget) then
        chaseTarget = nil
        setClickerState("Patrol", nil)
      else
        moveTowards(rootPart.Position, ClickerConfig.ChaseSpeed, deltaTime)
        local distance = (rootPart.Position - clicker.Position).Magnitude
        if distance <= ClickerConfig.ReachDistance then
          RuntimeState.DamagePlayer(chaseTarget, ClickerConfig.Damage)
        end
        return
      end
    end

    if activeNoise then
      setClickerState("Investigate", nil)
      moveTowards(activeNoise.position, ClickerConfig.InvestigateSpeed, deltaTime)
      if (activeNoise.position - clicker.Position).Magnitude < 3 then
        RuntimeState.ClearNoise()
        setClickerState("Patrol", nil)
      end
      return
    end

    local patrolPoint = state.world.patrolPoints[patrolIndex]
    if patrolPoint then
      setClickerState("Patrol", nil)
      moveTowards(patrolPoint.Position, ClickerConfig.PatrolSpeed, deltaTime)
      if (patrolPoint.Position - clicker.Position).Magnitude < 2 then
        patrolIndex = patrolIndex % #state.world.patrolPoints + 1
      end
    end
  end)

  ClickerService.ResetToLobby()
end

return ClickerService
