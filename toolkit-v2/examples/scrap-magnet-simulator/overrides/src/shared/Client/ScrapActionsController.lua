--!nonstrict

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local ScrapActionsController = {
  Name = "ScrapActionsController",
  FeatureId = "simulator_ui"
}

local screenGui

local buttonRows = {
  {
    { label = "Sell", remote = "SellRequested" },
    { label = "Daily", remote = "DailyRewardRequested" },
    { label = "Crate", remote = "OpenCrateRequested" },
    { label = "Next Yard", remote = "NextZoneRequested" },
    { label = "Rebirth", remote = "RebirthRequested" }
  },
  {
    { label = "Radius+", remote = "UpgradeRequested", args = { "radius" } },
    { label = "Pull+", remote = "UpgradeRequested", args = { "pull" } },
    { label = "Cap+", remote = "UpgradeRequested", args = { "capacity" } },
    { label = "Value+", remote = "UpgradeRequested", args = { "sell" } }
  },
  {
    { label = "Bot Slot+", remote = "PermanentUpgradeRequested", args = { "bot_slots" } },
    { label = "Luck+", remote = "PermanentUpgradeRequested", args = { "luck" } },
    { label = "Meta Cap+", remote = "PermanentUpgradeRequested", args = { "capacity" } },
    { label = "Auto Sell", remote = "PermanentUpgradeRequested", args = { "auto_sell" } }
  }
}

local function fireRemote(remoteName, args)
  local remotes = ReplicatedStorage:FindFirstChild("Remotes")
  local remote = remotes and remotes:FindFirstChild(remoteName)
  if not remote then
    return
  end

  remote:FireServer(unpack(args or {}))
end

local function createButton(parent, definition)
  local button = Instance.new("TextButton")
  button.Name = definition.label:gsub("%W+", "")
  button.Size = UDim2.new(0, 92, 0, 34)
  button.BackgroundColor3 = Color3.fromRGB(42, 51, 65)
  button.TextColor3 = Color3.fromRGB(243, 239, 227)
  button.TextSize = 14
  button.Font = Enum.Font.GothamBold
  button.Text = definition.label
  button.AutoButtonColor = true
  button.Parent = parent

  local corner = Instance.new("UICorner")
  corner.CornerRadius = UDim.new(0, 10)
  corner.Parent = button

  button.Activated:Connect(function()
    fireRemote(definition.remote, definition.args)
  end)

  return button
end

local function ensureActionBar()
  if screenGui then
    return screenGui
  end

  local player = Players.LocalPlayer
  local playerGui = player:FindFirstChildOfClass("PlayerGui") or player:FindFirstChild("PlayerGui")
  if not playerGui then
    return nil
  end

  screenGui = Instance.new("ScreenGui")
  screenGui.Name = "ScrapMagnetActions"
  screenGui.ResetOnSpawn = false
  screenGui.Parent = playerGui

  local frame = Instance.new("Frame")
  frame.Name = "ActionsPanel"
  frame.Size = UDim2.fromOffset(500, 154)
  frame.Position = UDim2.new(0, 24, 0, 300)
  frame.BackgroundColor3 = Color3.fromRGB(19, 24, 32)
  frame.BackgroundTransparency = 0.08
  frame.Parent = screenGui

  local frameCorner = Instance.new("UICorner")
  frameCorner.CornerRadius = UDim.new(0, 14)
  frameCorner.Parent = frame

  local padding = Instance.new("UIPadding")
  padding.PaddingTop = UDim.new(0, 12)
  padding.PaddingBottom = UDim.new(0, 12)
  padding.PaddingLeft = UDim.new(0, 12)
  padding.PaddingRight = UDim.new(0, 12)
  padding.Parent = frame

  local layout = Instance.new("UIListLayout")
  layout.Padding = UDim.new(0, 8)
  layout.FillDirection = Enum.FillDirection.Vertical
  layout.Parent = frame

  for _, rowDefinitions in ipairs(buttonRows) do
    local row = Instance.new("Frame")
    row.Name = "Row"
    row.Size = UDim2.new(1, 0, 0, 36)
    row.BackgroundTransparency = 1
    row.Parent = frame

    local rowLayout = Instance.new("UIListLayout")
    rowLayout.Padding = UDim.new(0, 8)
    rowLayout.FillDirection = Enum.FillDirection.Horizontal
    rowLayout.Parent = row

    for _, definition in ipairs(rowDefinitions) do
      createButton(row, definition)
    end
  end

  return screenGui
end

function ScrapActionsController.Initialize(_context)
  ensureActionBar()
end

function ScrapActionsController.Start(_context)
end

return ScrapActionsController
