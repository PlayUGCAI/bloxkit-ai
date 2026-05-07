--!nonstrict

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")

local AudioService = require(script.Parent.AudioService)
local InteractionService = require(script.Parent.InteractionService)
local PersistenceService = require(script.Parent.PersistenceService)
local TravelService = require(script.Parent.TravelService)
local ZoneService = require(script.Parent.ZoneService)
local ScrapSimulatorConfig = require(ReplicatedStorage.Shared.Modules.ScrapSimulatorConfig)
local SimulatorProfile = require(ReplicatedStorage.Shared.Modules.SimulatorProfile)

local ScrapSimulatorService = {
  Name = "ScrapSimulatorService",
  FeatureId = "core_loop"
}

local STATE = {
  initialized = false,
  world = nil,
  remotes = nil,
  runtime = {},
  scrapNodes = {}
}

local NODE_OFFSETS = {
  Vector3.new(-16, 2, -16),
  Vector3.new(0, 2, -18),
  Vector3.new(16, 2, -14),
  Vector3.new(-14, 2, 14),
  Vector3.new(0, 2, 18),
  Vector3.new(14, 2, 12),
  Vector3.new(-20, 2, 0),
  Vector3.new(20, 2, 0)
}

local function ensureFolder(parent, name)
  local folder = parent:FindFirstChild(name)
  if not folder then
    folder = Instance.new("Folder")
    folder.Name = name
    folder.Parent = parent
  end
  return folder
end

local function ensurePart(parent, name, properties)
  local instance = parent:FindFirstChild(name)
  if not instance then
    instance = Instance.new(properties.ClassName or "Part")
    instance.Name = name
    instance.Parent = parent
  end

  for key, value in pairs(properties) do
    if key ~= "ClassName" then
      instance[key] = value
    end
  end

  return instance
end

local function getRootPart(player)
  return player.Character and player.Character:FindFirstChild("HumanoidRootPart")
end

local function getHumanoid(player)
  return player.Character and player.Character:FindFirstChildOfClass("Humanoid")
end

local function getRemotes()
  STATE.remotes = STATE.remotes or ReplicatedStorage:FindFirstChild("Remotes")
  return STATE.remotes
end

local function getRemote(name)
  local remotes = getRemotes()
  return remotes and remotes:FindFirstChild(name)
end

local function formatNumber(value)
  local amount = math.floor(value or 0)
  if amount >= 1000000 then
    return string.format("%.1fm", amount / 1000000)
  end
  if amount >= 1000 then
    return string.format("%.1fk", amount / 1000)
  end
  return tostring(amount)
end

local function getProfileAndSim(player)
  local profile = PersistenceService.GetProfile(player)
  if not profile then
    profile = PersistenceService.UpdateProfile(player, function()
    end)
  end
  local sim = SimulatorProfile.Ensure(profile)
  return profile, sim
end

local function updateProfileStats(profile, sim)
  profile.stats.points = math.floor(sim.cash)
  profile.stats.runsCompleted = sim.rebirthCount
  profile.stats.keysCollectedLifetime = sim.stats.scrapCollectedLifetime
end

local function updateSim(player, mutator)
  local finalProfile = PersistenceService.UpdateProfile(player, function(profile)
    local sim = SimulatorProfile.Ensure(profile)
    mutator(profile, sim)
    updateProfileStats(profile, sim)
  end)
  return finalProfile and SimulatorProfile.Ensure(finalProfile)
end

local function getZoneDefinitionByIndex(zoneIndex)
  for _, zone in ipairs(ScrapSimulatorConfig.Zones) do
    if zone.index == zoneIndex then
      return zone
    end
  end
  return ScrapSimulatorConfig.Zones[1]
end

local function getQuestDefinition(questId)
  for _, quest in ipairs(ScrapSimulatorConfig.Quests) do
    if quest.id == questId then
      return quest
    end
  end
  return nil
end

local function getBotBonuses(sim)
  local summary = {
    valueMult = 0,
    pullMult = 0,
    batteryBonus = 0
  }

  for _, botId in ipairs(sim.equippedBots) do
    local bot = ScrapSimulatorConfig.Bots[botId]
    if bot then
      summary.valueMult += bot.valueMult or 0
      summary.pullMult += bot.pullMult or 0
      summary.batteryBonus += bot.batteryBonus or 0
    end
  end

  return summary
end

local function getMaxBotSlots(sim)
  return 3 + (sim.permanentUpgrades.bot_slots or 0)
end

local function normalizeBots(sim)
  local maxSlots = getMaxBotSlots(sim)
  local nextEquipped = {}
  local usage = {}

  for _, botId in ipairs(sim.equippedBots) do
    if #nextEquipped >= maxSlots then
      break
    end

    local ownedCount = sim.ownedBots[botId] or 0
    local usedCount = usage[botId] or 0
    if ownedCount > usedCount then
      table.insert(nextEquipped, botId)
      usage[botId] = usedCount + 1
    end
  end

  sim.equippedBots = nextEquipped
end

local function autoEquipBot(sim, botId)
  normalizeBots(sim)
  if #sim.equippedBots >= getMaxBotSlots(sim) then
    return
  end
  table.insert(sim.equippedBots, botId)
end

local function getUpgradeValue(sim, upgradeId)
  local definition = ScrapSimulatorConfig.ToolUpgrades[upgradeId]
  local level = math.max(1, sim.toolUpgrades[upgradeId] or 1)
  return definition.values[level]
end

local function getMaxCapacity(sim)
  return getUpgradeValue(sim, "capacity") + ((sim.permanentUpgrades.capacity or 0) * 20)
end

local function getMagnetRadius(sim)
  local bonuses = getBotBonuses(sim)
  return getUpgradeValue(sim, "radius") * (1 + bonuses.pullMult)
end

local function getPulseCooldown(sim)
  return ScrapSimulatorConfig.MagnetCooldownSeconds / math.max(1, getUpgradeValue(sim, "pull"))
end

local function getSellMultiplier(sim)
  local bonuses = getBotBonuses(sim)
  return getUpgradeValue(sim, "sell") * (1 + bonuses.valueMult + (sim.rebirthCount * ScrapSimulatorConfig.RebirthCashMultiplier))
end

local function teleportPlayerToZone(player, zoneIndex)
  local zone = getZoneDefinitionByIndex(zoneIndex)
  if not zone then
    return
  end

  local rootPart = getRootPart(player)
  if rootPart then
    rootPart.CFrame = CFrame.new(zone.spawn)
  end

  ZoneService.SetPlayerZone(player, zone.id, "zone_travel")
end

local function getDailyStatus(sim)
  local currentDay = SimulatorProfile.GetDayKey()
  if sim.daily.lastClaimDay ~= currentDay then
    return "Daily: Claim available"
  end
  return string.format("Daily: Claimed day %d", math.max(1, sim.daily.streak))
end

local function getTaskSummary(sim)
  local lines = {}
  for _, quest in ipairs(ScrapSimulatorConfig.Quests) do
    local progress = sim.quests[quest.id] or 0
    local marker = progress >= quest.target and "[Done]" or string.format("%d/%d", progress, quest.target)
    table.insert(lines, string.format("%s %s", marker, quest.label))
    if #lines >= 2 then
      break
    end
  end
  return table.concat(lines, "  |  ")
end

local function updateTutorial(sim)
  if sim.tutorialComplete then
    return
  end

  if sim.stats.scrapCollectedLifetime >= 3 and sim.tutorialStep < 2 then
    sim.tutorialStep = 2
  end

  if sim.stats.soldValueLifetime > 0 and sim.tutorialStep < 3 then
    sim.tutorialStep = 3
  end

  local totalUpgradeLevels = (sim.toolUpgrades.radius or 1) + (sim.toolUpgrades.pull or 1) + (sim.toolUpgrades.capacity or 1) + (sim.toolUpgrades.sell or 1)
  if totalUpgradeLevels > 4 and sim.tutorialStep < 4 then
    sim.tutorialStep = 4
  end

  if sim.stats.cratesOpened > 0 and sim.tutorialStep < 5 then
    sim.tutorialStep = 5
  end

  if sim.zoneUnlocked > 1 then
    sim.tutorialStep = #ScrapSimulatorConfig.TutorialSteps
    sim.tutorialComplete = true
  end
end

local function awardQuestRewards(sim)
  for _, quest in ipairs(ScrapSimulatorConfig.Quests) do
    local progress = sim.quests[quest.id] or 0
    local rewardKey = string.format("%s_rewarded", quest.id)
    if progress >= quest.target and not sim.quests[rewardKey] then
      sim.cash += quest.rewardCash or 0
      sim.batteries += quest.rewardBatteries or 0
      sim.quests[rewardKey] = true
    end
  end
end

local function updateQuestProgress(sim)
  sim.quests.collect_scrap = sim.stats.scrapCollectedLifetime
  sim.quests.sell_scrap = sim.stats.soldValueLifetime
  sim.quests.open_crate = sim.stats.cratesOpened
  sim.quests.unlock_zone = math.max(0, sim.stats.zonesUnlockedLifetime)
  awardQuestRewards(sim)
end

local function buildQuestRows(sim)
  local rows = {}
  for _, quest in ipairs(ScrapSimulatorConfig.Quests) do
    local progress = sim.quests[quest.id] or 0
    local rewarded = sim.quests[string.format("%s_rewarded", quest.id)] == true
    table.insert(rows, {
      id = quest.id,
      label = quest.label,
      value = string.format("%d/%d", math.min(progress, quest.target), quest.target),
      description = string.format("Rewards %s cash and %s batteries", formatNumber(quest.rewardCash or 0), formatNumber(quest.rewardBatteries or 0)),
      badge = rewarded and "Claimed" or progress >= quest.target and "Ready" or "Active",
      selected = rewarded
    })
  end
  return rows
end

local function buildOfferCards(sim)
  local offers = {}
  for _, upgradeId in ipairs({ "radius", "capacity", "sell" }) do
    local definition = ScrapSimulatorConfig.ToolUpgrades[upgradeId]
    local level = sim.toolUpgrades[upgradeId] or 1
    local nextCost = definition.costs[level]
    local nextValue = definition.values[math.min(level + 1, #definition.values)]
    table.insert(offers, {
      id = string.format("upgrade_%s", upgradeId),
      label = definition.label,
      value = nextCost and string.format("$%s", formatNumber(nextCost)) or "MAXED",
      description = nextCost and string.format("Next value %s", tostring(nextValue)) or "Already fully upgraded",
      badge = nextCost and sim.cash >= nextCost and "Affordable" or "Upgrade"
    })
  end

  local currentZone = getZoneDefinitionByIndex(sim.zoneUnlocked)
  local nextZone = ScrapSimulatorConfig.Zones[sim.zoneUnlocked + 1]
  table.insert(offers, {
    id = nextZone and string.format("zone_%s", nextZone.id) or "crate_current",
    label = nextZone and string.format("Unlock %s", nextZone.name) or string.format("%s Crate", currentZone.name),
    value = nextZone and string.format("$%s", formatNumber(nextZone.unlockCost)) or string.format("$%s", formatNumber(currentZone.crateCost)),
    description = nextZone and "Push into the next scrapyard tier." or "Open a helper bot crate in your current zone.",
    badge = nextZone and (sim.cash >= nextZone.unlockCost and "Ready" or "Next Zone") or "Crate"
  })

  return offers
end

local function buildPanelTabs(sim)
  return {
    { id = "overview", label = "Overview", selected = sim.tutorialComplete ~= true },
    { id = "upgrades", label = "Upgrades", selected = sim.tutorialComplete == true and sim.zoneUnlocked < #ScrapSimulatorConfig.Zones },
    { id = "rebirth", label = "Rebirth", selected = sim.zoneUnlocked >= #ScrapSimulatorConfig.Zones or sim.rebirthCount > 0 }
  }
end

local function buildMetaSummary(sim)
  local ownedBots = 0
  for _, count in pairs(sim.ownedBots) do
    ownedBots += count
  end

  return string.format(
    "Lifetime scrap %s | Zones %d/%d | Bots owned %d | Daily streak %d",
    formatNumber(sim.stats.scrapCollectedLifetime),
    sim.zoneUnlocked,
    #ScrapSimulatorConfig.Zones,
    ownedBots,
    sim.daily.streak or 0
  )
end

local function buildHudPayload(player)
  local _, sim = getProfileAndSim(player)
  local zone = getZoneDefinitionByIndex(sim.currentZone)
  local economyProgress = math.clamp(sim.cash / ScrapSimulatorConfig.RebirthRequirementCash, 0, 1)

  local objective = sim.tutorialComplete and "Pulse magnet, sell scrap, improve bots, then chase your next rebirth." or ScrapSimulatorConfig.TutorialSteps[sim.tutorialStep]
  local botCount = #sim.equippedBots

  return {
    cashText = string.format("Cash: %s", formatNumber(sim.cash)),
    batteriesText = string.format("Batteries: %s", formatNumber(sim.batteries)),
    inventoryText = string.format("Inventory: %d / %d", sim.currentInventory, getMaxCapacity(sim)),
    zoneText = string.format("Zone: %s", zone.name),
    rebirthText = string.format("Rebirths: %d", sim.rebirthCount),
    objectiveText = objective,
    tasksText = string.format("Tasks: %s", getTaskSummary(sim)),
    dailyText = getDailyStatus(sim),
    botsText = string.format("Bots: %d equipped", botCount),
    persistenceText = ReplicatedStorage:GetAttribute("BloxkitPersistenceMode") == "memory_fallback" and "Local save preview only" or "",
    panelTabs = buildPanelTabs(sim),
    selectedPanelTab = sim.zoneUnlocked >= #ScrapSimulatorConfig.Zones and "rebirth" or sim.tutorialComplete and "upgrades" or "overview",
    economyText = string.format("Economy runway: %s / %s", formatNumber(sim.cash), formatNumber(ScrapSimulatorConfig.RebirthRequirementCash)),
    economyProgress = economyProgress,
    questRows = buildQuestRows(sim),
    offerCards = buildOfferCards(sim),
    metaSummary = buildMetaSummary(sim),
    crateSummary = string.format("%s crate costs %s and the daily reward is %s.", zone.name, formatNumber(zone.crateCost), getDailyStatus(sim))
  }
end

local function pushHud(player)
  local remote = getRemote("ScrapHudStateChanged")
  if remote then
    remote:FireClient(player, buildHudPayload(player))
  end
end

local function pushHudAll()
  for _, player in ipairs(Players:GetPlayers()) do
    pushHud(player)
  end
end

local function playSound(player, assetId, channel)
  pcall(function()
    AudioService.RequestClientPlayback(player, assetId, channel)
  end)
end

local function createPrompt(parent, name, actionText, objectText, holdDuration, callback)
  local prompt = InteractionService.EnsurePrompt(parent, {
    actionText = actionText,
    objectText = objectText,
    holdDuration = holdDuration or 0.1
  })
  prompt.Name = name
  prompt.Triggered:Connect(callback)
  return prompt
end

local function buildWorld()
  local world = ensureFolder(Workspace, "ScrapMagnetWorld")
  local zonesFolder = ensureFolder(world, "Zones")
  local stationsFolder = ensureFolder(world, "Stations")
  STATE.scrapNodes = {}

  for _, zone in ipairs(ScrapSimulatorConfig.Zones) do
    local zoneFolder = ensureFolder(zonesFolder, zone.name)
    local ground = ensurePart(zoneFolder, "Ground", {
      Anchored = true,
      CanCollide = true,
      Material = Enum.Material.Metal,
      Color = zone.index == 1 and Color3.fromRGB(81, 87, 99) or zone.index == 2 and Color3.fromRGB(101, 72, 52) or Color3.fromRGB(58, 108, 84),
      Size = Vector3.new(120, 2, 120),
      Position = zone.center
    })
    ground.Name = "Ground"

    ensurePart(zoneFolder, "Spawn", {
      ClassName = "SpawnLocation",
      Anchored = true,
      CanCollide = true,
      Material = Enum.Material.Neon,
      Color = Color3.fromRGB(91, 167, 255),
      Size = Vector3.new(8, 1, 8),
      Position = zone.spawn
    })

    local scrapFolder = ensureFolder(zoneFolder, "ScrapNodes")
    for index, nodeDef in ipairs(zone.scrapNodes) do
      local offset = NODE_OFFSETS[index]
      local node = ensurePart(scrapFolder, string.format("%s_%d", nodeDef.id, index), {
        Anchored = true,
        CanCollide = true,
        Material = Enum.Material.SmoothPlastic,
        Color = nodeDef.rarity == "legendary" and Color3.fromRGB(255, 211, 71)
          or nodeDef.rarity == "epic" and Color3.fromRGB(177, 92, 255)
          or nodeDef.rarity == "rare" and Color3.fromRGB(93, 194, 255)
          or Color3.fromRGB(189, 191, 199),
        Shape = Enum.PartType.Ball,
        Size = Vector3.new(3, 3, 3),
        Position = zone.center + offset
      })
      node:SetAttribute("NodeId", string.format("%s_%d", zone.id, index))
      node:SetAttribute("ZoneIndex", zone.index)
      node:SetAttribute("BaseValue", nodeDef.value)
      node:SetAttribute("RespawnTime", nodeDef.respawn)
      node:SetAttribute("Active", true)
      node:SetAttribute("AssetLabel", nodeDef.label)
      table.insert(STATE.scrapNodes, {
        part = node,
        zoneIndex = zone.index,
        value = nodeDef.value,
        respawn = nodeDef.respawn
      })
    end

    local crateMachine = ensurePart(stationsFolder, string.format("CrateMachine_%d", zone.index), {
      Anchored = true,
      CanCollide = true,
      Material = Enum.Material.DiamondPlate,
      Color = Color3.fromRGB(46, 74, 88),
      Size = Vector3.new(8, 8, 8),
      Position = zone.center + Vector3.new(20, 4, 20)
    })
    crateMachine:SetAttribute("ZoneIndex", zone.index)

    createPrompt(crateMachine, "CratePrompt", "Open", string.format("%s Crate", zone.name), 0.15, function(player)
      ScrapSimulatorService.OpenCrate(player, zone.index)
    end)

    if zone.index > 1 then
      local gate = ensurePart(stationsFolder, string.format("Gate_%d", zone.index), {
        Anchored = true,
        CanCollide = true,
        Material = Enum.Material.Neon,
        Color = Color3.fromRGB(239, 130, 59),
        Size = Vector3.new(6, 10, 1),
        Position = zone.center + Vector3.new(-48, 5, 0)
      })
      gate:SetAttribute("ZoneIndex", zone.index)
      createPrompt(gate, "GatePrompt", "Travel", zone.name, 0.15, function(player)
        ScrapSimulatorService.TryUseZoneGate(player, zone.index)
      end)
    end
  end

  local starterZone = ScrapSimulatorConfig.Zones[1]

  local sellStation = ensurePart(stationsFolder, "SellStation", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.Neon,
    Color = Color3.fromRGB(102, 213, 132),
    Size = Vector3.new(10, 6, 10),
    Position = starterZone.center + Vector3.new(-20, 3, 20)
  })
  createPrompt(sellStation, "SellPrompt", "Sell", "Compacting Station", 0.1, function(player)
    ScrapSimulatorService.SellInventory(player)
  end)

  local kioskBase = starterZone.center + Vector3.new(-24, 3, -20)
  local upgradeOrder = { "radius", "pull", "capacity", "sell" }
  for index, upgradeId in ipairs(upgradeOrder) do
    local pad = ensurePart(stationsFolder, string.format("Upgrade_%s", upgradeId), {
      Anchored = true,
      CanCollide = true,
      Material = Enum.Material.SmoothPlastic,
      Color = Color3.fromRGB(91, 167, 255),
      Size = Vector3.new(6, 2, 6),
      Position = kioskBase + Vector3.new((index - 1) * 8, 0, 0)
    })
    createPrompt(pad, "UpgradePrompt", "Buy", ScrapSimulatorConfig.ToolUpgrades[upgradeId].label, 0.1, function(player)
      ScrapSimulatorService.BuyUpgrade(player, upgradeId)
    end)
  end

  local metaBase = starterZone.center + Vector3.new(28, 3, -20)
  local metaOrder = { "bot_slots", "luck", "capacity", "auto_sell" }
  for index, upgradeId in ipairs(metaOrder) do
    local pad = ensurePart(stationsFolder, string.format("Meta_%s", upgradeId), {
      Anchored = true,
      CanCollide = true,
      Material = Enum.Material.SmoothPlastic,
      Color = Color3.fromRGB(255, 217, 94),
      Size = Vector3.new(6, 2, 6),
      Position = metaBase + Vector3.new((index - 1) * 8, 0, 0)
    })
    createPrompt(pad, "MetaPrompt", "Spend", ScrapSimulatorConfig.PermanentUpgrades[upgradeId].label, 0.1, function(player)
      ScrapSimulatorService.BuyPermanentUpgrade(player, upgradeId)
    end)
  end

  local dailyKiosk = ensurePart(stationsFolder, "DailyRewardKiosk", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.Neon,
    Color = Color3.fromRGB(246, 237, 116),
    Size = Vector3.new(8, 8, 8),
    Position = starterZone.center + Vector3.new(0, 4, -28)
  })
  createPrompt(dailyKiosk, "DailyPrompt", "Claim", "Daily Reward", 0.1, function(player)
    ScrapSimulatorService.ClaimDailyReward(player)
  end)

  local rebirthShrine = ensurePart(stationsFolder, "RebirthShrine", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.Neon,
    Color = Color3.fromRGB(227, 71, 87),
    Size = Vector3.new(10, 12, 10),
    Position = ScrapSimulatorConfig.Zones[3].center + Vector3.new(26, 6, -24)
  })
  createPrompt(rebirthShrine, "RebirthPrompt", "Rebirth", "Prestige Reactor", 0.2, function(player)
    ScrapSimulatorService.TryRebirth(player)
  end)

  local taskBoard = ensurePart(stationsFolder, "TaskBoard", {
    Anchored = true,
    CanCollide = true,
    Material = Enum.Material.WoodPlanks,
    Color = Color3.fromRGB(127, 94, 64),
    Size = Vector3.new(10, 8, 1),
    Position = starterZone.center + Vector3.new(18, 4, -12)
  })
  createPrompt(taskBoard, "TaskPrompt", "Review", "Task Board", 0.1, function(player)
    pushHud(player)
  end)

  return world
end

local function ensureRuntime(player)
  STATE.runtime[player.UserId] = STATE.runtime[player.UserId] or {
    lastPulseAt = 0
  }
  return STATE.runtime[player.UserId]
end

local function setNodeActive(node, active)
  node.part:SetAttribute("Active", active)
  node.part.Transparency = active and 0 or 1
  node.part.CanCollide = active
end

local function respawnNode(node)
  task.delay(node.respawn, function()
    if node.part and node.part.Parent then
      setNodeActive(node, true)
    end
  end)
end

local function collectNode(player, node)
  local collected = false

  updateSim(player, function(_profile, sim)
    if sim.currentInventory >= getMaxCapacity(sim) then
      if sim.permanentUpgrades.auto_sell > 0 and sim.currentInventoryValue > 0 then
        sim.cash += math.floor(sim.currentInventoryValue * getSellMultiplier(sim))
        sim.stats.soldValueLifetime += sim.currentInventoryValue
        sim.currentInventory = 0
        sim.currentInventoryValue = 0
      else
        return
      end
    end

    sim.currentInventory += 1
    sim.currentInventoryValue += node.value
    sim.stats.scrapCollectedLifetime += 1

    local bonuses = getBotBonuses(sim)
    local batteryChance = ScrapSimulatorConfig.BaseBatteryDropChance + bonuses.batteryBonus + ((sim.permanentUpgrades.luck or 0) * 0.01)
    if math.random() < batteryChance then
      sim.batteries += 1
    end

    updateTutorial(sim)
    updateQuestProgress(sim)
    collected = true
  end)

  if collected then
    playSound(player, "pickup_sfx_placeholder", "world_sfx")
    pushHud(player)
    pushHudAll()
    setNodeActive(node, false)
    respawnNode(node)
  end
end

function ScrapSimulatorService.PulseMagnet(player)
  local runtime = ensureRuntime(player)
  local _, sim = getProfileAndSim(player)

  if os.clock() - runtime.lastPulseAt < getPulseCooldown(sim) then
    return
  end

  runtime.lastPulseAt = os.clock()

  local rootPart = getRootPart(player)
  if not rootPart then
    return
  end

  local radius = getMagnetRadius(sim)
  local candidates = {}
  for _, node in ipairs(STATE.scrapNodes) do
    if node.zoneIndex == sim.currentZone and node.part:GetAttribute("Active") ~= false then
      local distance = (node.part.Position - rootPart.Position).Magnitude
      if distance <= radius then
        table.insert(candidates, {
          distance = distance,
          node = node
        })
      end
    end
  end

  table.sort(candidates, function(left, right)
    return left.distance < right.distance
  end)

  local collected = 0
  local maxPerPulse = math.max(1, math.floor(1 + (getUpgradeValue(sim, "pull") - 1) * 2))
  for _, entry in ipairs(candidates) do
    collectNode(player, entry.node)
    collected += 1
    if collected >= maxPerPulse then
      break
    end
  end
end

function ScrapSimulatorService.SellInventory(player)
  updateSim(player, function(_profile, sim)
    if sim.currentInventoryValue <= 0 then
      return
    end

    local soldValue = math.floor(sim.currentInventoryValue * getSellMultiplier(sim))
    sim.cash += soldValue
    sim.stats.soldValueLifetime += soldValue
    sim.currentInventory = 0
    sim.currentInventoryValue = 0
    updateTutorial(sim)
    updateQuestProgress(sim)
  end)

  playSound(player, "sell_sfx_placeholder", "world_sfx")
  pushHud(player)
  pushHudAll()
end

function ScrapSimulatorService.BuyUpgrade(player, upgradeId)
  local definition = ScrapSimulatorConfig.ToolUpgrades[upgradeId]
  if not definition then
    return
  end

  updateSim(player, function(_profile, sim)
    local level = sim.toolUpgrades[upgradeId] or 1
    local cost = definition.costs[level]
    if not cost or sim.cash < cost then
      return
    end

    sim.cash -= cost
    sim.toolUpgrades[upgradeId] = math.min(level + 1, #definition.values)
    updateTutorial(sim)
    updateQuestProgress(sim)
  end)

  pushHud(player)
end

function ScrapSimulatorService.BuyPermanentUpgrade(player, upgradeId)
  local definition = ScrapSimulatorConfig.PermanentUpgrades[upgradeId]
  if not definition then
    return
  end

  updateSim(player, function(_profile, sim)
    local level = sim.permanentUpgrades[upgradeId] or 0
    if level >= (definition.maxLevel or 1) or sim.batteries < definition.cost then
      return
    end

    sim.batteries -= definition.cost
    sim.permanentUpgrades[upgradeId] = level + 1
    normalizeBots(sim)
    updateQuestProgress(sim)
  end)

  local humanoid = getHumanoid(player)
  if humanoid then
    local _, sim = getProfileAndSim(player)
    humanoid.WalkSpeed = 16 * (1 + ((sim.permanentUpgrades.walk_speed or 0) * 0.1))
  end

  pushHud(player)
end

local function pickWeightedBot(zoneIndex)
  local zone = getZoneDefinitionByIndex(zoneIndex)
  local crate = ScrapSimulatorConfig.Crates[zone.id]
  if not crate then
    return "rusty_helper"
  end

  local totalWeight = 0
  for _, reward in ipairs(crate.rewards) do
    totalWeight += reward.weight
  end

  local roll = math.random() * totalWeight
  local running = 0
  for _, reward in ipairs(crate.rewards) do
    running += reward.weight
    if roll <= running then
      return reward.botId
    end
  end

  return crate.rewards[1].botId
end

function ScrapSimulatorService.OpenCrate(player, zoneIndex)
  local zone = getZoneDefinitionByIndex(zoneIndex)
  if not zone then
    return
  end

  updateSim(player, function(_profile, sim)
    if zone.index > sim.zoneUnlocked or sim.cash < zone.crateCost then
      return
    end

    sim.cash -= zone.crateCost
    local botId = pickWeightedBot(zoneIndex)
    sim.ownedBots[botId] = (sim.ownedBots[botId] or 0) + 1
    sim.stats.cratesOpened += 1
    autoEquipBot(sim, botId)
    updateTutorial(sim)
    updateQuestProgress(sim)
  end)

  playSound(player, "crate_sfx_placeholder", "ui")
  pushHud(player)
end

function ScrapSimulatorService.OpenCurrentZoneCrate(player)
  local _, sim = getProfileAndSim(player)
  ScrapSimulatorService.OpenCrate(player, sim.currentZone or 1)
end

function ScrapSimulatorService.TryUseZoneGate(player, zoneIndex)
  local zone = getZoneDefinitionByIndex(zoneIndex)
  if not zone then
    return
  end

  updateSim(player, function(_profile, sim)
    if zone.index <= sim.zoneUnlocked then
      sim.currentZone = zone.index
      return
    end

    if zone.index == sim.zoneUnlocked + 1 and sim.cash >= zone.unlockCost then
      sim.cash -= zone.unlockCost
      sim.zoneUnlocked = zone.index
      sim.currentZone = zone.index
      sim.stats.zonesUnlockedLifetime += 1
      updateTutorial(sim)
      updateQuestProgress(sim)
    end
  end)

  local _, sim = getProfileAndSim(player)
  if sim.currentZone == zone.index then
    local fromZone = getZoneDefinitionByIndex(math.max(1, sim.currentZone - 1))
    TravelService.BeginLocalTravel(player, fromZone.id, zone.id, { reason = "zone_gate" })
    TravelService.CompleteLocalTravel(player)
    teleportPlayerToZone(player, zone.index)
  end

  pushHud(player)
end

function ScrapSimulatorService.TryUseNextZoneGate(player)
  local _, sim = getProfileAndSim(player)
  local targetZone = math.min((sim.currentZone or 1) + 1, #ScrapSimulatorConfig.Zones)
  ScrapSimulatorService.TryUseZoneGate(player, targetZone)
end

function ScrapSimulatorService.ClaimDailyReward(player)
  updateSim(player, function(_profile, sim)
    local dayKey = SimulatorProfile.GetDayKey()
    if sim.daily.lastClaimDay == dayKey then
      return
    end

    sim.daily.streak = math.clamp((sim.daily.streak or 0) + 1, 1, #ScrapSimulatorConfig.DailyRewards)
    sim.daily.lastClaimDay = dayKey

    local reward = ScrapSimulatorConfig.DailyRewards[sim.daily.streak]
    sim.cash += reward.cash or 0
    sim.batteries += reward.batteries or 0
  end)

  pushHud(player)
end

function ScrapSimulatorService.TryRebirth(player)
  updateSim(player, function(_profile, sim)
    if sim.cash < ScrapSimulatorConfig.RebirthRequirementCash or sim.zoneUnlocked < #ScrapSimulatorConfig.Zones then
      return
    end

    sim.cash = 0
    sim.currentInventory = 0
    sim.currentInventoryValue = 0
    sim.zoneUnlocked = 1
    sim.currentZone = 1
    sim.rebirthCount += 1
    sim.toolUpgrades = {
      radius = 1,
      pull = 1,
      capacity = 1,
      sell = 1
    }
    updateQuestProgress(sim)
  end)

  teleportPlayerToZone(player, 1)
  pushHud(player)
end

function ScrapSimulatorService.ApplyDevPreset(player, presetId)
  if not RunService:IsStudio() then
    return
  end

  updateSim(player, function(_profile, sim)
    if presetId == "starter_plus" then
      sim.cash = math.max(sim.cash, 500)
      sim.batteries = math.max(sim.batteries, 20)
    elseif presetId == "zone_two_ready" then
      sim.cash = math.max(sim.cash, 6000)
      sim.batteries = math.max(sim.batteries, 40)
      sim.zoneUnlocked = math.max(sim.zoneUnlocked, 1)
      sim.currentZone = 1
    elseif presetId == "rebirth_ready" then
      sim.cash = math.max(sim.cash, 300000)
      sim.batteries = math.max(sim.batteries, 75)
      sim.zoneUnlocked = #ScrapSimulatorConfig.Zones
      sim.currentZone = #ScrapSimulatorConfig.Zones
    end

    updateQuestProgress(sim)
    updateTutorial(sim)
  end)

  local _, sim = getProfileAndSim(player)
  teleportPlayerToZone(player, sim.currentZone or 1)
  pushHud(player)
end

local function connectPlayer(player)
  ensureRuntime(player)

  local function onCharacter(character)
    local humanoid = character:FindFirstChildOfClass("Humanoid")
    if humanoid then
      local _, sim = getProfileAndSim(player)
      humanoid.WalkSpeed = 16 * (1 + ((sim.permanentUpgrades.walk_speed or 0) * 0.1))
      task.defer(function()
        teleportPlayerToZone(player, sim.currentZone or 1)
        pushHud(player)
      end)
    end
  end

  player.CharacterAdded:Connect(onCharacter)
  if player.Character then
    onCharacter(player.Character)
  end
end

function ScrapSimulatorService.Initialize(_context)
  if STATE.initialized then
    return
  end

  STATE.initialized = true
  STATE.world = buildWorld()

  local magnetRemote = getRemote("MagnetPulseRequested")
  if magnetRemote then
    magnetRemote.OnServerEvent:Connect(function(player)
      ScrapSimulatorService.PulseMagnet(player)
    end)
  end

  local sellRemote = getRemote("SellRequested")
  if sellRemote then
    sellRemote.OnServerEvent:Connect(function(player)
      ScrapSimulatorService.SellInventory(player)
    end)
  end

  local upgradeRemote = getRemote("UpgradeRequested")
  if upgradeRemote then
    upgradeRemote.OnServerEvent:Connect(function(player, upgradeId)
      if type(upgradeId) ~= "string" then
        return
      end
      ScrapSimulatorService.BuyUpgrade(player, upgradeId)
    end)
  end

  local nextZoneRemote = getRemote("NextZoneRequested")
  if nextZoneRemote then
    nextZoneRemote.OnServerEvent:Connect(function(player)
      ScrapSimulatorService.TryUseNextZoneGate(player)
    end)
  end

  local crateRemote = getRemote("OpenCrateRequested")
  if crateRemote then
    crateRemote.OnServerEvent:Connect(function(player)
      ScrapSimulatorService.OpenCurrentZoneCrate(player)
    end)
  end

  local dailyRemote = getRemote("DailyRewardRequested")
  if dailyRemote then
    dailyRemote.OnServerEvent:Connect(function(player)
      ScrapSimulatorService.ClaimDailyReward(player)
    end)
  end

  local rebirthRemote = getRemote("RebirthRequested")
  if rebirthRemote then
    rebirthRemote.OnServerEvent:Connect(function(player)
      ScrapSimulatorService.TryRebirth(player)
    end)
  end

  local permanentUpgradeRemote = getRemote("PermanentUpgradeRequested")
  if permanentUpgradeRemote then
    permanentUpgradeRemote.OnServerEvent:Connect(function(player, upgradeId)
      if type(upgradeId) ~= "string" then
        return
      end
      ScrapSimulatorService.BuyPermanentUpgrade(player, upgradeId)
    end)
  end

  local devPresetRemote = getRemote("DevPresetRequested")
  if devPresetRemote then
    devPresetRemote.OnServerEvent:Connect(function(player, presetId)
      if type(presetId) ~= "string" then
        return
      end
      ScrapSimulatorService.ApplyDevPreset(player, presetId)
    end)
  end

  for _, player in ipairs(Players:GetPlayers()) do
    connectPlayer(player)
  end

  Players.PlayerAdded:Connect(connectPlayer)
  Players.PlayerRemoving:Connect(function(player)
    STATE.runtime[player.UserId] = nil
  end)
end

function ScrapSimulatorService.Start(_context)
  task.spawn(function()
    while task.wait(1) do
      pushHudAll()
    end
  end)
end

return ScrapSimulatorService
