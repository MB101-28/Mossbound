import {
  COTTAGE_HEIGHT,
  COTTAGE_WIDTH,
  REGION_INFO,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './data';
import { RegionId, TerrainTileType, WorldProp } from './types';

export interface WorldMapData {
  width: number;
  height: number;
  tiles: TerrainTileType[][];
  props: WorldProp[];
  cottageDoorWorld: { x: number; y: number };
  cottageSpawnInside: { x: number; y: number };
  cottageExitInside: { x: number; y: number };
  cottageSpawnOutside: { x: number; y: number };
  buildings: {
    id: string;
    name: string;
    x: number;
    y: number;
    w: number;
    h: number;
    style: 'player_cottage' | 'village_house' | 'bakery' | 'windmill' | 'workshop';
  }[];
}

// Deterministic pseudo-random helper so the handcrafted valley stays identical across loads
function hash2d(x: number, y: number, seed = 1337): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function getRegionAt(x: number, y: number): RegionId {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (tx <= 44 && ty <= 52) return 'fernwhisper';
  if (tx >= 45 && tx <= 84 && ty <= 48) return 'sunpetal';
  if (tx >= 85 && ty <= 48) return 'cloudberry';
  if (tx <= 39 && ty >= 53) return 'moonmilk';
  if (tx >= 40 && tx <= 84 && ty >= 49) return 'pebblebrook';
  return 'amberfall';
}

export function isWaterTile(tile: TerrainTileType): boolean {
  return tile === 'water' || tile === 'shallow_water';
}

export function isSolidTile(tile: TerrainTileType): boolean {
  return tile === 'water' || tile === 'cliff_wall';
}

export function buildWorldMap(): WorldMapData {
  const tiles: TerrainTileType[][] = [];
  for (let y = 0; y < WORLD_HEIGHT; y++) {
    const row: TerrainTileType[] = [];
    for (let x = 0; x < WORLD_WIDTH; x++) {
      const reg = getRegionAt(x, y);
      let base: TerrainTileType = 'grass';
      if (reg === 'fernwhisper') base = 'forest_moss';
      else if (reg === 'sunpetal') base = 'meadow_grass';
      else if (reg === 'cloudberry') base = 'highland_grass';
      else if (reg === 'pebblebrook') base = 'grass';
      else if (reg === 'moonmilk') base = 'forest_moss';
      else if (reg === 'amberfall') base = 'autumn_grass';
      row.push(base);
    }
    tiles.push(row);
  }

  const paintRect = (x1: number, y1: number, x2: number, y2: number, t: TerrainTileType) => {
    for (let y = Math.max(0, y1); y <= Math.min(WORLD_HEIGHT - 1, y2); y++) {
      for (let x = Math.max(0, x1); x <= Math.min(WORLD_WIDTH - 1, x2); x++) {
        tiles[y][x] = t;
      }
    }
  };

  const paintEllipse = (cx: number, cy: number, rx: number, ry: number, t: TerrainTileType) => {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        if (x < 0 || y < 0 || x >= WORLD_WIDTH || y >= WORLD_HEIGHT) continue;
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) tiles[y][x] = t;
      }
    }
  };

  const paintPath = (points: [number, number][], tile: TerrainTileType, radius = 1) => {
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[i + 1];
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
      for (let s = 0; s <= steps; s++) {
        const px = Math.round(x0 + ((x1 - x0) * s) / Math.max(1, steps));
        const py = Math.round(y0 + ((y1 - y0) * s) / Math.max(1, steps));
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const nx = px + dx;
            const ny = py + dy;
            if (nx > 0 && ny > 0 && nx < WORLD_WIDTH - 1 && ny < WORLD_HEIGHT - 1) {
              if (Math.abs(dx) + Math.abs(dy) <= radius + 0.5) {
                tiles[ny][nx] = tile;
              }
            }
          }
        }
      }
    }
  };

  // Perimeter cliffs / natural borders
  for (let x = 0; x < WORLD_WIDTH; x++) {
    tiles[0][x] = 'cliff_wall';
    tiles[1][x] = 'cliff_wall';
    tiles[WORLD_HEIGHT - 1][x] = 'cliff_wall';
  }
  for (let y = 0; y < WORLD_HEIGHT; y++) {
    tiles[y][0] = 'cliff_wall';
    tiles[y][WORLD_WIDTH - 1] = 'cliff_wall';
  }

  // Moonmilk Lake (southwest basin)
  paintEllipse(18, 72, 13, 10, 'sand');
  paintEllipse(18, 72, 11.5, 8.5, 'shallow_water');
  paintEllipse(18, 72, 9.5, 6.5, 'water');
  // Little central island inside Moonmilk Lake
  paintEllipse(18, 72, 2.6, 2.2, 'sand');
  paintEllipse(18, 72, 1.8, 1.4, 'forest_moss');

  // Winding Valley River flowing from Fernwhisper Cascade -> Moonmilk -> Pebblebrook -> Amberfall
  for (let x = 14; x <= 108; x++) {
    const ry = Math.round(51 + Math.sin(x * 0.14) * 2.5);
    for (let dy = -1; dy <= 1; dy++) {
      if (tiles[ry + dy]?.[x] && tiles[ry + dy][x] !== 'cliff_wall') {
        tiles[ry + dy][x] = dy === 0 ? 'water' : 'shallow_water';
      }
    }
  }
  // Waterfall pool in Fernwhisper
  paintEllipse(14, 37, 4.5, 3.2, 'shallow_water');
  paintEllipse(14, 37, 3, 2, 'water');

  // Sunpetal stream
  for (let y = 8; y <= 49; y++) {
    const rx = Math.round(74 + Math.sin(y * 0.22) * 2);
    if (tiles[y]?.[rx]) {
      tiles[y][rx] = 'shallow_water';
      tiles[y][rx + 1] = 'shallow_water';
    }
  }

  // Cloudberry Highlands snowy crests
  paintEllipse(103, 11, 11, 6, 'snow_patch');
  paintEllipse(92, 9, 7, 4, 'snow_patch');
  // Cliff ridge separating highlands slightly with clear passes
  for (let y = 4; y <= 44; y++) {
    if (y !== 21 && y !== 22 && y !== 23 && y !== 36 && y !== 37) {
      tiles[y][85] = 'cliff_wall';
    }
  }

  // Player Cottage hillside clearing in Fernwhisper Woods (seamlessly blended with forest moss!)
  paintRect(16, 15, 29, 28, 'forest_moss');
  // Starter garden soil plot just southwest of cottage
  paintRect(16, 23, 20, 26, 'soil');
  // Starter tilled patch so player immediately recognizes gardening spot
  tiles[24][17] = 'tilled_soil';
  tiles[24][18] = 'tilled_soil';
  tiles[25][17] = 'tilled_soil';

  // Pebblebrook Village Plaza
  paintEllipse(60, 66, 9, 7, 'cobble_plaza');
  paintEllipse(60, 66, 2.2, 1.8, 'shallow_water'); // Wishing fountain center

  // Paths connecting every region & bridges over rivers!
  paintPath(
    [
      [22, 22],
      [22, 30],
      [35, 34],
      [50, 34],
      [63, 27],
      [74, 24],
      [86, 22],
      [101, 24],
    ],
    'stone_path',
    1
  );
  paintPath(
    [
      [22, 28],
      [22, 46],
      [24, 62],
      [22, 72],
    ],
    'stone_path',
    1
  );
  paintPath(
    [
      [35, 34],
      [48, 46],
      [54, 58],
      [60, 66],
      [76, 67],
      [96, 70],
      [102, 72],
    ],
    'stone_path',
    1
  );
  paintPath(
    [
      [28, 72],
      [45, 70],
      [56, 66],
    ],
    'stone_path',
    1
  );
  paintPath(
    [
      [22, 28],
      [14, 34],
    ],
    'stone_path',
    0
  );

  // Wooden Bridges across water crossings so every region is smoothly reachable
  const bridgeSpots: [number, number][] = [
    [22, 50],
    [22, 51],
    [22, 52],
    [23, 50],
    [23, 51],
    [23, 52],
    [51, 50],
    [51, 51],
    [51, 52],
    [52, 50],
    [52, 51],
    [52, 52],
    [74, 23],
    [75, 23],
    [74, 24],
    [75, 24],
    [85, 50],
    [85, 51],
    [85, 52],
    [18, 65],
    [18, 66],
    [18, 67],
    [18, 68],
    [18, 69],
  ];
  for (const [bx, by] of bridgeSpots) {
    if (tiles[by]?.[bx]) tiles[by][bx] = 'wood_bridge';
  }
  // Pier into Moonmilk Lake
  for (let x = 20; x <= 26; x++) {
    tiles[72][x] = 'wood_bridge';
  }

  // Buildings
  const buildings: WorldMapData['buildings'] = [
    { id: 'b_cottage', name: 'Your Woodland Cottage', x: 20, y: 16, w: 5, h: 4, style: 'player_cottage' },
    { id: 'b_mallow', name: 'Mallow’s Greenhouse', x: 50, y: 58, w: 4, h: 3, style: 'village_house' },
    { id: 'b_pip', name: 'Pip’s Tinker Shed', x: 63, y: 55, w: 4, h: 3, style: 'workshop' },
    { id: 'b_winnie', name: 'Winnie’s Hearth Bakery', x: 68, y: 63, w: 5, h: 3, style: 'bakery' },
    { id: 'b_windmill', name: 'Sunpetal Windmill', x: 62, y: 14, w: 4, h: 4, style: 'windmill' },
    { id: 'b_cabin', name: 'Highland Lookout Cabin', x: 94, y: 20, w: 4, h: 3, style: 'village_house' },
  ];

  // Clear tiles under buildings to ground
  for (const b of buildings) {
    const bgTile = b.style === 'player_cottage' ? 'forest_moss' : 'grass';
    for (let yy = b.y; yy < b.y + b.h; yy++) {
      for (let xx = b.x; xx < b.x + b.w; xx++) {
        if (tiles[yy]?.[xx]) tiles[yy][xx] = bgTile;
      }
    }
  }

  // Hand-curated + deterministic natural props
  const props: WorldProp[] = [];
  let propIdx = 0;
  const addProp = (p: Omit<WorldProp, 'uid'>) => {
    props.push({ ...p, uid: `prop_${propIdx++}` });
  };

  // Cottage exterior props (matching reference image 1: workbench, easel, stepping stones, lantern, bell)
  addProp({ kind: 'workbench', x: 18.2, y: 20.6, region: 'fernwhisper', variant: 0, label: 'Outdoor Workbench' });
  addProp({ kind: 'easel', x: 20.4, y: 21.6, region: 'fernwhisper', variant: 0, label: 'Woodland Easel' });
  addProp({ kind: 'lantern_post', x: 25.4, y: 20.0, region: 'fernwhisper', variant: 0 });
  addProp({ kind: 'bell', x: 26.8, y: 19.6, region: 'fernwhisper', variant: 0, label: 'Cottage Brass Bell' });
  addProp({ kind: 'signpost', x: 24.4, y: 26.8, region: 'fernwhisper', variant: 0, label: 'East: Sunpetal & Village · South: Moonmilk Lake' });
  addProp({ kind: 'bench', x: 27.6, y: 26.0, region: 'fernwhisper', variant: 0 });
  // Lush framing trees & flowering bushes hugging the cottage terrace just like Reference Image 1
  addProp({ kind: 'tree_oak', x: 15.2, y: 17.8, region: 'fernwhisper', variant: 0, harvestableItemId: 'mat_wood' });
  addProp({ kind: 'tree_oak', x: 14.8, y: 21.5, region: 'fernwhisper', variant: 2, harvestableItemId: 'mat_wood' });
  addProp({ kind: 'tree_oak', x: 28.0, y: 17.5, region: 'fernwhisper', variant: 1, harvestableItemId: 'mat_wood' });
  addProp({ kind: 'tree_oak', x: 28.6, y: 22.8, region: 'fernwhisper', variant: 2, harvestableItemId: 'mat_wood' });
  addProp({ kind: 'tree_oak', x: 17.5, y: 14.8, region: 'fernwhisper', variant: 1, harvestableItemId: 'mat_wood' });
  addProp({ kind: 'tree_oak', x: 26.8, y: 14.8, region: 'fernwhisper', variant: 0, harvestableItemId: 'mat_wood' });
  addProp({ kind: 'berry_bush', x: 16.4, y: 19.8, region: 'fernwhisper', variant: 1, harvestableItemId: 'crop_strawberry' });
  addProp({ kind: 'berry_bush', x: 27.6, y: 20.6, region: 'fernwhisper', variant: 0, harvestableItemId: 'crop_blueberry' });
  addProp({ kind: 'wildflower', x: 19.2, y: 15.8, region: 'fernwhisper', variant: 0, harvestableItemId: 'mat_fiber' });
  addProp({ kind: 'wildflower', x: 25.4, y: 15.6, region: 'fernwhisper', variant: 1, harvestableItemId: 'mat_fiber' });

  // Secret & special landmarks props
  addProp({
    kind: 'message_bottle',
    x: 16,
    y: 35,
    region: 'fernwhisper',
    variant: 0,
    secretMessage: 'A rolled moss note says: "Feed a carrot to a Moss Rabbit and watch its ears wiggle!"',
  });
  addProp({
    kind: 'message_bottle',
    x: 18,
    y: 72,
    region: 'moonmilk',
    variant: 1,
    secretMessage: 'Carved into the island stone: "Moonflowers open brightest when lantern light meets the mist."',
  });
  addProp({ kind: 'windmill', x: 64, y: 16, region: 'sunpetal', variant: 0 });
  addProp({ kind: 'ruin_pillar', x: 16, y: 71, region: 'moonmilk', variant: 0 });
  addProp({ kind: 'ruin_pillar', x: 20, y: 73, region: 'moonmilk', variant: 1 });
  addProp({ kind: 'picnic_blanket', x: 98, y: 71, region: 'amberfall', variant: 0 });
  addProp({ kind: 'well', x: 56, y: 61, region: 'pebblebrook', variant: 0 });
  addProp({ kind: 'lantern_post', x: 57, y: 64, region: 'pebblebrook', variant: 0 });
  addProp({ kind: 'lantern_post', x: 63, y: 64, region: 'pebblebrook', variant: 0 });
  addProp({ kind: 'bench', x: 58, y: 69, region: 'pebblebrook', variant: 0 });

  // Scatter curated trees, wildflowers, berry bushes, mushrooms, shells, feathers, fossils, apples
  for (let y = 3; y < WORLD_HEIGHT - 3; y += 2) {
    for (let x = 3; x < WORLD_WIDTH - 3; x += 2) {
      const tile = tiles[y][x];
      if (tile === 'stone_path' || tile === 'wood_bridge' || tile === 'cobble_plaza' || tile === 'soil' || tile === 'tilled_soil' || isWaterTile(tile) || tile === 'cliff_wall') {
        continue;
      }
      // Keep cottage clearing, village square, and restoration centers open
      if (x >= 14 && x <= 30 && y >= 14 && y <= 29) continue;
      if (Math.hypot(x - 60, y - 66) < 11) continue;
      if (Math.hypot(x - 24, y - 28) < 4) continue;
      if (Math.hypot(x - 63, y - 26) < 5) continue;
      if (Math.hypot(x - 102, y - 24) < 5) continue;
      if (Math.hypot(x - 101, y - 72) < 5) continue;

      let nearBuilding = false;
      for (const b of buildings) {
        if (x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 2) {
          nearBuilding = true;
          break;
        }
      }
      if (nearBuilding) continue;

      const r = hash2d(x, y, 42);
      const reg = getRegionAt(x, y);

      if (reg === 'fernwhisper') {
        if (r < 0.14) addProp({ kind: 'tree_oak', x, y, region: reg, variant: Math.floor(r * 100) % 3, harvestableItemId: 'mat_wood' });
        else if (r < 0.175) addProp({ kind: 'glow_mushroom', x, y, region: reg, variant: Math.floor(r * 90) % 3, harvestableItemId: 'forage_mushroom' });
        else if (r < 0.21) addProp({ kind: 'berry_bush', x, y, region: reg, variant: 0, harvestableItemId: 'crop_blueberry' });
        else if (r < 0.235) addProp({ kind: 'wildflower', x, y, region: reg, variant: Math.floor(r * 70) % 4, harvestableItemId: 'mat_fiber' });
        else if (r < 0.245) addProp({ kind: 'feather', x, y, region: reg, variant: 0, harvestableItemId: 'col_feather' });
      } else if (reg === 'sunpetal') {
        if (r < 0.04) addProp({ kind: 'tree_blossom', x, y, region: reg, variant: Math.floor(r * 100) % 2, harvestableItemId: 'mat_wood' });
        else if (r < 0.18) addProp({ kind: 'wildflower', x, y, region: reg, variant: Math.floor(r * 120) % 4, harvestableItemId: 'mat_petal_dust' });
        else if (r < 0.205) addProp({ kind: 'berry_bush', x, y, region: reg, variant: 1, harvestableItemId: 'crop_strawberry' });
        else if (r < 0.215) addProp({ kind: 'feather', x, y, region: reg, variant: 1, harvestableItemId: 'col_feather' });
      } else if (reg === 'cloudberry') {
        if (r < 0.13) addProp({ kind: 'tree_pine', x, y, region: reg, variant: Math.floor(r * 100) % 2, harvestableItemId: 'mat_wood' });
        else if (r < 0.16) addProp({ kind: 'berry_bush', x, y, region: reg, variant: 2, harvestableItemId: 'forage_cloudberry' });
        else if (r < 0.185) addProp({ kind: 'rock', x, y, region: reg, variant: 0, harvestableItemId: 'mat_stone' });
        else if (r < 0.195) addProp({ kind: 'fossil', x, y, region: reg, variant: 0, harvestableItemId: 'col_fossil' });
      } else if (reg === 'moonmilk') {
        if (tile === 'sand') {
          if (r < 0.22) addProp({ kind: 'shell', x, y, region: reg, variant: 0, harvestableItemId: 'col_shell' });
        } else {
          if (r < 0.09) addProp({ kind: 'tree_oak', x, y, region: reg, variant: 1, harvestableItemId: 'mat_wood' });
          else if (r < 0.14) addProp({ kind: 'glow_mushroom', x, y, region: reg, variant: 1, harvestableItemId: 'forage_mushroom' });
          else if (r < 0.16) addProp({ kind: 'rock', x, y, region: reg, variant: 1, harvestableItemId: 'mat_stone' });
        }
      } else if (reg === 'pebblebrook') {
        if (r < 0.05) addProp({ kind: 'tree_blossom', x, y, region: reg, variant: 0, harvestableItemId: 'mat_wood' });
        else if (r < 0.11) addProp({ kind: 'wildflower', x, y, region: reg, variant: Math.floor(r * 80) % 4, harvestableItemId: 'mat_fiber' });
      } else if (reg === 'amberfall') {
        if (r < 0.1) addProp({ kind: 'tree_apple', x, y, region: reg, variant: Math.floor(r * 100) % 2, harvestableItemId: 'forage_apple' });
        else if (r < 0.15) addProp({ kind: 'tree_autumn', x, y, region: reg, variant: Math.floor(r * 100) % 2, harvestableItemId: 'mat_wood' });
        else if (r < 0.18) addProp({ kind: 'acorn', x, y, region: reg, variant: 0, harvestableItemId: 'forage_acorn' });
        else if (r < 0.195) addProp({ kind: 'wildflower', x, y, region: reg, variant: 2, harvestableItemId: 'col_amber_leaf' });
      }
    }
  }

  // Lily pads on Moonmilk Lake
  const lilyCoords: [number, number][] = [
    [13, 69],
    [15, 75],
    [22, 68],
    [24, 75],
    [12, 73],
  ];
  for (const [lx, ly] of lilyCoords) {
    addProp({ kind: 'lily_pad', x: lx, y: ly, region: 'moonmilk', variant: lx % 2 });
  }

  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    tiles,
    props,
    cottageDoorWorld: { x: 22, y: 20 },
    cottageSpawnInside: { x: 8, y: 11 },
    cottageExitInside: { x: 8, y: COTTAGE_HEIGHT - 2 },
    cottageSpawnOutside: { x: 22, y: 21 },
    buildings,
  };
}

export function isWalkableWorldTile(
  map: WorldMapData,
  tileOverrides: Record<string, TerrainTileType>,
  tx: number,
  ty: number
): boolean {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
  const key = `${tx},${ty}`;
  const tile = tileOverrides[key] ?? map.tiles[ty][tx];
  if (isSolidTile(tile)) return false;

  for (const b of map.buildings) {
    if (tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) {
      return false;
    }
  }
  return true;
}

export function isWalkableCottageTile(tx: number, ty: number): boolean {
  if (tx <= 0 || ty <= 1 || tx >= COTTAGE_WIDTH - 1 || ty >= COTTAGE_HEIGHT - 1) {
    // Allow exit mat at bottom center
    if ((tx === 7 || tx === 8) && ty === COTTAGE_HEIGHT - 1) return true;
    return false;
  }
  return true;
}

export function getRegionBounds(region: RegionId) {
  return REGION_INFO[region].bounds;
}
