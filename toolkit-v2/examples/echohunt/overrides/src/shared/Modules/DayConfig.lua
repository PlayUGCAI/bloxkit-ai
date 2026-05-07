--!nonstrict
return {
  Name = "DayConfig",
  FeatureId = "core_loop",
  QueueCountdown = 3,
  QueueMinimumPlayers = 1,
  ResetDelay = 6,
  HubSpawn = Vector3.new(0, 6, 0),
  DaySpawns = {
    Vector3.new(126, 6, 0),
    Vector3.new(132, 6, 4),
    Vector3.new(132, 6, -4),
    Vector3.new(138, 6, 0)
  },
  SafeRoomSpawn = Vector3.new(246, 6, 0),
  ObjectiveLobby = "Step onto the queue pad to start Day 1.",
  ObjectiveDay = "Collect all keys, stay quiet, hide from the Clicker, then unlock the exit.",
  ObjectiveSafeRoom = "You made it. Take a breath, then queue up again."
}
