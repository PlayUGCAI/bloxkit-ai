--!nonstrict

local SimulatorProfile = {}

local DEFAULT_STATE = {
  cash = 0,
  batteries = 0,
  currentInventory = 0,
  currentInventoryValue = 0,
  zoneUnlocked = 1,
  currentZone = 1,
  rebirthCount = 0,
  toolUpgrades = {
    radius = 1,
    pull = 1,
    capacity = 1,
    sell = 1
  },
  permanentUpgrades = {
    bot_slots = 0,
    luck = 0,
    capacity = 0,
    walk_speed = 0,
    auto_sell = 0,
    auto_pulse = 0
  },
  ownedBots = {},
  equippedBots = {},
  daily = {
    streak = 0,
    lastClaimDay = nil
  },
  quests = {},
  tutorialStep = 1,
  tutorialComplete = false,
  stats = {
    scrapCollectedLifetime = 0,
    soldValueLifetime = 0,
    cratesOpened = 0,
    zonesUnlockedLifetime = 0
  }
}

local function clone(value)
  if type(value) ~= "table" then
    return value
  end

  local copy = {}
  for key, entry in pairs(value) do
    copy[key] = clone(entry)
  end
  return copy
end

local function mergeMissing(target, defaults)
  for key, value in pairs(defaults) do
    if target[key] == nil then
      target[key] = clone(value)
    elseif type(value) == "table" and type(target[key]) == "table" then
      mergeMissing(target[key], value)
    end
  end
end

function SimulatorProfile.Ensure(profile)
  profile.progression.scrapMagnet = profile.progression.scrapMagnet or {}
  mergeMissing(profile.progression.scrapMagnet, DEFAULT_STATE)
  return profile.progression.scrapMagnet
end

function SimulatorProfile.GetDayKey()
  return os.date("%Y-%j")
end

return SimulatorProfile
