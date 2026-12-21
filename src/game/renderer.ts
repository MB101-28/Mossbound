import {
  COTTAGE_HEIGHT,
  COTTAGE_WIDTH,
  CROPS,
  ITEMS,
  SHIPPING_BIN_POS,
  SPECIES,
  TILE_SIZE,
} from './data';
import { getFestivalForDay } from './economy';
import {
  drawArtisanBubble,
  drawCottageInteriorShell,
  drawDetailedCharacter,
  drawDetailedEasel,
  drawDetailedFurniture,
  drawDetailedNPC,
  drawDetailedWildlife,
  drawDetailedWorkbench,
  drawFestivalSkyEffects,
  drawInteriorLighting,
  drawLushTree,
  drawMossyCottageExterior,
  drawShippingBin,
  drawSpiritShrine,
  hashTile,
} from './rendererSprites';
import {
  GameSaveData,
  NPCDef,
  PlantedCrop,
  PlayerAction,
  TerrainTileType,
  WildlifeEntity,
  WorldProp,
} from './types';
import {
  computeAtmosphericOverlay,
  lerpSeasonPalette,
  SeasonPaletteRGB,
  WeatherAtmosphereState,
} from './weather';
import { getRegionAt, WorldMapData } from './worldGen';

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
  rot: number;
  rotSpeed: number;
  phase: number;
  kind:
    | 'leaf'
    | 'petal'
    | 'rain'
    | 'snow'
    | 'firefly'
    | 'sparkle'
    | 'water'
    | 'heart'
    | 'ripple'
    | 'dust';
}

export const PARTICLE_POOL_SIZE = 320;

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
    rot: 0,
    rotSpeed: 0,
    phase: 0,
    kind: 'sparkle',
  }));
}

export function spawnParticle(
  pool: Particle[],
  cursorRef: { index: number },
  p: Omit<Particle, 'active' | 'rot' | 'rotSpeed' | 'phase'> &
    Partial<Pick<Particle, 'rot' | 'rotSpeed' | 'phase'>>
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
  slot.rot = p.rot ?? Math.random() * Math.PI * 2;
  slot.rotSpeed = p.rotSpeed ?? (Math.random() - 0.5) * 4;
  slot.phase = p.phase ?? Math.random() * Math.PI * 2;
  slot.kind = p.kind;
  cursorRef.index = (cursorRef.index + 1) % pool.length;
}

export interface RenderContextState {
  save: GameSaveData;
  map: WorldMapData;
  npcDefs: NPCDef[];
  wildlife: WildlifeEntity[];
  particles: Particle[];
  atmosphere: WeatherAtmosphereState;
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

function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: TerrainTileType,
  tx: number,
  ty: number,
  px: number,
  py: number,
  s: number,
  pal: SeasonPaletteRGB,
  atm: WeatherAtmosphereState,
  timeSec: number
) {
  const h = hashTile(tx, ty) % 100;

  if (tile === 'water' || tile === 'shallow_water') {
    ctx.fillStyle = tile === 'water' ? pal.waterDeep : pal.waterShallow;
    ctx.fillRect(px, py, s + 0.5, s + 0.5);
    const wave = Math.sin(timeSec * 2.1 + tx * 0.65 + ty * 0.5);
    if (wave > 0.3) {
      ctx.fillStyle = 'rgba(232, 250, 255, 0.42)';
      ctx.fillRect(px + s * 0.16, py + s * 0.36, s * 0.44, 1.5);
    }
    // Raindrop micro-ripples on water during Rain/Storm
    if (atm.wetness > 0.45 && (h + Math.floor(timeSec * 4)) % 17 === 0) {
      const r = ((timeSec * 2 + h) % 1) * s * 0.32;
      ctx.strokeStyle = 'rgba(235, 250, 255, 0.48)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px + s * 0.5, py + s * 0.5, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Ice crust rim along shallow water in Winter
    if (atm.snowCover > 0.45 && tile === 'shallow_water') {
      ctx.fillStyle = `rgba(228, 245, 252, ${Math.min(0.5, atm.snowCover * 0.52)})`;
      ctx.fillRect(px + 1, py + 1, s - 2, s - 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(px + 3, py + 4, s * 0.45, 1.5);
    }
    return;
  }

  const reg = getRegionAt(tx, ty);
  const regionTurf =
    reg === 'fernwhisper' || reg === 'moonmilk'
      ? pal.forestMain
      : reg === 'sunpetal'
      ? pal.meadowMain
      : reg === 'cloudberry'
      ? pal.highlandMain
      : reg === 'amberfall'
      ? pal.autumnMain
      : pal.grassMain;

  let base = pal.grassMain;
  if (tile === 'meadow_grass') base = pal.meadowMain;
  else if (tile === 'forest_moss') base = pal.forestMain;
  else if (tile === 'autumn_grass') base = pal.autumnMain;
  else if (tile === 'highland_grass') base = pal.highlandMain;
  else if (tile === 'sand') base = '#dfd0a8';
  else if (tile === 'snow_patch') base = '#e8f3f5';
  else if (tile === 'soil') base = '#78563c';
  else if (tile === 'tilled_soil') base = '#5c3c27';
  else if (tile === 'stone_path') base = regionTurf;
  else if (tile === 'cobble_plaza') base = '#b8aa93';
  else if (tile === 'wood_bridge') base = '#966943';
  else if (tile === 'cliff_wall') base = '#7d7569';

  ctx.fillStyle = base;
  ctx.fillRect(px, py, s + 0.5, s + 0.5);

  if (tile === 'stone_path') {
    // Organic irregular garden flagstones — skip some outer edge tiles so paths feel hand-laid!
    if (h < 34) {
      // Soft grass tuft on sparse edge gaps
      ctx.fillStyle = atm.snowCover > 0.45 ? '#b9cdd6' : pal.grassTuft;
      ctx.fillRect(px + (h % 10) + 5, py + ((h * 3) % 10) + 6, 2, 3);
      return;
    }
    const ox = ((h % 7) - 3) * 1.4;
    const oy = (((h >> 2) % 7) - 3) * 1.1;
    const sw = s * (0.46 + (h % 20) * 0.012);
    const sh = s * (0.3 + ((h >> 3) % 16) * 0.012);
    const sx = px + s * 0.5 - sw * 0.5 + ox;
    const sy = py + s * 0.5 - sh * 0.5 + oy;
    const isSnow = atm.snowCover > 0.45;
    // Soft shadow strictly beneath flagstone (no harsh U-bracket on snow!)
    ctx.fillStyle = isSnow ? 'rgba(130, 158, 174, 0.42)' : 'rgba(42, 34, 24, 0.34)';
    ctx.fillRect(sx + 1, sy + sh - 1, sw - 2, 2.5);
    ctx.fillStyle = isSnow ? '#b7cad4' : pal.pathStoneDark;
    ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = isSnow ? '#dce9ef' : pal.pathStoneLight;
    ctx.fillRect(sx + 1, sy + 1, sw - 2, Math.max(2, sh * 0.6));
    if (isSnow) {
      ctx.fillStyle = '#f2f9fc';
      ctx.fillRect(sx + 2, sy + 1, Math.max(2, sw - 5), 2);
    }
    if (h > 68) {
      ctx.fillStyle = isSnow ? '#b7cad4' : pal.pathStoneDark;
      ctx.fillRect(px + s * 0.14, py + s * 0.72, 6, 4);
      ctx.fillStyle = isSnow ? '#e4f0f5' : pal.pathStoneLight;
      ctx.fillRect(px + s * 0.14 + 1, py + s * 0.71, 4, 2.5);
    }
    return;
  }

  if (tile === 'cobble_plaza') {
    ctx.fillStyle = '#91836f';
    ctx.fillRect(px + 2, py + 2, s * 0.42, s * 0.4);
    ctx.fillRect(px + s * 0.5, py + s * 0.48, s * 0.42, s * 0.42);
    ctx.fillStyle = atm.snowCover > 0.5 ? '#dbe8ec' : '#c9bba4';
    ctx.fillRect(px + 3, py + 3, s * 0.36, s * 0.32);
    ctx.fillRect(px + s * 0.52, py + s * 0.5, s * 0.36, s * 0.34);
    return;
  }

  if (tile === 'wood_bridge') {
    ctx.fillStyle = '#4f321c';
    ctx.fillRect(px, py, s, 2.5);
    ctx.fillRect(px, py + s - 2.5, s, 2.5);
    ctx.fillStyle = '#ab7b52';
    ctx.fillRect(px + 1, py + 4, s * 0.42, s - 8);
    ctx.fillRect(px + s * 0.52, py + 4, s * 0.42, s - 8);
    if (atm.snowCover > 0.45) {
      ctx.fillStyle = 'rgba(242, 250, 252, 0.55)';
      ctx.fillRect(px + 1, py + 1, s - 2, 3);
    }
    return;
  }

  if (tile === 'soil') {
    // Rich pebbled loam texture instead of flat rectangle
    ctx.fillStyle = atm.snowCover > 0.45 ? '#664a36' : '#694a32';
    ctx.fillRect(px + ((h * 3) % 13) + 2, py + ((h * 5) % 12) + 2, 3, 2);
    ctx.fillRect(px + ((h * 7) % 12) + 4, py + ((h * 2) % 13) + 4, 2, 2);
    ctx.fillStyle = atm.snowCover > 0.45 ? '#967c6a' : '#8d684a';
    ctx.fillRect(px + ((h * 11) % 14) + 2, py + ((h * 3) % 13) + 3, 2, 1.5);
    return;
  }

  if (tile === 'tilled_soil') {
    ctx.fillStyle = '#472c1a';
    ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
    ctx.fillStyle = '#361f11';
    for (let r = 0; r < 3; r++) {
      ctx.fillRect(px + s * 0.12, py + s * (0.2 + r * 0.26), s * 0.76, 2.5);
    }
    ctx.fillStyle = '#6f4b30';
    for (let r = 0; r < 3; r++) {
      ctx.fillRect(px + s * 0.14, py + s * (0.16 + r * 0.26), s * 0.72, 1.5);
    }
    return;
  }

  if (tile === 'cliff_wall') {
    // Organic curved mossy stone retaining wall matching Reference Image 1!
    ctx.fillStyle = '#4a4339';
    ctx.fillRect(px, py + s * 0.2, s + 0.5, s * 0.8);
    const cols = 2;
    const rows = 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const sx = px + c * (s * 0.5) + (r % 2 === 1 ? 2 : 0);
        const sy = py + s * 0.25 + r * (s * 0.34);
        ctx.fillStyle = (r + c + tx) % 2 === 0 ? '#8c8170' : '#9c907d';
        ctx.fillRect(sx + 1, sy, s * 0.46, s * 0.3);
        ctx.fillStyle = '#b5a994';
        ctx.fillRect(sx + 2, sy, s * 0.4, 2);
      }
    }
    ctx.fillStyle = atm.snowCover > 0.4 ? '#dfedf2' : pal.grassShadow;
    ctx.fillRect(px, py, s + 0.5, s * 0.24);
    ctx.fillStyle = atm.snowCover > 0.4 ? '#f7fcfe' : pal.grassLight;
    ctx.fillRect(px, py, s + 0.5, s * 0.14);
    return;
  }

  // Organic subtle grass tufts, meadow flowers, autumn fallen leaves, and winter sparkles!
  if (tile === 'meadow_grass' && atm.snowCover < 0.45) {
    if (h < 32) {
      ctx.fillStyle = '#f5d25d';
      ctx.fillRect(px + s * 0.24, py + s * 0.32, 3, 3);
      ctx.fillStyle = '#fff9e6';
      ctx.fillRect(px + s * 0.64, py + s * 0.58, 2.5, 2.5);
    } else if (h < 50) {
      ctx.fillStyle = '#ed9ab4';
      ctx.fillRect(px + s * 0.45, py + s * 0.42, 3, 3);
    }
  } else if (h < 18) {
    ctx.fillStyle = pal.grassTuft;
    ctx.fillRect(px + s * 0.24, py + s * 0.48, 2, 4);
    ctx.fillRect(px + s * 0.34, py + s * 0.52, 2, 3);
  } else if (h > 85) {
    ctx.fillStyle = pal.grassLight;
    ctx.fillRect(px + s * 0.64, py + s * 0.28, 3, 2);
  }

  // Scattered fallen Autumn leaves blanketing the valley turf!
  if (atm.leafCover > 0.15 && h > 62) {
    ctx.globalAlpha = Math.min(0.92, atm.leafCover);
    ctx.fillStyle = h % 3 === 0 ? '#e36f34' : h % 3 === 1 ? '#f2b144' : '#bf4734';
    ctx.fillRect(px + (h % 14) + 3, py + ((h * 3) % 14) + 3, 3.5, 2);
    if (h > 82) {
      ctx.fillStyle = '#f5cb5c';
      ctx.fillRect(px + ((h * 5) % 15) + 2, py + ((h * 7) % 15) + 2, 2.5, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Crisp subtle winter snow shimmer dots
  if (atm.snowCover > 0.55 && h > 88) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(px + (h % 14) + 4, py + ((h * 3) % 14) + 3, 2, 2);
  }
}

function drawVillageBuilding(
  ctx: CanvasRenderingContext2D,
  b: WorldMapData['buildings'][0],
  px: number,
  py: number,
  s: number,
  atm: WeatherAtmosphereState,
  isNight: boolean,
  timeSec: number
) {
  const w = b.w * s;
  const h = b.h * s;

  ctx.fillStyle = 'rgba(22, 34, 24, 0.25)';
  ctx.fillRect(px + 2, py + h - 3, w - 4, 8);

  const wallColor =
    b.style === 'bakery' ? '#f2e3cb' : b.style === 'windmill' ? '#ebe2d4' : '#e3d5be';
  const roofColor =
    b.style === 'bakery' ? '#b85b4c' : b.style === 'workshop' ? '#4d6f82' : '#85583c';

  ctx.fillStyle = '#473021';
  ctx.fillRect(px + 3, py + h * 0.39, w - 6, h * 0.6);
  ctx.fillStyle = wallColor;
  ctx.fillRect(px + 5, py + h * 0.41, w - 10, h * 0.56);

  ctx.fillStyle = '#2e2018';
  ctx.beginPath();
  ctx.moveTo(px - 3, py + h * 0.46);
  ctx.lineTo(px + w * 0.5, py);
  ctx.lineTo(px + w + 3, py + h * 0.46);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = atm.snowCover > 0.5 ? '#dfedf2' : roofColor;
  ctx.beginPath();
  ctx.moveTo(px - 1, py + h * 0.44);
  ctx.lineTo(px + w * 0.5, py + 3);
  ctx.lineTo(px + w + 1, py + h * 0.44);
  ctx.closePath();
  ctx.fill();

  // Warm door & glowing windows
  ctx.fillStyle = '#5e3d28';
  ctx.fillRect(px + w * 0.42, py + h * 0.62, w * 0.16, h * 0.36);
  ctx.fillStyle = isNight || atm.snowCover > 0.4 ? '#ffda78' : '#8bb3c4';
  ctx.fillRect(px + w * 0.18, py + h * 0.58, w * 0.14, h * 0.18);
  ctx.fillRect(px + w * 0.68, py + h * 0.58, w * 0.14, h * 0.18);

  if (b.style === 'windmill') {
    ctx.save();
    ctx.translate(px + w * 0.5, py + h * 0.34);
    ctx.rotate(timeSec * (0.45 + atm.windStrength * 0.85));
    ctx.fillStyle = '#d9c6a3';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(-2, 0, 4, w * 0.46);
      ctx.fillStyle = '#f2e8d2';
      ctx.fillRect(2, w * 0.1, 6, w * 0.32);
      ctx.fillStyle = '#d9c6a3';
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
  pal: SeasonPaletteRGB,
  atm: WeatherAtmosphereState,
  timeSec: number,
  isNight: boolean,
  onCooldown: boolean
) {
  const sway = Math.sin(timeSec * 1.7 + prop.x * 0.7 + prop.y * 0.4) * (1.2 + atm.windStrength * 1.6);

  if (prop.kind.startsWith('tree_')) {
    drawLushTree(
      ctx,
      prop.kind,
      px,
      py,
      s,
      pal,
      atm.snowCover,
      timeSec,
      prop.variant,
      onCooldown,
      prop.x,
      prop.y
    );
    return;
  }

  if (prop.kind === 'workbench') {
    drawDetailedWorkbench(ctx, px, py, s);
    return;
  }
  if (prop.kind === 'easel') {
    drawDetailedEasel(ctx, px, py, s, isNight);
    return;
  }

  if (prop.kind === 'wildflower') {
    if (atm.snowCover > 0.65) return; // Tucked beneath snow
    const colors = ['#f5d25d', '#e68aa8', '#a389e0', '#faf5e6'];
    const c = colors[prop.variant % colors.length];
    ctx.fillStyle = '#3f7339';
    ctx.fillRect(px + s * 0.46, py + s * 0.45, 2, s * 0.28);
    ctx.fillStyle = c;
    ctx.fillRect(px + s * 0.38 + sway * 0.3, py + s * 0.36, 5.5, 5.5);
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(px + s * 0.44 + sway * 0.3, py + s * 0.42, 2, 2);
    return;
  }

  if (prop.kind === 'glow_mushroom') {
    if (isNight || atm.fogDensity > 0.4) {
      ctx.fillStyle = 'rgba(110, 235, 200, 0.24)';
      ctx.beginPath();
      ctx.arc(px + s * 0.5, py + s * 0.5, s * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!onCooldown) {
      ctx.fillStyle = '#eae2cf';
      ctx.fillRect(px + s * 0.42, py + s * 0.52, s * 0.16, s * 0.24);
      ctx.fillStyle = '#3b6e60';
      ctx.beginPath();
      ctx.arc(px + s * 0.5, py + s * 0.5, s * 0.26, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#73dbc0';
      ctx.beginPath();
      ctx.arc(px + s * 0.5, py + s * 0.5, s * 0.22, Math.PI, 0);
      ctx.fill();
    }
    return;
  }

  if (prop.kind === 'berry_bush') {
    ctx.fillStyle = '#2d4d2f';
    ctx.beginPath();
    ctx.arc(px + s * 0.5, py + s * 0.54, s * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = atm.snowCover > 0.5 ? '#c4dbde' : pal.foliageMain;
    ctx.beginPath();
    ctx.arc(px + s * 0.5, py + s * 0.48, s * 0.34, 0, Math.PI * 2);
    ctx.fill();
    if (!onCooldown) {
      ctx.fillStyle = prop.variant === 2 ? '#f2a452' : prop.variant === 1 ? '#e04f5f' : '#5273c4';
      ctx.fillRect(px + s * 0.34, py + s * 0.42, 3.5, 3.5);
      ctx.fillRect(px + s * 0.56, py + s * 0.48, 3.5, 3.5);
      ctx.fillRect(px + s * 0.45, py + s * 0.6, 3.5, 3.5);
    }
    return;
  }

  if (prop.kind === 'lantern_post') {
    if (isNight || atm.fogDensity > 0.3 || atm.snowCover > 0.4) {
      const pulse = 1 + Math.sin(timeSec * 3 + prop.x) * 0.08;
      ctx.fillStyle = 'rgba(255, 224, 128, 0.22)';
      ctx.beginPath();
      ctx.arc(px + s * 0.48, py + s * 0.28, s * 1.15 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#473326';
    ctx.fillRect(px + s * 0.44, py + s * 0.18, 4, s * 0.68);
    ctx.fillStyle = '#2e221b';
    ctx.fillRect(px + s * 0.32, py + s * 0.1, 10, 11);
    ctx.fillStyle = isNight || atm.snowCover > 0.35 ? '#ffe382' : '#e0c482';
    ctx.fillRect(px + s * 0.36, py + s * 0.14, 6, 7);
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

  if (prop.kind === 'bench') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(px + 2, py + s * 0.72, s - 4, 4);
    ctx.fillStyle = '#523420';
    ctx.fillRect(px + 3, py + s * 0.34, s - 6, s * 0.38);
    ctx.fillStyle = '#b07e52';
    ctx.fillRect(px + 4, py + s * 0.36, s - 8, s * 0.22);
  } else if (prop.kind === 'bell') {
    ctx.fillStyle = '#5c3f2b';
    ctx.fillRect(px + s * 0.44, py + s * 0.2, 4, s * 0.62);
    ctx.fillStyle = '#e8c252';
    ctx.fillRect(px + s * 0.35, py + s * 0.22, 9, 8);
  } else if (prop.kind === 'signpost') {
    ctx.fillStyle = '#5c3f2b';
    ctx.fillRect(px + s * 0.46, py + s * 0.4, 4, s * 0.46);
    ctx.fillStyle = '#b88556';
    ctx.fillRect(px + s * 0.16, py + s * 0.24, s * 0.68, s * 0.24);
  } else if (prop.kind === 'ruin_pillar') {
    ctx.fillStyle = '#757d78';
    ctx.fillRect(px + s * 0.26, py + s * 0.05, s * 0.48, s * 0.8);
    ctx.fillStyle = '#9aa39d';
    ctx.fillRect(px + s * 0.3, py + s * 0.08, s * 0.2, s * 0.72);
    ctx.fillStyle = atm.snowCover > 0.4 ? '#e6f2f5' : '#5f9462';
    ctx.fillRect(px + s * 0.26, py + s * 0.05, s * 0.48, s * 0.16);
  } else if (prop.kind === 'well') {
    ctx.fillStyle = '#706a61';
    ctx.fillRect(px + s * 0.16, py + s * 0.3, s * 0.68, s * 0.54);
    ctx.fillStyle = '#4c8ca3';
    ctx.fillRect(px + s * 0.26, py + s * 0.38, s * 0.48, s * 0.26);
  } else if (prop.kind === 'picnic_blanket') {
    ctx.fillStyle = '#d96b59';
    ctx.fillRect(px - s * 0.2, py + s * 0.1, s * 1.4, s * 0.9);
    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(px, py + s * 0.25, s * 0.45, s * 0.28);
    ctx.fillRect(px + s * 0.55, py + s * 0.58, s * 0.45, s * 0.28);
  } else if (prop.kind === 'stepping_stone') {
    ctx.fillStyle = atm.snowCover > 0.45 ? 'rgba(130, 158, 174, 0.5)' : '#787064';
    ctx.beginPath();
    ctx.ellipse(px + s * 0.5, py + s * 0.56, s * 0.3, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = atm.snowCover > 0.45 ? '#dce9ef' : '#b8ac99';
    ctx.beginPath();
    ctx.ellipse(px + s * 0.48, py + s * 0.52, s * 0.27, s * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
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
    ctx.fillStyle = 'rgba(38, 22, 12, 0.38)';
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
      ctx.fillStyle = 'rgba(130, 230, 235, 0.26)';
      ctx.beginPath();
      ctx.arc(px + s * 0.5, py + s * 0.45, s * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = def.color;
    ctx.fillRect(px + s * 0.22 + sway * 0.5, py + s * 0.28, s * 0.56, s * 0.5);
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(px + s * 0.3 + sway * 0.6, py + s * 0.3, 5, 5);
    ctx.fillRect(px + s * 0.56 + sway * 0.6, py + s * 0.42, 5, 5);

    const bob = Math.sin(timeSec * 4 + crop.x) * 1.5;
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(px + s * 0.47, py + s * 0.08 + bob, 3.5, 3.5);
  }
}

export function renderMossboundFrame(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  rc: RenderContextState
) {
  const { save, map, npcDefs, wildlife, particles, atmosphere, cameraX, cameraY, zoom, timeSec } = rc;
  const s = TILE_SIZE * zoom;
  const pal = lerpSeasonPalette(
    atmosphere.prevSeason,
    atmosphere.currentSeason,
    atmosphere.seasonBlend
  );
  const sky = computeAtmosphericOverlay(save.minuteOfDay, atmosphere);
  const isNight = sky.isNight;
  const isEvening = sky.isEvening;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  if (save.playerPos.scene === 'cottage') {
    const originX = Math.round(canvasWidth * 0.5 - cameraX * s);
    const originY = Math.round(canvasHeight * 0.5 - cameraY * s);

    ctx.fillStyle = '#1b1411';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    drawCottageInteriorShell(
      ctx,
      originX,
      originY,
      s,
      save.houseStyle,
      save.season,
      save.weather,
      isNight,
      isEvening,
      timeSec
    );

    const indoorItems = save.placedFurniture.filter((f) => f.scene === 'cottage');
    const flatRugs = indoorItems.filter((f) => f.furnitureId === 'leaf_rug');
    const solidItems = indoorItems.filter((f) => f.furnitureId !== 'leaf_rug');

    // Draw flat rugs first beneath furniture and player
    for (const item of flatRugs) {
      drawDetailedFurniture(ctx, item, originX + item.x * s, originY + item.y * s, s, isNight, timeSec);
    }

    // Y-sort solid indoor furniture together with the player for natural depth!
    const drawQueue: { sortY: number; draw: () => void }[] = solidItems.map((item) => ({
      sortY: item.y + 0.95,
      draw: () =>
        drawDetailedFurniture(ctx, item, originX + item.x * s, originY + item.y * s, s, isNight, timeSec),
    }));

    if (rc.placementPreview) {
      const p = rc.placementPreview;
      drawQueue.push({
        sortY: p.y + 0.96,
        draw: () => {
          drawDetailedFurniture(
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
            timeSec,
            0.55
          );
          ctx.strokeStyle = p.valid ? '#7fe089' : '#ef6c6c';
          ctx.lineWidth = 2;
          ctx.strokeRect(originX + p.x * s, originY + p.y * s, s, s);
        },
      });
    }

    drawQueue.push({
      sortY: save.playerPos.y + 0.2,
      draw: () =>
        drawDetailedCharacter(
          ctx,
          originX + save.playerPos.x * s,
          originY + save.playerPos.y * s,
          s,
          save.appearance,
          save.playerPos.facing,
          rc.playerAction,
          rc.playerAnimDist,
          rc.playerSquash,
          timeSec,
          0
        ),
    });

    drawQueue.sort((a, b) => a.sortY - b.sortY);
    for (const entry of drawQueue) entry.draw();

    // Soft radial golden lamp & stove lighting pools
    drawInteriorLighting(ctx, solidItems, originX, originY, s, isNight, isEvening, timeSec);

    // Subtle rising teapot steam wisps & flickering embers above indoor stove!
    for (const item of solidItems) {
      if (item.furnitureId !== 'stove') continue;
      const sx = originX + (item.x + 0.3) * s;
      const sy = originY + item.y * s;
      const puff = (timeSec * 12) % 14;
      ctx.fillStyle = `rgba(255, 250, 244, ${Math.max(0, 0.55 - puff * 0.035)})`;
      ctx.fillRect(sx + Math.sin(timeSec * 3) * 2, sy - 4 - puff, 3, 3);
    }

    // Subtle cozy evening tint so warm lamps pop against wood planks
    if (isNight || isEvening) {
      ctx.fillStyle = isNight ? 'rgba(22, 16, 36, 0.22)' : 'rgba(42, 24, 28, 0.08)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }
  } else {
    const originX = Math.round(canvasWidth * 0.5 - cameraX * s);
    const originY = Math.round(canvasHeight * 0.5 - cameraY * s);

    const minTx = Math.max(0, Math.floor((cameraX * s - canvasWidth * 0.5) / s) - 2);
    const maxTx = Math.min(map.width - 1, Math.ceil((cameraX * s + canvasWidth * 0.5) / s) + 2);
    const minTy = Math.max(0, Math.floor((cameraY * s - canvasHeight * 0.5) / s) - 2);
    const maxTy = Math.min(map.height - 1, Math.ceil((cameraY * s + canvasHeight * 0.5) / s) + 2);

    ctx.fillStyle = pal.grassShadow;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const key = `${tx},${ty}`;
        const tile = save.tileOverrides[key] ?? map.tiles[ty][tx];
        const px = originX + tx * s;
        const py = originY + ty * s;
        drawTile(ctx, tile, tx, ty, px, py, s, pal, atmosphere, timeSec);
        // Soft organic turf/snow border framing garden soil beds so edges feel handcrafted
        if (tile === 'soil' || tile === 'tilled_soil') {
          const isSoilAt = (nx: number, ny: number) => {
            if (ny < 0 || ny >= map.height || nx < 0 || nx >= map.width) return false;
            const nt = save.tileOverrides[`${nx},${ny}`] ?? map.tiles[ny][nx];
            return nt === 'soil' || nt === 'tilled_soil';
          };
          const rim = atmosphere.snowCover > 0.45 ? '#dcebf2' : pal.grassLight;
          const border = atmosphere.snowCover > 0.45 ? '#a4bcc7' : '#4a3220';
          const up = !isSoilAt(tx, ty - 1);
          const dn = !isSoilAt(tx, ty + 1);
          const lt = !isSoilAt(tx - 1, ty);
          const rt = !isSoilAt(tx + 1, ty);
          if (up) {
            ctx.fillStyle = border;
            ctx.fillRect(px, py, s, 3);
            ctx.fillStyle = rim;
            ctx.fillRect(px + (lt ? 2 : 0), py, s - (lt ? 2 : 0) - (rt ? 2 : 0), 2);
          }
          if (dn) {
            ctx.fillStyle = border;
            ctx.fillRect(px, py + s - 3, s, 3);
            ctx.fillStyle = rim;
            ctx.fillRect(px + (lt ? 2 : 0), py + s - 2, s - (lt ? 2 : 0) - (rt ? 2 : 0), 2);
          }
          if (lt) {
            ctx.fillStyle = border;
            ctx.fillRect(px, py, 3, s);
            ctx.fillStyle = rim;
            ctx.fillRect(px, py + (up ? 2 : 0), 2, s - (up ? 2 : 0) - (dn ? 2 : 0));
          }
          if (rt) {
            ctx.fillStyle = border;
            ctx.fillRect(px + s - 3, py, 3, s);
            ctx.fillStyle = rim;
            ctx.fillRect(px + s - 2, py + (up ? 2 : 0), 2, s - (up ? 2 : 0) - (dn ? 2 : 0));
          }
          // Rounded mossy/snow corner tufts
          ctx.fillStyle = atmosphere.snowCover > 0.45 ? '#edf6fa' : pal.grassMain;
          if (up && lt) ctx.fillRect(px, py, 4, 4);
          if (up && rt) ctx.fillRect(px + s - 4, py, 4, 4);
          if (dn && lt) ctx.fillRect(px, py + s - 4, 4, 4);
          if (dn && rt) ctx.fillRect(px + s - 4, py + s - 4, 4, 4);
        }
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

    // Ancient Spirit Restoration Shrine Altars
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
      drawSpiritShrine(
        ctx,
        originX + rs.x * s,
        originY + rs.y * s,
        s,
        !!save.restorations[rs.id],
        timeSec
      );
    }

    // Buildings first (cottage drawn with full signature Ref 1 terrace detail!)
    for (const b of map.buildings) {
      if (b.x + b.w < minTx - 3 || b.x > maxTx + 3 || b.y + b.h < minTy - 3 || b.y > maxTy + 3) continue;
      if (b.style === 'player_cottage') {
        drawMossyCottageExterior(
          ctx,
          originX + b.x * s,
          originY + b.y * s,
          b.w * s,
          b.h * s,
          s,
          pal,
          atmosphere,
          isNight,
          isEvening,
          timeSec
        );
      } else {
        drawVillageBuilding(ctx, b, originX + b.x * s, originY + b.y * s, s, atmosphere, isNight, timeSec);
      }
    }

    // Collect Y-sorted drawables so characters naturally walk behind/in front of trees & props!
    const drawList: { y: number; draw: () => void }[] = [];

    for (const prop of map.props) {
      if (prop.x < minTx - 2 || prop.x > maxTx + 2 || prop.y < minTy - 2 || prop.y > maxTy + 2) continue;
      const onCd = (save.propCooldowns[prop.uid] ?? 0) > 0;
      const px = originX + prop.x * s;
      const py = originY + prop.y * s;
      const yOrder = prop.kind === 'stepping_stone' || prop.kind === 'picnic_blanket' || prop.kind === 'lily_pad' ? prop.y - 40 : prop.y + 0.6;
      drawList.push({
        y: yOrder,
        draw: () => drawWorldProp(ctx, prop, px, py, s, pal, atmosphere, timeSec, isNight, onCd),
      });
    }

    for (const item of save.placedFurniture) {
      if (item.scene !== 'world') continue;
      const job = save.artisanJobs?.[item.uid];
      drawList.push({
        y: item.y + 0.7,
        draw: () => {
          const fx = originX + item.x * s;
          const fy = originY + item.y * s;
          drawDetailedFurniture(ctx, item, fx, fy, s, isNight, timeSec);
          if (job) {
            const outEmoji = ITEMS[job.outputItemId]?.emoji ?? '✨';
            drawArtisanBubble(
              ctx,
              fx,
              fy,
              s,
              job.ready,
              outEmoji,
              job.progressMinutes / Math.max(1, job.durationMinutes),
              timeSec
            );
          }
        },
      });
    }

    // Wooden Shipping Bin beside the cottage clearing!
    const shipCount = (save.shippingBin ?? []).reduce((sum, e) => sum + e.count, 0);
    if (
      SHIPPING_BIN_POS.x >= minTx - 2 &&
      SHIPPING_BIN_POS.x <= maxTx + 2 &&
      SHIPPING_BIN_POS.y >= minTy - 2 &&
      SHIPPING_BIN_POS.y <= maxTy + 2
    ) {
      drawList.push({
        y: SHIPPING_BIN_POS.y + 0.75,
        draw: () =>
          drawShippingBin(
            ctx,
            originX + SHIPPING_BIN_POS.x * s,
            originY + SHIPPING_BIN_POS.y * s,
            s,
            shipCount,
            timeSec
          ),
      });
    }

    for (const w of wildlife) {
      if (w.x < minTx - 2 || w.x > maxTx + 2 || w.y < minTy - 2 || w.y > maxTy + 2) continue;
      const sp = SPECIES[w.speciesId];
      const yOrder = sp?.behavior === 'flutter' || sp?.behavior === 'drift' ? w.y + 3 : w.y + 0.4;
      drawList.push({
        y: yOrder,
        draw: () => drawDetailedWildlife(ctx, w, originX + w.x * s, originY + w.y * s, s, timeSec),
      });
    }

    for (const npcState of save.npcs) {
      if (npcState.x < minTx - 2 || npcState.x > maxTx + 2 || npcState.y < minTy - 2 || npcState.y > maxTy + 2) continue;
      const def = npcDefs.find((n) => n.id === npcState.id);
      if (!def) continue;
      const hasQuest = save.quests.some(
        (q) => q.status === 'available' && q.questId.includes(npcState.id)
      );
      drawList.push({
        y: npcState.y + 0.5,
        draw: () => drawDetailedNPC(ctx, def, originX + npcState.x * s, originY + npcState.y * s, s, timeSec, hasQuest),
      });
    }

    drawList.push({
      y: save.playerPos.y + 0.5,
      draw: () =>
        drawDetailedCharacter(
          ctx,
          originX + save.playerPos.x * s,
          originY + save.playerPos.y * s,
          s,
          save.appearance,
          save.playerPos.facing,
          rc.playerAction,
          rc.playerAnimDist,
          rc.playerSquash,
          timeSec,
          atmosphere.snowCover
        ),
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const entry of drawList) entry.draw();

    if (rc.placementPreview) {
      const p = rc.placementPreview;
      drawDetailedFurniture(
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
        timeSec,
        0.55
      );
      ctx.strokeStyle = p.valid ? '#7fe089' : '#ef6c6c';
      ctx.lineWidth = 2;
      ctx.strokeRect(originX + p.x * s, originY + p.y * s, s, s);
    }

    // ---- Dynamic Seasonal Weather & Atmospheric Particles ----
    for (const pt of particles) {
      if (!pt.active) continue;
      const px = originX + pt.x * s;
      const py = originY + pt.y * s;
      if (px < -16 || px > canvasWidth + 16 || py < -16 || py > canvasHeight + 16) continue;
      const lifeRatio = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.globalAlpha = lifeRatio;

      if (pt.kind === 'rain') {
        ctx.strokeStyle = 'rgba(200, 232, 250, 0.85)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 2.5 - atmosphere.windStrength * 3, py + 8);
        ctx.stroke();
      } else if (pt.kind === 'leaf') {
        // Fast pixel-art tumbling autumn leaf (zero expensive canvas save/restore per leaf!)
        const flip = Math.cos(pt.rot + timeSec * 2.5);
        const w = Math.max(2, Math.abs(flip) * pt.size * 1.15);
        const h = pt.size * 0.65;
        ctx.globalAlpha = lifeRatio * 0.14;
        ctx.fillStyle = '#241a14';
        ctx.fillRect(px + 2, py + 8, Math.max(2, w * 0.7), 2);
        ctx.globalAlpha = lifeRatio * 0.96;
        ctx.fillStyle = pt.color;
        ctx.fillRect(px - w * 0.5, py - h * 0.5, w, h);
        ctx.fillStyle = '#ffe599';
        ctx.fillRect(px - 0.5, py - h * 0.5, 1, 1.5);
      } else if (pt.kind === 'petal') {
        ctx.fillStyle = pt.color;
        ctx.fillRect(px - pt.size * 0.45, py - pt.size * 0.3, pt.size * 0.9, pt.size * 0.6);
      } else if (pt.kind === 'snow') {
        // Crisp multi-scale winter snowflakes (soft pixel dots + crystal cross flakes!)
        ctx.fillStyle = pt.color;
        if (pt.size >= 3.2) {
          ctx.fillRect(px - 2.5, py - 0.5, 5, 1);
          ctx.fillRect(px - 0.5, py - 2.5, 1, 5);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px - 1, py - 1, 2, 2);
        } else {
          const sz = Math.max(1.5, pt.size);
          ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
        }
      } else if (pt.kind === 'firefly') {
        const twinkle = 0.55 + Math.sin(timeSec * 6 + pt.phase) * 0.45;
        ctx.globalAlpha = lifeRatio * twinkle * 0.3;
        ctx.fillStyle = '#fff599';
        ctx.beginPath();
        ctx.arc(px, py, pt.size * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = lifeRatio * twinkle;
        ctx.fillRect(px - 1, py - 1, 2, 2);
      } else if (pt.kind === 'heart') {
        ctx.fillStyle = '#f2798f';
        ctx.fillRect(px - 2, py - 2, 4, 4);
        ctx.fillRect(px - 3, py - 3, 2, 2);
        ctx.fillRect(px + 1, py - 3, 2, 2);
      } else if (pt.kind === 'ripple') {
        ctx.strokeStyle = 'rgba(220, 245, 255, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, (1 - lifeRatio) * 6 + 1, 0, Math.PI * 2);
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

    // ---- Smooth Dynamic Sky & Weather Atmospheric Wash ----
    if (sky.alpha > 0.01) {
      ctx.fillStyle = `rgba(${sky.r}, ${sky.g}, ${sky.b}, ${sky.alpha})`;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }

    // Drifting soft fog wisps when Foggy or snowy mist
    if (atmosphere.fogDensity > 0.08) {
      ctx.fillStyle = `rgba(224, 236, 236, ${atmosphere.fogDensity * 0.24})`;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      const drift = (timeSec * 14) % (canvasWidth + 160);
      ctx.fillStyle = `rgba(242, 248, 248, ${atmosphere.fogDensity * 0.16})`;
      ctx.beginPath();
      ctx.ellipse(drift - 80, canvasHeight * 0.35, 110, 32, 0, 0, Math.PI * 2);
      ctx.ellipse(canvasWidth - drift + 80, canvasHeight * 0.72, 130, 36, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft radial golden outdoor dusk/night lantern & window glow pools!
    if (isNight || isEvening) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const glowAlpha = isNight ? 0.36 : 0.22;
      for (const prop of map.props) {
        if (prop.kind !== 'lantern_post') continue;
        if (prop.x < minTx - 3 || prop.x > maxTx + 3 || prop.y < minTy - 3 || prop.y > maxTy + 3) continue;
        const lx = originX + (prop.x + 0.5) * s;
        const ly = originY + (prop.y - 0.15) * s;
        const rad = s * 3.1 * (1 + Math.sin(timeSec * 2.8 + prop.x) * 0.05);
        const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, rad);
        g.addColorStop(0, `rgba(255, 224, 130, ${glowAlpha})`);
        g.addColorStop(0.5, `rgba(255, 192, 92, ${glowAlpha * 0.35})`);
        g.addColorStop(1, 'rgba(255, 180, 75, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      // Cottage warm hearth glow pool
      const cBuild = map.buildings.find((b) => b.style === 'player_cottage');
      if (cBuild) {
        const cx = originX + (cBuild.x + cBuild.w * 0.5) * s;
        const cy = originY + (cBuild.y + cBuild.h * 0.65) * s;
        const rad = s * 4.8;
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
        g.addColorStop(0, `rgba(255, 210, 120, ${glowAlpha * 0.9})`);
        g.addColorStop(1, 'rgba(255, 190, 90, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Seasonal Festival sky lanterns, summer fireworks, winter aurora & shooting stars!
    const activeFestival = getFestivalForDay(save.season, save.day);
    drawFestivalSkyEffects(
      ctx,
      canvasWidth,
      canvasHeight,
      save.season,
      !!activeFestival,
      isNight,
      isEvening,
      timeSec
    );
  }

  // Subtle corner viewfinder brackets when Pocket Field Camera is active
  if (rc.cameraViewfinderActive) {
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.85)';
    ctx.lineWidth = 2;
    const pad = 28;
    const len = 18;
    ctx.beginPath();
    ctx.moveTo(pad, pad + len);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + len, pad);
    ctx.moveTo(canvasWidth - pad - len, pad);
    ctx.lineTo(canvasWidth - pad, pad);
    ctx.lineTo(canvasWidth - pad, pad + len);
    ctx.moveTo(pad, canvasHeight - pad - len);
    ctx.lineTo(pad, canvasHeight - pad);
    ctx.lineTo(pad + len, canvasHeight - pad);
    ctx.moveTo(canvasWidth - pad - len, canvasHeight - pad);
    ctx.lineTo(canvasWidth - pad, canvasHeight - pad);
    ctx.lineTo(canvasWidth - pad, canvasHeight - pad - len);
    ctx.stroke();
  }
}
