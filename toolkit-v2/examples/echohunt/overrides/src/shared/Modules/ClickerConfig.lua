--!nonstrict
return {
  Name = "ClickerConfig",
  FeatureId = "clicker_ai",
  SpawnPosition = Vector3.new(178, 4, -24),
  PatrolPoints = {
    Vector3.new(156, 4, -18),
    Vector3.new(184, 4, -14),
    Vector3.new(190, 4, 14),
    Vector3.new(154, 4, 10)
  },
  PatrolSpeed = 10,
  InvestigateSpeed = 12,
  ChaseSpeed = 18,
  ReachDistance = 4,
  ScreamInterval = 6,
  Damage = 18,
  AttackCooldown = 1.3,
  NoiseMemorySeconds = 4
}
