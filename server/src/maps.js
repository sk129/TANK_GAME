const { WORLD } = require("./config");

function createMap(seed = Date.now()) {
  let s = seed >>> 0;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const { cols, rows } = WORLD;
  const tiles = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => {
      if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) return 2; // steel
      if (rand() < 0.095) return 1; // brick
      return 0;
    })
  );
  // Keep spawn zones and central corridors open.
  for (let y = rows - 6; y < rows - 1; y++)
    for (let x = 1; x < 7; x++) tiles[y][x] = 0;
  for (let y = rows - 6; y < rows - 1; y++)
    for (let x = cols - 7; x < cols - 1; x++) tiles[y][x] = 0;
  for (let x = 1; x < cols - 1; x++) tiles[rows - 3][x] = 0;
  return tiles;
}
module.exports = { createMap };