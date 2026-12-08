module.exports = {
  TICK_RATE: 40,
  SNAPSHOT_RATE: 20,
  MAX_PLAYERS: 4,
  ROOM_CODE_LENGTH: 4,
  WORLD: { cols: 26, rows: 18, tile: 32 },
  PLAYER: { speed: 145, size: 23, reload: 420, maxHp: 3 },
  BULLET: { speed: 330, size: 7, damage: 1, life: 1800 },
  ENEMY: { speed: 75, size: 23, reload: 1450, maxHp: 1 },
  MODES: ["coop", "pvp"]
};