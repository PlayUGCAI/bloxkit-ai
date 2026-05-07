--!nonstrict

return {
  Zones = {
    {
      id = "starter_yard",
      name = "Starter Yard",
      index = 1,
      center = Vector3.new(0, 0, 0),
      spawn = Vector3.new(0, 4, 0),
      unlockCost = 0,
      crateCost = 250,
      scrapNodes = {
        { id = "rust_bolt", label = "Rust Bolt", value = 1, rarity = "common", respawn = 3 },
        { id = "metal_plate", label = "Metal Plate", value = 3, rarity = "common", respawn = 4 },
        { id = "copper_coil", label = "Copper Coil", value = 8, rarity = "rare", respawn = 6 },
        { id = "mini_battery_pack", label = "Mini Battery Pack", value = 15, rarity = "epic", respawn = 8 }
      }
    },
    {
      id = "industrial_dump",
      name = "Industrial Dump",
      index = 2,
      center = Vector3.new(180, 0, 0),
      spawn = Vector3.new(180, 4, 0),
      unlockCost = 5000,
      crateCost = 3500,
      scrapNodes = {
        { id = "steel_chunk", label = "Steel Chunk", value = 12, rarity = "common", respawn = 3 },
        { id = "motor_core", label = "Motor Core", value = 25, rarity = "rare", respawn = 4 },
        { id = "broken_cpu", label = "Broken CPU", value = 60, rarity = "epic", respawn = 6 },
        { id = "power_cell", label = "Power Cell", value = 100, rarity = "legendary", respawn = 8 }
      }
    },
    {
      id = "toxic_tech_field",
      name = "Toxic Tech Field",
      index = 3,
      center = Vector3.new(360, 0, 0),
      spawn = Vector3.new(360, 4, 0),
      unlockCost = 50000,
      crateCost = 25000,
      scrapNodes = {
        { id = "neon_wire_bundle", label = "Neon Wire Bundle", value = 75, rarity = "common", respawn = 3 },
        { id = "reactor_shell", label = "Reactor Shell", value = 150, rarity = "rare", respawn = 4 },
        { id = "quantum_scrap", label = "Quantum Scrap", value = 350, rarity = "epic", respawn = 6 },
        { id = "corrupted_core", label = "Corrupted Core", value = 700, rarity = "legendary", respawn = 8 }
      }
    }
  },
  ToolUpgrades = {
    radius = {
      label = "Radius",
      values = { 16, 22, 30, 40, 52 },
      costs = { 100, 300, 900, 2500, 7500 }
    },
    pull = {
      label = "Pull Speed",
      values = { 1.0, 1.15, 1.35, 1.6, 1.9 },
      costs = { 150, 500, 1500, 4500, 12000 }
    },
    capacity = {
      label = "Capacity",
      values = { 25, 50, 100, 250, 500 },
      costs = { 100, 400, 1200, 3500, 10000 }
    },
    sell = {
      label = "Sell Bonus",
      values = { 1.0, 1.1, 1.25, 1.45, 1.7 },
      costs = { 500, 1500, 5000, 15000 }
    }
  },
  PermanentUpgrades = {
    bot_slots = { label = "+1 Bot Slot", cost = 25, maxLevel = 2 },
    luck = { label = "+5% Luck", cost = 15, maxLevel = 5 },
    capacity = { label = "+20 Base Capacity", cost = 20, maxLevel = 5 },
    walk_speed = { label = "+10% Walk Speed", cost = 20, maxLevel = 3 },
    auto_sell = { label = "Unlock Auto Sell", cost = 30, maxLevel = 1 },
    auto_pulse = { label = "Unlock Auto Pulse", cost = 50, maxLevel = 1 }
  },
  Bots = {
    rusty_helper = { label = "Rusty Helper", rarity = "common", valueMult = 0.05, pullMult = 0.03, batteryBonus = 0.01 },
    magnet_mite = { label = "Magnet Mite", rarity = "common", valueMult = 0.06, pullMult = 0.04, batteryBonus = 0.01 },
    clamp_drone = { label = "Clamp Drone", rarity = "rare", valueMult = 0.1, pullMult = 0.07, batteryBonus = 0.02 },
    sorter_bot = { label = "Sorter Bot", rarity = "rare", valueMult = 0.12, pullMult = 0.08, batteryBonus = 0.02 },
    copper_hound = { label = "Copper Hound", rarity = "epic", valueMult = 0.18, pullMult = 0.12, batteryBonus = 0.04 },
    reactor_ferret = { label = "Reactor Ferret", rarity = "epic", valueMult = 0.22, pullMult = 0.14, batteryBonus = 0.04 },
    junk_titan = { label = "Junk Titan", rarity = "legendary", valueMult = 0.35, pullMult = 0.2, batteryBonus = 0.08 }
  },
  Crates = {
    starter_yard = {
      rewards = {
        { botId = "rusty_helper", weight = 70 },
        { botId = "magnet_mite", weight = 24 },
        { botId = "clamp_drone", weight = 5 },
        { botId = "copper_hound", weight = 1 }
      }
    },
    industrial_dump = {
      rewards = {
        { botId = "clamp_drone", weight = 60 },
        { botId = "sorter_bot", weight = 28 },
        { botId = "copper_hound", weight = 10 },
        { botId = "reactor_ferret", weight = 2 }
      }
    },
    toxic_tech_field = {
      rewards = {
        { botId = "sorter_bot", weight = 45 },
        { botId = "copper_hound", weight = 35 },
        { botId = "reactor_ferret", weight = 17 },
        { botId = "junk_titan", weight = 3 }
      }
    }
  },
  DailyRewards = {
    { cash = 250, batteries = 0 },
    { cash = 500, batteries = 2 },
    { cash = 1000, batteries = 0 },
    { cash = 1500, batteries = 3 },
    { cash = 2500, batteries = 5 },
    { cash = 4000, batteries = 6 },
    { cash = 6000, batteries = 8 }
  },
  Quests = {
    { id = "collect_scrap", label = "Collect 50 scrap", target = 50, rewardCash = 500, rewardBatteries = 2, stat = "scrapCollectedLifetime" },
    { id = "sell_scrap", label = "Sell 500 value", target = 500, rewardCash = 750, rewardBatteries = 2, stat = "soldValueLifetime" },
    { id = "open_crate", label = "Open 1 crate", target = 1, rewardCash = 500, rewardBatteries = 3, stat = "cratesOpened" },
    { id = "unlock_zone", label = "Unlock Industrial Dump", target = 1, rewardCash = 1500, rewardBatteries = 4, stat = "zonesUnlockedLifetime" }
  },
  TutorialSteps = {
    "Collect 3 scrap with your magnet pulse.",
    "Sell your scrap at the compacting station.",
    "Buy your first upgrade from the upgrade pad.",
    "Open your first bot crate.",
    "Unlock the next yard."
  },
  MagnetCooldownSeconds = 0.55,
  BaseBatteryDropChance = 0.08,
  RebirthRequirementCash = 250000,
  RebirthCashMultiplier = 0.5
}
