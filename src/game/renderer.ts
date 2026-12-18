import {
  COTTAGE_HEIGHT,
  COTTAGE_WIDTH,
  CROPS,
  FURNITURE,
  SPECIES,
  TILE_SIZE,
} from './data';
import {
  Direction,
  GameSaveData,
  NPCDef,
  NPCState,
  PlacedFurniture,
  PlantedCrop,
  PlayerAction,
  PlayerAppearance,
  Season,
  TerrainTileType,
  WildlifeEntity,
  WorldProp,
} from './types';
import { WorldMapData } from './worldGen';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'leaf' | 'rain' | 'snow' | 'firefly' | 'sparkle' | 'water' | 'heart' | 'ripple' | 'dust';
}

export const PARTICLE_POOL_SIZE = 220;

export function createParticlePool(): Particle[] {
  return Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 1,
    size: 3,
    color: '#ffffff',
    kind: 'sparkle',
  }));
}

export function spawnParticle(
  pool: Particle[],
  cursorRef: { index: number },
  p: Omit<Particle, 'active'>
) {
  const slot = pool[cursorRef.index];
  slot.active = true;
  slot.x = p.x;
  slot.y = p.y;
  slot.vx = p.vx;
  slot.vy = p.vy;
  slot.life = p.life;
  slot.maxLife = p.maxLife;
  slot.size = p.size;
  slot.color = p.color;
  slot.kind = p.kind;
  cursorRef.index = (cursorRef.index + 1) % pool.length;
}

export interface RenderContextState {
  save: GameSaveData;
  map: WorldMapData;
  npcDefs: NPCDef[];
  wildlife: WildlifeEntity[];
  particles: Particle[];
  cameraX: number;
  cameraY: number;
  zoom: number;
  timeSec: number;
  playerAction: PlayerAction;
  playerAnimDist: number;
  playerSquash: { x: number; y: number };
  hoverTile: { x: number; y: number } | null;
  placementPreview: {
    furnitureId: string;
    x: number;
    y: number;
    rotation: 0 | 1 | 2 | 3;
    valid: boolean;
  } | null;
  tileEditPreview: {
    tileType: TerrainTileType;
    x: number;
    y: number;
  } | null;
  speechBubbles: { x: number; y: number; text: string; ttl: number }[];
  cameraViewfinderActive: boolean;
}

function getSeasonPalette(season: Season) {
  if (season === 'Spring') {
    return {
      grassMain: '#6f9f63',
      grassTuft: '#5d8b53',
      grassLight: '#85b572',
      meadowMain: '#7cae69',
      forestMain: '#5b8a57',
      autumnMain: '#8da35d',
      highlandMain: '#6d986c',
      foliageDark: '#3f6c47',
      foliageMain: '#639b5d',
      foliageLight: '#8cc479',
    };
  }
  if (season === 'Summer') {
    return {
      grassMain: '#679958',
      grassTuft: '#548248',
      grassLight: '#7eb168',
      meadowMain: '#78ab5d',
      forestMain: '#4f7f4c',
      autumnMain: '#7ea252',
      highlandMain: '#618f62',
      foliageDark: '#35613a',
      foliageMain: '#54934f',
      foliageLight: '#7dbb69',
    };
  }
  if (season === 'Autumn') {
    return {
      grassMain: '#979d58',
      grassTuft: '#7f8748',
      grassLight: '#b3b267',
      meadowMain: '#a8a556',
      forestMain: '#73824b',
      autumnMain: '#be8444',
      highlandMain: '#868d60',
      foliageDark: '#874423',
      foliageMain: '#cf7c3b',
      foliageLight: '#ebb054',
    };
  }
  return {
    grassMain: '#a8c2b4',
    grassTuft: '#8ea89b',
    grassLight: '#c4dad0',
    meadowMain: '#b8cec2',
    forestMain: '#7d9b90',
    autumnMain: '#a8b5ab',
    highlandMain: '#ccded9',
    foliageDark: '#4f6e6b',
    foliageMain: '#7fa19a',
    foliageLight: '#dceceb',
  };
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: TerrainTileType,
  tx: number,
  ty: number,
  px: number,
  py: number,
  s: number,
  season: Season,
  timeSec: number
) {
  const pal = getSeasonPalette(season);
  const h = (((tx * 73856093) ^ (ty * 19349663)) >>> 0) % 100;

  if (tile === 'water' || tile === 'shallow_water') {
    ctx.fillStyle = tile === 'water' ? '#447f96' : '#5fa3b5';
    ctx.fillRect(px, py, s + 0.5, s + 0.5);
    const wave = Math.sin(timeSec * 2.0 + tx * 0.7 + ty * 0.5);
    if (wave > 0.35) {
      ctx.fillStyle = 'rgba(226, 250, 255, 0.38)';
      ctx.fillRect(px + s * 0.18, py + s * 0.38, s * 0.42, 2);
    }
    if (season === 'Winter' && tile === 'shallow_water') {
      ctx.fillStyle = 'rgba(228, 246, 252, 0.42)';
      ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
    }
    return;
  }

  // Seamless natural turf without artificial checkerboard seams
  let base = pal.grassMain;
  if (tile === 'meadow_grass') base = pal.meadowMain;
  else if (tile === 'forest_moss') base = pal.forestMain;
  else if (tile === 'autumn_grass') base = pal.autumnMain;
  else if (tile === 'highland_grass') base = pal.highlandMain;
  else if (tile === 'sand') base = '#dfd0a8';
  else if (tile === 'snow_patch') base = '#e6f0ef';
  else if (tile === 'soil') base = '#7a593f';
  else if (tile === 'tilled_soil') base = '#5f3f2a';
  else if (tile === 'stone_path') base = pal.grassMain; // Grass base with organic stepping stones!
  else if (tile === 'cobble_plaza') base = '#b8aa93';
  else if (tile === 'wood_bridge') base = '#966943';
  else if (tile === 'cliff_wall') base = '#7d7569';

  ctx.fillStyle = base;
  ctx.fillRect(px, py, s + 0.5, s + 0.5);

  if (tile === 'stone_path') {
    // Organic rounded cobblestone stepping stones matching reference image 1
    ctx.fillStyle = '#8b7f6e';
    ctx.fillRect(px + s * 0.16, py + s * 0.22, s * 0.56, s * 0.44);
    ctx.fillStyle = '#b4a794';
    ctx.fillRect(px + s * 0.18, py + s * 0.2, s * 0.52, s * 0.36);
    if (h > 45) {
      ctx.fillStyle = '#8b7f6e';
      ctx.fillRect(px + s * 0.58, py + s * 0.6, s * 0.32, s * 0.26);
      ctx.fillStyle = '#a89b88';
      ctx.fillRect(px + s * 0.6, py + s * 0.58, s * 0.28, s * 0.2);
    }
  } else if (tile === 'cobble_plaza') {
    ctx.fillStyle = '#998c77';
    ctx.fillRect(px + 2, py + 2, s * 0.42, s * 0.4);
    ctx.fillRect(px + s * 0.52, py + s * 0.48, s * 0.4, s * 0.42);
    ctx.fillStyle = '#cbbda7';
    ctx.fillRect(px + 3, py + 3, s * 0.36, s * 0.32);
    ctx.fillRect(px + s * 0.54, py + s * 0.5, s * 0.34, s * 0.34);
  } else if (tile === 'wood_bridge') {
    ctx.fillStyle = '#634125';
    ctx.fillRect(px, py, s, 2);
    ctx.fillRect(px, py + s - 2, s, 2);
    ctx.fillRect(px + s * 0.48, py, 2, s);
    ctx.fillStyle = '#ab7b52';
    ctx.fillRect(px + 2, py + 4, s * 0.4, s - 8);
    ctx.fillRect(px + s * 0.54, py + 4, s * 0.4, s - 8);
  } else if (tile === 'tilled_soil') {
    ctx.fillStyle = '#442b1a';
    for (let r = 0; r < 3; r++) {
      ctx.fillRect(px + s * 0.12, py + s * (0.2 + r * 0.26), s * 0.76, 2);
    }
  } else if (tile === 'cliff_wall') {
    // Handcrafted mossy stone retaining wall (like reference image 1!)
    ctx.fillStyle = '#665e53';
    ctx.fillRect(px, py + s * 0.25, s + 0.5, s * 0.75);
    ctx.fillStyle = '#918778';
    ctx.fillRect(px + 2, py + s * 0.32, s * 0.44, s * 0.28);
    ctx.fillRect(px + s * 0.52, py + s * 0.52, s * 0.42, s * 0.28);
    ctx.fillStyle = pal.grassLight;
    ctx.fillRect(px, py, s + 0.5, s * 0.28);
  } else if (tile === 'meadow_grass') {
    if (h < 35) {
      ctx.fillStyle = '#f5d25d';
      ctx.fillRect(px + s * 0.28, py + s * 0.35, 3, 3);
      ctx.fillStyle = '#faf4e1';
      ctx.fillRect(px + s * 0.65, py + s * 0.62, 3, 3);
    } else if (h < 55) {
      ctx.fillStyle = '#e893b0';
      ctx.fillRect(px + s * 0.48, py + s * 0.44, 3, 3);
    }
  } else {
    // Subtle organic grass tufts & clover dots
    if (h < 20) {
      ctx.fillStyle = pal.grassTuft;
      ctx.fillRect(px + s * 0.25, py + s * 0.45, 2, 4);
      ctx.fillRect(px + s * 0.38, py + s * 0.48, 2, 3);
    } else if (h > 86) {
      ctx.fillStyle = pal.grassLight;
      ctx.fillRect(px + s * 0.62, py + s * 0.3, 3, 2);
      ctx.fillRect(px + s * 0.66, py + s * 0.36, 2, 3);
    }
  }
}

function drawBuilding(
  ctx: CanvasRenderingContext2D,
  b: WorldMapData['buildings'][0],
  px: number,
  py: number,
  s: number,
  isNight: boolean,
  timeSec: number
) {
  const w = b.w * s;
  const h = b.h * s;

  // Ground shadow
  ctx.fillStyle = 'rgba(22, 34, 24, 0.26)';
  ctx.fillRect(px + 2, py + h - 3, w - 4, 8);

  if (b.style === 'player_cottage') {
    // Cozy mossy hillside cottage matching reference image 1!
    // Grassy hill dome behind the curved timber gable
    ctx.fillStyle = '#4e7d4a';
    ctx.beginPath();
    ctx.ellipse(px + w * 0.5, py + h * 0.28, w * 0.56, h * 0.44, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#6da462';
    ctx.beginPath();
    ctx.ellipse(px + w * 0.5, py + h * 0.26, w * 0.5, h * 0.38, 0, Math.PI, 0);
    ctx.fill();

    // Yellow wildflowers nestled on the mossy roof hill
    ctx.fillStyle = '#f5d25d';
    [
      [0.2, 0.05],
      [0.34, -0.05],
      [0.5, -0.09],
      [0.68, -0.03],
      [0.8, 0.08],
    ].forEach(([fx, fy]) => {
      ctx.fillRect(px + w * fx, py + h * fy, 3, 3);
    });

    // Cream plaster facade with timber frame
    ctx.fillStyle = '#eadec4';
    ctx.fillRect(px + w * 0.14, py + h * 0.34, w * 0.72, h * 0.64);
    ctx.fillStyle = '#63412d';
    ctx.fillRect(px + w * 0.14, py + h * 0.34, 4, h * 0.64);
    ctx.fillRect(px + w * 0.86 - 4, py + h * 0.34, 4, h * 0.64);
    ctx.fillRect(px + w * 0.14, py + h * 0.34, w * 0.72, 4);

    // Arched teal roof eaves
    ctx.strokeStyle = '#335257';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(px + w * 0.5, py + h * 0.48, w * 0.42, Math.PI * 1.04, -Math.PI * 0.04);
    ctx.stroke();

    // Stained-glass warm amber window on left
    ctx.fillStyle = isNight ? '#ffd266' : '#d69742';
    ctx.fillRect(px + w * 0.21, py + h * 0.5, w * 0.14, h * 0.28);
    ctx.fillStyle = '#a8533e';
    ctx.fillRect(px + w * 0.23, py + h * 0.54, w * 0.04, h * 0.12);
    ctx.strokeStyle = '#573a28';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + w * 0.21, py + h * 0.5, w * 0.14, h * 0.28);

    // Arched teal wooden front door with leaf garland
    ctx.fillStyle = '#3c6870';
    ctx.fillRect(px + w * 0.41, py + h * 0.5, w * 0.18, h * 0.48);
    ctx.fillStyle = '#4e7d4a';
    ctx.fillRect(px + w * 0.39, py + h * 0.46, w * 0.22, 5);
    ctx.fillStyle = '#f28da0';
    ctx.fillRect(px + w * 0.44, py + h * 0.47, 2, 2);
    ctx.fillRect(px + w * 0.54, py + h * 0.47, 2, 2);
    ctx.fillStyle = '#e5be67';
    ctx.fillRect(px + w * 0.54, py + h * 0.74, 2.5, 2.5);

    // Window flower box on right
    ctx.fillStyle = '#5c412f';
    ctx.fillRect(px + w * 0.63, py + h * 0.74, w * 0.19, h * 0.14);
    ctx.fillStyle = '#4f854b';
    ctx.fillRect(px + w * 0.64, py + h * 0.66, w * 0.17, h * 0.1);
    ctx.fillStyle = '#f5d25d';
    ctx.fillRect(px + w * 0.66, py + h * 0.68, 3, 3);
    ctx.fillRect(px + w * 0.74, py + h * 0.67, 3, 3);

    // Circular attic gable window
    ctx.fillStyle = isNight ? '#ffd875' : '#857768';
    ctx.beginPath();
    ctx.arc(px + w * 0.5, py + h * 0.22, w * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5c3d2e';
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }

  // Village / Valley Buildings
  const wallColor =
    b.style === 'bakery' ? '#efe2cc' : b.style === 'windmill' ? '#e8dfd1' : '#dfd2bc';
  const roofColor =
    b.style === 'bakery' ? '#b85b4c' : b.style === 'workshop' ? '#4d6f82' : '#85583c';

  ctx.fillStyle = wallColor;
  ctx.fillRect(px + 4, py + h * 0.4, w - 8, h * 0.58);
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(px - 2, py + h * 0.45);
  ctx.lineTo(px + w * 0.5, py + 2);
  ctx.lineTo(px + w + 2, py + h * 0.45);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#63422c';
  ctx.fillRect(px + w * 0.42, py + h * 0.62, w * 0.16, h * 0.36);
  ctx.fillStyle = isNight ? '#ffda78' : '#8bb3c4';
  ctx.fillRect(px + w * 0.18, py + h * 0.58, w * 0.14, h * 0.18);
  ctx.fillRect(px + w * 0.68, py + h * 0.58, w * 0.14, h * 0.18);

  if (b.style === 'windmill') {
    ctx.save();
    ctx.translate(px + w * 0.5, py + h * 0.34);
    ctx.rotate(timeSec * 0.55);
    ctx.fillStyle = '#d9c6a3';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(-2, 0, 4, w * 0.42);
    }
    ctx.restore();
  }
}

function drawWorldProp(
  ctx: CanvasRenderingContext2D,
  prop: WorldProp,
  px: number,
  py: number,
  s: number,
  season: Season,
  timeSec: number,
  isNight: boolean,
  onCooldown: boolean
) {
  const pal = getSeasonPalette(season);
  const sway = Math.sin(timeSec * 1.7 + prop.x * 0.7 + prop.y * 0.4) * 1.5;

  if (prop.kind.startsWith('tree_')) {
    // Grounded soft shadow
    ctx.fillStyle = 'rgba(20, 32, 22, 0.24)';
    ctx.beginPath();
    ctx.ellipse(px + s * 0.5, py + s * 0.78, s * 0.72, s * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Textured bark trunk with roots
    ctx.fillStyle = '#63412b';
    ctx.fillRect(px + s * 0.36, py + s * 0.15, s * 0.28, s * 0.65);
    ctx.fillRect(px + s * 0.26, py + s * 0.68, s * 0.48, s * 0.12);
    ctx.fillStyle = '#7d5539';
    ctx.fillRect(px + s * 0.4, py + s * 0.2, s * 0.1, s * 0.5);

    let mainC = pal.foliageMain;
    let lightC = pal.foliageLight;
    let darkC = pal.foliageDark;
    if (prop.kind === 'tree_autumn') {
      mainC = '#cf7838';
      lightC = '#eba650';
      darkC = '#8c4423';
    } else if (prop.kind === 'tree_blossom') {
      mainC = season === 'Winter' ? '#b3c9c9' : '#e89bb0';
      lightC = season === 'Winter' ? '#e3f0f0' : '#f7c8d6';
      darkC = season === 'Winter' ? '#7b9999' : '#b86c82';
    } else if (prop.kind === 'tree_pine') {
      mainC = season === 'Winter' ? '#638c84' : '#3d6e4c';
      lightC = season === 'Winter' ? '#cde3df' : '#588c65';
      darkC = '#284a33';
    }

    if (prop.kind === 'tree_pine') {
      for (let tier = 0; tier < 3; tier++) {
        ctx.fillStyle = tier === 0 ? darkC : tier === 1 ? mainC : lightC;
        const w = s * (1.25 - tier * 0.22);
        const topY = py - s * (0.85 - tier * 0.28);
        ctx.beginPath();
        ctx.moveTo(px + s * 0.5 + sway * 0.4, topY);
        ctx.lineTo(px + s * 0.5 - w * 0.5, topY + s * 0.55);
        ctx.lineTo(px + s * 0.5 + w * 0.5, topY + s * 0.55);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Multi-cluster leafy pixel canopy
      ctx.fillStyle = darkC;
      ctx.fillRect(px - s * 0.1 + sway * 0.4, py - s * 0.55, s * 1.2, s * 0.85);
      ctx.fillStyle = mainC;
      ctx.fillRect(px - s * 0.04 + sway * 0.5, py - s * 0.72, s * 1.08, s * 0.82);
      ctx.fillRect(px - s * 0.16 + sway * 0.5, py - s * 0.45, s * 1.32, s * 0.52);
      ctx.fillStyle = lightC;
      ctx.fillRect(px + s * 0.12 + sway * 0.6, py - s * 0.66, s * 0.55, s * 0.34);
      ctx.fillRect(px + s * 0.55 + sway * 0.6, py - s * 0.48, s * 0.32, s * 0.26);

      if (prop.kind === 'tree_apple' && !onCooldown) {
        ctx.fillStyle = '#e04848';
        ctx.fillRect(px + s * 0.22 + sway * 0.5, py - s * 0.22, 4, 4);
        ctx.fillRect(px + s * 0.68 + sway * 0.5, py - s * 0.34, 4, 4);
        ctx.fillRect(px + s * 0.46 + sway * 0.5, py - s * 0.06, 4, 4);
      }
    }
    return;
  }

  if (prop.kind === 'wildflower') {
    const colors = ['#f5d25d', '#e68aa8', '#a389e0', '#faf5e6'];
    const c = colors[prop.variant % colors.length];
    ctx.fillStyle = '#4e8547';
    ctx.fillRect(px + s * 0.46, py + s * 0.45, 2, s * 0.28);
    ctx.fillStyle = c;
    ctx.fillRect(px + s * 0.4 + sway * 0.3, py + s * 0.38, 5, 5);
    return;
  }

  if (prop.kind === 'glow_mushroom') {
    if (isNight) {
      ctx.fillStyle = 'rgba(110, 235, 200, 0.22)';
      ctx.beginPath();
      ctx.arc(px + s * 0.5, py + s * 0.5, s * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!onCooldown) {
      ctx.fillStyle = '#eae2cf';
      ctx.fillRect(px + s * 0.42, py + s * 0.52, s * 0.16, s * 0.24);
      ctx.fillStyle = '#6ecfb5';
      ctx.beginPath();
      ctx.arc(px + s * 0.5, py + s * 0.5, s * 0.22, Math.PI, 0);
      ctx.fill();
    }
    return;
  }

  if (prop.kind === 'berry_bush') {
    ctx.fillStyle = '#3f6e42';
    ctx.fillRect(px + s * 0.18, py + s * 0.3, s * 0.64, s * 0.48);
    ctx.fillStyle = '#568d57';
    ctx.fillRect(px + s * 0.24, py + s * 0.24, s * 0.52, s * 0.34);
    if (!onCooldown) {
      ctx.fillStyle = prop.variant === 2 ? '#f2a452' : prop.variant === 1 ? '#e04f5f' : '#5273c4';
      ctx.fillRect(px + s * 0.34, py + s * 0.42, 3, 3);
      ctx.fillRect(px + s * 0.58, py + s * 0.48, 3, 3);
      ctx.fillRect(px + s * 0.45, py + s * 0.6, 3, 3);
    }
    return;
  }

  if (prop.kind === 'lantern_post') {
    ctx.fillStyle = '#4f3b2d';
    ctx.fillRect(px + s * 0.45, py + s * 0.2, 4, s * 0.65);
    ctx.fillStyle = isNight ? '#ffdf78' : '#e0c482';
    ctx.fillRect(px + s * 0.36, py + s * 0.12, 8, 9);
    return;
  }

  if (prop.kind === 'lily_pad') {
    ctx.fillStyle = '#4b8f54';
    ctx.beginPath();
    ctx.arc(px + s * 0.5, py + s * 0.5, s * 0.28, 0.2, Math.PI * 2 - 0.2);
    ctx.lineTo(px + s * 0.5, py + s * 0.5);
    ctx.fill();
    if (prop.variant === 1) {
      ctx.fillStyle = '#f5c6d6';
      ctx.fillRect(px + s * 0.46, py + s * 0.42, 4, 4);
    }
    return;
  }

  if (prop.kind === 'workbench' || prop.kind === 'easel' || prop.kind === 'bench') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(px + 4, py + s * 0.72, s - 8, 4);
    ctx.fillStyle = '#8c5e3c';
    ctx.fillRect(px + 5, py + s * 0.36, s - 10, s * 0.38);
    ctx.fillStyle = prop.kind === 'easel' ? '#f5eedc' : '#b88b5e';
    ctx.fillRect(px + 8, py + s * 0.24, s - 16, s * 0.26);
  } else if (prop.kind === 'bell') {
    ctx.fillStyle = '#6e4d37';
    ctx.fillRect(px + s * 0.44, py + s * 0.2, 4, s * 0.6);
    ctx.fillStyle = '#e8c252';
    ctx.fillRect(px + s * 0.36, py + s * 0.22, 8, 7);
  } else if (prop.kind === 'signpost') {
    ctx.fillStyle = '#6e4d37';
    ctx.fillRect(px + s * 0.46, py + s * 0.4, 4, s * 0.45);
    ctx.fillStyle = '#b58456';
    ctx.fillRect(px + s * 0.18, py + s * 0.24, s * 0.64, s * 0.24);
  } else if (prop.kind === 'ruin_pillar') {
    ctx.fillStyle = '#89918b';
    ctx.fillRect(px + s * 0.28, py + s * 0.05, s * 0.44, s * 0.8);
    ctx.fillStyle = '#5f9462';
    ctx.fillRect(px + s * 0.28, py + s * 0.05, s * 0.44, s * 0.16);
  } else if (prop.kind === 'well') {
    ctx.fillStyle = '#8a857c';
    ctx.fillRect(px + s * 0.18, py + s * 0.3, s * 0.64, s * 0.52);
    ctx.fillStyle = '#4c8ca3';
    ctx.fillRect(px + s * 0.28, py + s * 0.38, s * 0.44, s * 0.26);
  } else if (prop.kind === 'picnic_blanket') {
    ctx.fillStyle = '#d96b59';
    ctx.fillRect(px - s * 0.2, py + s * 0.1, s * 1.4, s * 0.9);
    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(px, py + s * 0.25, s * 0.45, s * 0.28);
    ctx.fillRect(px + s * 0.55, py + s * 0.58, s * 0.45, s * 0.28);
  } else if (prop.kind === 'stepping_stone') {
    ctx.fillStyle = '#999488';
    ctx.fillRect(px + s * 0.22, py + s * 0.38, s * 0.56, s * 0.34);
  } else if (prop.kind === 'message_bottle') {
    ctx.fillStyle = '#73bfa8';
    ctx.fillRect(px + s * 0.4, py + s * 0.45, 7, 10);
    ctx.fillStyle = '#f0dec0';
    ctx.fillRect(px + s * 0.43, py + s * 0.5, 3, 5);
  } else if (!onCooldown) {
    const colorMap: Record<string, string> = {
      shell: '#f2ded8',
      feather: '#7bc1de',
      fossil: '#9c9282',
      rock: '#858580',
      acorn: '#945d36',
    };
    ctx.fillStyle = colorMap[prop.kind] ?? '#b5a898';
    ctx.fillRect(px + s * 0.36, py + s * 0.42, 7, 7);
  }
}

function drawCrop(
  ctx: CanvasRenderingContext2D,
  crop: PlantedCrop,
  px: number,
  py: number,
  s: number,
  timeSec: number,
  isNight: boolean
) {
  const def = CROPS[crop.cropId];
  if (!def) return;
  const sway = Math.sin(timeSec * 2.4 + crop.x) * 1.2;

  if (crop.watered) {
    ctx.fillStyle = 'rgba(42, 26, 16, 0.38)';
    ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
  }

  if (crop.stage === 0) {
    ctx.fillStyle = '#8cc270';
    ctx.fillRect(px + s * 0.42, py + s * 0.52, 3, 5);
    ctx.fillRect(px + s * 0.54, py + s * 0.48, 3, 5);
  } else if (crop.stage === 1) {
    ctx.fillStyle = def.color;
    ctx.fillRect(px + s * 0.36, py + s * 0.42, s * 0.28, s * 0.28);
  } else if (crop.stage === 2 || crop.stage === 3) {
    ctx.fillStyle = def.color;
    ctx.fillRect(px + s * 0.28 + sway * 0.4, py + s * 0.32, s * 0.44, s * 0.4);
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(px + s * 0.44 + sway * 0.6, py + s * 0.34, 4, 4);
  } else {
    if (def.glowsAtNight && isNight) {
      ctx.fillStyle = 'rgba(130, 230, 235, 0.25)';
      ctx.beginPath();
      ctx.arc(px + s * 0.5, py + s * 0.45, s * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = def.color;
    ctx.fillRect(px + s * 0.22 + sway * 0.5, py + s * 0.28, s * 0.56, s * 0.5);
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(px + s * 0.3 + sway * 0.6, py + s * 0.3, 5, 5);
    ctx.fillRect(px + s * 0.56 + sway * 0.6, py + s * 0.42, 5, 5);

    const bob = Math.sin(timeSec * 4 + crop.x) * 1.5;
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(px + s * 0.47, py + s * 0.08 + bob, 3, 3);
  }
}

function drawFurnitureItem(
  ctx: CanvasRenderingContext2D,
  item: PlacedFurniture,
  px: number,
  py: number,
  s: number,
  isNight: boolean,
  alpha = 1
) {
  const def = FURNITURE[item.furnitureId];
  if (!def) return;
  const wTiles = item.rotation % 2 === 1 && def.rotatable ? def.height : def.width;
  const hTiles = item.rotation % 2 === 1 && def.rotatable ? def.width : def.height;
  const w = wTiles * s;
  const h = hTiles * s;

  ctx.save();
  ctx.globalAlpha = alpha;

  if (def.lightRadius && (isNight || item.scene === 'cottage')) {
    ctx.fillStyle = 'rgba(255, 224, 130, 0.18)';
    ctx.beginPath();
    ctx.arc(px + w * 0.5, py + h * 0.5, def.lightRadius * s * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  if (def.id === 'leaf_rug') {
    ctx.fillStyle = def.primaryColor;
    ctx.fillRect(px + 2, py + 2, w - 4, h - 4);
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 6, py + 6, w - 12, h - 12);
    ctx.restore();
    return;
  }

  if (def.solid) {
    ctx.fillStyle = 'rgba(20, 16, 12, 0.22)';
    ctx.fillRect(px + 2, py + h - 4, w - 4, 5);
  }

  ctx.fillStyle = def.primaryColor;
  ctx.fillRect(px + 2, py + 2, w - 4, h - 4);
  ctx.fillStyle = def.accentColor;
  ctx.fillRect(px + 5, py + 5, w - 10, Math.max(5, h * 0.34));

  if (def.id === 'bed') {
    ctx.fillStyle = '#f5eedc';
    ctx.fillRect(px + 5, py + 6, w * 0.36, 9);
    ctx.fillRect(px + w * 0.52, py + 6, w * 0.36, 9);
    ctx.fillStyle = '#4e7c64';
    ctx.fillRect(px + 4, py + h * 0.48, w - 8, h * 0.42);
  } else if (def.id === 'stove') {
    ctx.fillStyle = '#e06b82';
    ctx.fillRect(px + w * 0.2, py + h * 0.3, 8, 8);
    ctx.fillStyle = '#f5a94c';
    ctx.fillRect(px + w * 0.62, py + h * 0.45, 8, 5);
  } else if (def.id === 'dining_table') {
    ctx.fillStyle = '#a36e42';
    ctx.fillRect(px + w * 0.35, py + h * 0.3, w * 0.3, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + w * 0.52, py + h * 0.58, 6, 6);
  } else if (def.id === 'bookshelf') {
    const spines = ['#d95f52', '#5ea373', '#e0b34c', '#638bc4'];
    spines.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.fillRect(px + 4 + idx * 4, py + 6, 3, 8);
    });
  }

  ctx.restore();
}

function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  appearance: PlayerAppearance,
  facing: Direction,
  action: PlayerAction,
  animDist: number,
  squash: { x: number; y: number },
  timeSec: number
) {
  const breath = action === 'idle' ? Math.sin(timeSec * 3.2) * 1.0 : 0;
  const walkBob = action === 'walk' || action === 'run' ? Math.abs(Math.sin(animDist * 3.5)) * 2.5 : 0;
  const legSwing = action === 'walk' || action === 'run' ? Math.sin(animDist * 3.5) * 2.5 : 0;

  ctx.fillStyle = 'rgba(20, 28, 22, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.34, s * 0.28, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy - walkBob + breath);
  ctx.scale(squash.x, squash.y);

  if (appearance.backpack !== 'none') {
    ctx.fillStyle = appearance.backpack === 'wicker' ? '#b5844c' : '#58825b';
    ctx.fillRect(-s * 0.24, -s * 0.12, s * 0.48, s * 0.34);
  }

  ctx.fillStyle = appearance.shoes === 'slippers' ? '#d98a7c' : '#4a3228';
  ctx.fillRect(-s * 0.16, s * 0.18 + legSwing * 0.5, s * 0.12, s * 0.14);
  ctx.fillRect(s * 0.04, s * 0.18 - legSwing * 0.5, s * 0.12, s * 0.14);

  ctx.fillStyle = appearance.outfitColor;
  ctx.fillRect(-s * 0.2, -s * 0.12, s * 0.4, s * 0.34);
  if (appearance.accessory === 'scarf') {
    ctx.fillStyle = '#e06c53';
    ctx.fillRect(-s * 0.18, -s * 0.14, s * 0.36, s * 0.09);
  }

  ctx.fillStyle = appearance.skinTone;
  ctx.beginPath();
  ctx.arc(0, -s * 0.28, s * 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = appearance.hairColor;
  ctx.beginPath();
  ctx.arc(0, -s * 0.32, s * 0.23, Math.PI * 0.85, Math.PI * 2.15);
  ctx.fill();
  if (appearance.hairStyle === 'long' || appearance.hairStyle === 'braids') {
    ctx.fillRect(-s * 0.23, -s * 0.28, s * 0.1, s * 0.24);
    ctx.fillRect(s * 0.13, -s * 0.28, s * 0.1, s * 0.24);
  } else if (appearance.hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.52, s * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }

  if (facing !== 'up') {
    const eyeOffX = facing === 'left' ? -2 : facing === 'right' ? 2 : 0;
    ctx.fillStyle = '#2c201b';
    ctx.fillRect(-s * 0.1 + eyeOffX, -s * 0.28, 2, 2.5);
    ctx.fillRect(s * 0.05 + eyeOffX, -s * 0.28, 2, 2.5);
  }

  if (appearance.hat === 'witch_moss') {
    ctx.fillStyle = '#2e453b';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.42, s * 0.36, s * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, -s * 0.43);
    ctx.lineTo(0, -s * 0.72);
    ctx.lineTo(s * 0.18, -s * 0.43);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c49d56';
    ctx.fillRect(-s * 0.14, -s * 0.46, s * 0.28, 2);
  } else if (appearance.hat === 'straw_sun') {
    ctx.fillStyle = '#e5c675';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.42, s * 0.34, s * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-s * 0.15, -s * 0.55, s * 0.3, s * 0.13);
  } else if (appearance.hat === 'mushroom_cap') {
    ctx.fillStyle = '#d95750';
    ctx.beginPath();
    ctx.arc(0, -s * 0.44, s * 0.28, Math.PI, 0);
    ctx.fill();
  }

  if (action === 'fish') {
    ctx.strokeStyle = '#8c623d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s * 0.16, 0);
    ctx.lineTo(s * 0.52, -s * 0.38);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWildlife(
  ctx: CanvasRenderingContext2D,
  w: WildlifeEntity,
  px: number,
  py: number,
  s: number,
  timeSec: number
) {
  const sp = SPECIES[w.speciesId];
  if (!sp) return;
  const hop =
    sp.behavior === 'hop' || sp.behavior === 'leap'
      ? Math.abs(Math.sin(w.animPhase * 4)) * 4
      : sp.behavior === 'flutter' || sp.behavior === 'drift'
      ? Math.sin(timeSec * 5 + w.animPhase) * 4 - 7
      : 0;

  if (sp.behavior === 'swim') {
    ctx.strokeStyle = 'rgba(225, 248, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(px, py + 3, s * 0.24, s * 0.1, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(20, 28, 22, 0.2)';
    ctx.beginPath();
    ctx.ellipse(px, py + 4, s * 0.18, s * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const drawY = py - hop;
  ctx.fillStyle = sp.primaryColor;

  if (sp.behavior === 'flutter') {
    const wing = Math.abs(Math.sin(timeSec * 14 + w.animPhase)) * 4 + 2;
    ctx.fillRect(px - wing - 1, drawY - 2, wing, 4);
    ctx.fillRect(px + 1, drawY - 2, wing, 4);
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(px - 1, drawY - 3, 2, 6);
  } else if (sp.id === 'moss_rabbit') {
    ctx.fillRect(px - 4, drawY - 4, 8, 7);
    ctx.fillRect(px - 3, drawY - 9, 2, 5);
    ctx.fillRect(px + 1, drawY - 9, 2, 5);
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(px - 2, drawY - 4, 4, 2);
  } else if (sp.id === 'sleepy_hedgehog') {
    ctx.fillRect(px - 5, drawY - 4, 10, 6);
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(px - 4, drawY, 8, 3);
    if (w.wearingLeafHat) {
      ctx.fillStyle = '#cf7f3e';
      ctx.fillRect(px - 3, drawY - 6, 6, 2);
    }
  } else if (sp.id === 'acorn_squirrel') {
    // Squirrel body + fluffy curved tail + cute ears!
    ctx.fillRect(px - 4, drawY - 3, 7, 6);
    ctx.fillRect(px - 6, drawY - 8, 4, 7); // Bushy tail
    ctx.fillRect(px + 1, drawY - 6, 2, 3); // Ear
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(px - 2, drawY - 1, 3, 3);
  } else if (sp.id === 'woodland_bird') {
    // Tiny songbird with wing & yellow beak
    ctx.fillRect(px - 4, drawY - 4, 7, 6);
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(px - 2, drawY - 2, 4, 3);
    ctx.fillStyle = '#f2c144';
    ctx.fillRect(px + 3, drawY - 3, 3, 2); // Beak
  } else if (sp.id === 'cloudtail_fox' || sp.id === 'moonlight_deer') {
    ctx.fillRect(px - 6, drawY - 4, 12, 7);
    ctx.fillRect(px + (w.facing === 'left' ? -7 : 4), drawY - 8, 5, 5);
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(px + (w.facing === 'left' ? 5 : -8), drawY - 4, 4, 4);
  } else {
    ctx.fillRect(px - 4, drawY - 4, 8, 6);
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(px + 1, drawY - 3, 3, 2);
  }
}

function drawNPC(
  ctx: CanvasRenderingContext2D,
  npcDef: NPCDef,
  npcState: NPCState,
  px: number,
  py: number,
  s: number,
  timeSec: number,
  hasQuestAvailable: boolean
) {
  const bob = Math.sin(timeSec * 2.5 + px * 0.05) * 1.0;
  ctx.fillStyle = 'rgba(20, 28, 22, 0.25)';
  ctx.beginPath();
  ctx.ellipse(px, py + s * 0.3, s * 0.24, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(px, py + bob);

  ctx.fillStyle = npcDef.accentColor;
  ctx.fillRect(-s * 0.18, -s * 0.1, s * 0.36, s * 0.32);

  ctx.fillStyle = npcDef.primaryColor;
  ctx.beginPath();
  ctx.arc(0, -s * 0.28, s * 0.2, 0, Math.PI * 2);
  ctx.fill();

  if (npcDef.id === 'mallow') {
    ctx.fillRect(-s * 0.12, -s * 0.62, s * 0.08, s * 0.22);
    ctx.fillRect(s * 0.04, -s * 0.62, s * 0.08, s * 0.22);
  } else if (npcDef.hatColor) {
    ctx.fillStyle = npcDef.hatColor;
    ctx.beginPath();
    ctx.arc(0, -s * 0.38, s * 0.2, Math.PI, 0);
    ctx.fill();
  }

  ctx.fillStyle = '#291d18';
  ctx.fillRect(-s * 0.08, -s * 0.28, 2, 2);
  ctx.fillRect(s * 0.04, -s * 0.28, 2, 2);

  if (hasQuestAvailable) {
    const qBob = Math.sin(timeSec * 4) * 1.5;
    ctx.fillStyle = '#f5d25d';
    ctx.fillRect(-5, -s * 0.8 + qBob, 10, 10);
    ctx.fillStyle = '#3b281c';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -s * 0.8 + 8 + qBob);
  }

  ctx.fillStyle = 'rgba(247, 241, 225, 0.88)';
  ctx.fillRect(-20, s * 0.36, 40, 11);
  ctx.fillStyle = '#3b2b22';
  ctx.font = '600 8px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(npcDef.name, 0, s * 0.36 + 8);

  ctx.restore();
}

export function renderMossboundFrame(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  rc: RenderContextState
) {
  const { save, map, npcDefs, wildlife, particles, cameraX, cameraY, zoom, timeSec } = rc;
  const s = TILE_SIZE * zoom;
  const isNight = save.minuteOfDay >= 1140 || save.minuteOfDay < 340;
  const isEvening = save.minuteOfDay >= 1020 && save.minuteOfDay < 1140;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  if (save.playerPos.scene === 'cottage') {
    ctx.fillStyle = '#241a15';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    const originX = Math.round(canvasWidth * 0.5 - cameraX * s);
    const originY = Math.round(canvasHeight * 0.5 - cameraY * s);

    ctx.fillStyle = '#4e3529';
    ctx.fillRect(originX - 8, originY - 8, COTTAGE_WIDTH * s + 16, COTTAGE_HEIGHT * s + 16);

    const floorColors: Record<string, [string, string]> = {
      oak_herringbone: ['#8c5f42', '#7d5339'],
      moss_stone: ['#6e856d', '#627861'],
      checker_cream: ['#e3d7bf', '#d1c2a5'],
      cedar_plank: ['#9c6b49', '#8c5e3f'],
    };
    const [fA, fB] = floorColors[save.houseStyle.floorTheme] ?? floorColors.oak_herringbone;
    for (let y = 2; y < COTTAGE_HEIGHT - 1; y++) {
      for (let x = 1; x < COTTAGE_WIDTH - 1; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? fA : fB;
        ctx.fillRect(originX + x * s, originY + y * s, s + 0.5, s + 0.5);
      }
    }

    const wallColors: Record<string, string> = {
      warm_plaster: '#f2ead9',
      sage_timber: '#dce6d5',
      autumn_brick: '#e6ccb8',
      sky_panel: '#e1ebf0',
    };
    ctx.fillStyle = wallColors[save.houseStyle.wallTheme] ?? '#f2ead9';
    ctx.fillRect(originX + s, originY + s * 0.4, (COTTAGE_WIDTH - 2) * s, s * 1.6);

    [4, 10].forEach((wx) => {
      ctx.fillStyle = isNight ? '#3a4a69' : '#c2e8f2';
      ctx.fillRect(originX + wx * s, originY + s * 0.65, s * 1.4, s * 1.0);
      ctx.fillStyle = '#e8b6b0';
      ctx.fillRect(originX + wx * s, originY + s * 0.65, s * 0.35, s * 1.0);
      ctx.fillRect(originX + (wx + 1.05) * s, originY + s * 0.65, s * 0.35, s * 1.0);
    });

    ctx.fillStyle = '#dfd2b8';
    ctx.fillRect(originX + 7 * s, originY + (COTTAGE_HEIGHT - 1.2) * s, s * 2, s * 0.8);

    const indoorItems = save.placedFurniture
      .filter((f) => f.scene === 'cottage')
      .sort((a, b) => a.y - b.y);
    for (const item of indoorItems) {
      drawFurnitureItem(ctx, item, originX + item.x * s, originY + item.y * s, s, isNight);
    }

    if (rc.placementPreview) {
      const p = rc.placementPreview;
      drawFurnitureItem(
        ctx,
        {
          uid: 'preview',
          furnitureId: p.furnitureId,
          scene: 'cottage',
          x: p.x,
          y: p.y,
          rotation: p.rotation,
        },
        originX + p.x * s,
        originY + p.y * s,
        s,
        isNight,
        0.55
      );
      ctx.strokeStyle = p.valid ? '#7fe089' : '#ef6c6c';
      ctx.lineWidth = 2;
      ctx.strokeRect(originX + p.x * s, originY + p.y * s, s, s);
    }

    drawCharacterSprite(
      ctx,
      originX + save.playerPos.x * s,
      originY + save.playerPos.y * s,
      s,
      save.appearance,
      save.playerPos.facing,
      rc.playerAction,
      rc.playerAnimDist,
      rc.playerSquash,
      timeSec
    );
  } else {
    const originX = Math.round(canvasWidth * 0.5 - cameraX * s);
    const originY = Math.round(canvasHeight * 0.5 - cameraY * s);

    const minTx = Math.max(0, Math.floor((cameraX * s - canvasWidth * 0.5) / s) - 2);
    const maxTx = Math.min(map.width - 1, Math.ceil((cameraX * s + canvasWidth * 0.5) / s) + 2);
    const minTy = Math.max(0, Math.floor((cameraY * s - canvasHeight * 0.5) / s) - 2);
    const maxTy = Math.min(map.height - 1, Math.ceil((cameraY * s + canvasHeight * 0.5) / s) + 2);

    ctx.fillStyle = '#2d4732';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const key = `${tx},${ty}`;
        const tile = save.tileOverrides[key] ?? map.tiles[ty][tx];
        drawTile(ctx, tile, tx, ty, originX + tx * s, originY + ty * s, s, save.season, timeSec);
      }
    }

    if (rc.hoverTile) {
      const hx = originX + rc.hoverTile.x * s;
      const hy = originY + rc.hoverTile.y * s;
      ctx.strokeStyle = rc.tileEditPreview ? '#f7d86b' : 'rgba(255, 248, 220, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hx + 1, hy + 1, s - 2, s - 2);
    }

    for (const crop of save.crops) {
      if (crop.x < minTx - 1 || crop.x > maxTx + 1 || crop.y < minTy - 1 || crop.y > maxTy + 1) continue;
      drawCrop(ctx, crop, originX + crop.x * s, originY + crop.y * s, s, timeSec, isNight);
    }

    const restCoords: { id: string; x: number; y: number }[] = [
      { id: 'rest_cottage_clearing', x: 24, y: 28 },
      { id: 'rest_sunpetal_garden', x: 63, y: 26 },
      { id: 'rest_pebble_fountain', x: 60, y: 66 },
      { id: 'rest_moonmilk_pier', x: 20, y: 72 },
      { id: 'rest_cloudberry_overlook', x: 102, y: 24 },
      { id: 'rest_amberfall_orchard', x: 101, y: 72 },
    ];
    for (const rs of restCoords) {
      if (rs.x < minTx - 3 || rs.x > maxTx + 3 || rs.y < minTy - 3 || rs.y > maxTy + 3) continue;
      const restored = !!save.restorations[rs.id];
      const rx = originX + rs.x * s;
      const ry = originY + rs.y * s;
      ctx.fillStyle = restored ? '#ebdcb7' : '#858279';
      ctx.beginPath();
      ctx.arc(rx + s * 0.5, ry + s * 0.5, s * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = restored ? '#70c48e' : '#5e5a52';
      ctx.beginPath();
      ctx.arc(rx + s * 0.5, ry + s * 0.42, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of map.buildings) {
      if (b.x + b.w < minTx || b.x > maxTx || b.y + b.h < minTy || b.y > maxTy) continue;
      drawBuilding(ctx, b, originX + b.x * s, originY + b.y * s, s, isNight, timeSec);
    }

    for (const prop of map.props) {
      if (prop.x < minTx - 2 || prop.x > maxTx + 2 || prop.y < minTy - 2 || prop.y > maxTy + 2) continue;
      const onCd = (save.propCooldowns[prop.uid] ?? 0) > 0;
      drawWorldProp(ctx, prop, originX + prop.x * s, originY + prop.y * s, s, save.season, timeSec, isNight, onCd);
    }

    for (const item of save.placedFurniture) {
      if (item.scene !== 'world') continue;
      drawFurnitureItem(ctx, item, originX + item.x * s, originY + item.y * s, s, isNight);
    }

    if (rc.placementPreview) {
      const p = rc.placementPreview;
      drawFurnitureItem(
        ctx,
        {
          uid: 'preview',
          furnitureId: p.furnitureId,
          scene: 'world',
          x: p.x,
          y: p.y,
          rotation: p.rotation,
        },
        originX + p.x * s,
        originY + p.y * s,
        s,
        isNight,
        0.55
      );
      ctx.strokeStyle = p.valid ? '#7fe089' : '#ef6c6c';
      ctx.lineWidth = 2;
      ctx.strokeRect(originX + p.x * s, originY + p.y * s, s, s);
    }

    for (const w of wildlife) {
      if (w.x < minTx - 2 || w.x > maxTx + 2 || w.y < minTy - 2 || w.y > maxTy + 2) continue;
      drawWildlife(ctx, w, originX + w.x * s, originY + w.y * s, s, timeSec);
    }

    for (const npcState of save.npcs) {
      if (npcState.x < minTx - 2 || npcState.x > maxTx + 2 || npcState.y < minTy - 2 || npcState.y > maxTy + 2) continue;
      const def = npcDefs.find((n) => n.id === npcState.id);
      if (!def) continue;
      const hasQuest = save.quests.some(
        (q) => q.status === 'available' && q.questId.includes(npcState.id)
      );
      drawNPC(ctx, def, npcState, originX + npcState.x * s, originY + npcState.y * s, s, timeSec, hasQuest);
    }

    drawCharacterSprite(
      ctx,
      originX + save.playerPos.x * s,
      originY + save.playerPos.y * s,
      s,
      save.appearance,
      save.playerPos.facing,
      rc.playerAction,
      rc.playerAnimDist,
      rc.playerSquash,
      timeSec
    );

    for (const pt of particles) {
      if (!pt.active) continue;
      const px = originX + pt.x * s;
      const py = originY + pt.y * s;
      const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.globalAlpha = alpha;
      if (pt.kind === 'rain') {
        ctx.strokeStyle = '#b8e0f5';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 2, py + 7);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.fillRect(px - pt.size * 0.5, py - pt.size * 0.5, pt.size, pt.size);
      }
    }
    ctx.globalAlpha = 1;

    for (const b of rc.speechBubbles) {
      const bx = originX + b.x * s;
      const by = originY + b.y * s - s * 0.9;
      ctx.fillStyle = 'rgba(248, 242, 226, 0.94)';
      const w = Math.min(180, b.text.length * 5.5 + 16);
      ctx.fillRect(bx - w * 0.5, by - 16, w, 16);
      ctx.fillStyle = '#38271e';
      ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.text, bx, by - 5);
    }

    if (isNight) {
      ctx.fillStyle = 'rgba(18, 26, 54, 0.48)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    } else if (isEvening) {
      ctx.fillStyle = 'rgba(218, 128, 72, 0.16)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    } else if (save.minuteOfDay >= 340 && save.minuteOfDay < 440) {
      ctx.fillStyle = 'rgba(255, 200, 135, 0.1)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }

    if (save.weather === 'Foggy') {
      ctx.fillStyle = 'rgba(220, 232, 230, 0.25)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    } else if (save.weather === 'Stormy') {
      ctx.fillStyle = 'rgba(24, 34, 52, 0.24)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }
  }

  // Subtle corner viewfinder brackets when Pocket Field Camera is active (never covering player)
  if (rc.cameraViewfinderActive) {
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.85)';
    ctx.lineWidth = 2;
    const pad = 28;
    const len = 18;
    // Top-left
    ctx.beginPath();
    ctx.moveTo(pad, pad + len);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + len, pad);
    // Top-right
    ctx.moveTo(canvasWidth - pad - len, pad);
    ctx.lineTo(canvasWidth - pad, pad);
    ctx.lineTo(canvasWidth - pad, pad + len);
    // Bottom-left
    ctx.moveTo(pad, canvasHeight - pad - len);
    ctx.lineTo(pad, canvasHeight - pad);
    ctx.lineTo(pad + len, canvasHeight - pad);
    // Bottom-right
    ctx.moveTo(canvasWidth - pad - len, canvasHeight - pad);
    ctx.lineTo(canvasWidth - pad, canvasHeight - pad);
    ctx.lineTo(canvasWidth - pad, canvasHeight - pad - len);
    ctx.stroke();
  }
}
