--!nonstrict

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local MagnetInputController = {
  Name = "MagnetInputController",
  FeatureId = "core_loop"
}

local lastPulseAt = 0

function MagnetInputController.Initialize(_context)
  local remotes = ReplicatedStorage:FindFirstChild("Remotes")
  local remote = remotes and remotes:FindFirstChild("MagnetPulseRequested")
  if not remote then
    return
  end

  UserInputService.InputBegan:Connect(function(input, processed)
    if processed then
      return
    end

    if input.KeyCode ~= Enum.KeyCode.E and input.KeyCode ~= Enum.KeyCode.ButtonX then
      return
    end

    if os.clock() - lastPulseAt < 0.2 then
      return
    end

    lastPulseAt = os.clock()
    remote:FireServer()
  end)
end

function MagnetInputController.Start(_context)
end

return MagnetInputController
