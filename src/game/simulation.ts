import {
  COTTAGE_HEIGHT,
  COTTAGE_WIDTH,
  CROPS,
  DEFAULT_APPEARANCE,
  FURNITURE,
  HOUSE_THEMES,
  INITIAL_LANDMARKS,
  ITEMS,
  NPCS,
  QUESTS,
  RECIPES,
  RESTORATION_SITES,
  SPECIES,
} from './data';
import {
  AudioSettings,
  DaySummaryReport,
  Direction,
  EcosystemMetrics,
  GameSaveData,
  InventorySlot,
  NPCState,
  PlacedFurniture,
  PlantedCrop,
  ProgressionCategory,
  RegionId,
  Season,
  TerrainTileType,
  Weather,
  WorldEditAction,
} from './types';
import {
  advanceArtisanJobs,
  applyMorningSprinklers,
  buildMorningSummary,
  generateDailyRequests,
  settleShippingBin,
} from './economy';
import { getRegionAt, isWalkableCottageTile, isWalkableWorldTile, WorldMapData } from './worldGen';

export const SAVE_STORAGE_KEY = 'mossbound_valley_save_v1';
export const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const INVENTORY_SIZE = 36;
export const HOTBAR_SIZE = 9;

export function createInitialInventory(): (InventorySlot | null)[] {
  const slots: (InventorySlot | null)[] = Array.from({ length: INVENTORY_SIZE }, () => null);
  const starter: [string, number][] = [
    ['tool_hoe', 1],
    ['tool_can', 1],
    ['tool_rod', 1],
    ['tool_net', 1],
    ['tool_camera', 1],
    ['tool_editor', 1],
    ['seed_strawberry', 6],
    ['seed_carrot', 6],
    ['seed_sunflower', 4],
    ['seed_moonflower', 2],
    ['mat_wood', 6],
    ['mat_stone', 6],
    ['mat_fiber', 4],
    ['forage_honey', 2],
    ['furn_lantern', 2],
    ['furn_planter', 1],
  ];
  starter.forEach(([itemId, count], idx) => {
    slots[idx] = { itemId, count };
  });
  return slots;
}

export function createStarterCottageFurniture(): PlacedFurniture[] {
  return [
    { uid: 'f_bed', furnitureId: 'bed', scene: 'cottage', x: 2, y: 3, rotation: 0 },
    { uid: 'f_rug1', furnitureId: 'leaf_rug', scene: 'cottage', x: 2, y: 5, rotation: 0 },
    { uid: 'f_bookshelf', furnitureId: 'bookshelf', scene: 'cottage', x: 7, y: 2, rotation: 0 },
    { uid: 'f_stove', furnitureId: 'stove', scene: 'cottage', x: 11, y: 2, rotation: 0 },
    { uid: 'f_dining', furnitureId: 'dining_table', scene: 'cottage', x: 7, y: 6, rotation: 0 },
    { uid: 'f_sofa', furnitureId: 'sofa', scene: 'cottage', x: 2, y: 8, rotation: 0 },
    { uid: 'f_desk', furnitureId: 'workbench_indoor', scene: 'cottage', x: 2, y: 11, rotation: 0 },
    { uid: 'f_lamp1', furnitureId: 'floor_lamp', scene: 'cottage', x: 1, y: 7, rotation: 0 },
    { uid: 'f_plant1', furnitureId: 'plant_stand', scene: 'cottage', x: 10, y: 4, rotation: 0 },
    { uid: 'f_armchair', furnitureId: 'armchair', scene: 'cottage', x: 6, y: 4, rotation: 0 },
    { uid: 'f_bookshelf2', furnitureId: 'bookshelf', scene: 'cottage', x: 13, y: 8, rotation: 0 },
    { uid: 'f_lamp2', furnitureId: 'floor_lamp', scene: 'cottage', x: 11, y: 11, rotation: 0 },
    // Living outdoor artisan starter corner beside your garden plot!
    { uid: 'w_hive_starter', furnitureId: 'beehive', scene: 'world', x: 16, y: 22, rotation: 0 },
    { uid: 'w_jar_starter', furnitureId: 'preserves_jar', scene: 'world', x: 17, y: 22, rotation: 0 },
    { uid: 'w_sprinkler_starter', furnitureId: 'sprinkler', scene: 'world', x: 18, y: 23, rotation: 0 },
  ];
}

export function createInitialSaveData(): GameSaveData {
  const npcs: NPCState[] = NPCS.map((n) => ({
    id: n.id,
    x: n.dayPos.x,
    y: n.dayPos.y,
    facing: 'down',
    friendship: 15,
    hearts: 1,
    talkedToday: false,
    giftedToday: false,
    moodNote: 'Looking forward to a peaceful day.',
  }));

  const landmarks: Record<string, boolean> = {};
  for (const lm of INITIAL_LANDMARKS) landmarks[lm.id] = lm.discovered;

  const restorations: Record<string, boolean> = {};
  for (const r of RESTORATION_SITES) restorations[r.id] = false;

  const audio: AudioSettings = {
    muted: false,
    musicVolume: 0.45,
    ambienceVolume: 0.5,
    sfxVolume: 0.65,
  };

  return {
    version: 1,
    savedAt: new Date().toISOString(),
    playerPos: { x: 22, y: 22, scene: 'world', facing: 'down' },
    appearance: { ...DEFAULT_APPEARANCE },
    day: 1,
    minuteOfDay: 480, // 8:00 AM
    season: 'Spring',
    weather: 'Sunny',
    inventory: createInitialInventory(),
    selectedHotbarIndex: 0,
    crops: [
      {
        key: '17,24',
        x: 17,
        y: 24,
        cropId: 'strawberry',
        stage: 2,
        progressMinutes: 40,
        watered: true,
        rare: false,
        plantedDay: 1,
      },
      {
        key: '18,24',
        x: 18,
        y: 24,
        cropId: 'sunflower',
        stage: 3,
        progressMinutes: 70,
        watered: true,
        rare: false,
        plantedDay: 1,
      },
    ],
    placedFurniture: createStarterCottageFurniture(),
    houseStyle: {
      floorTheme: HOUSE_THEMES.woodland_cottage.floorTheme,
      wallTheme: HOUSE_THEMES.woodland_cottage.wallTheme,
      roomThemeName: HOUSE_THEMES.woodland_cottage.name,
    },
    blueprints: [],
    tileOverrides: {},
    npcs,
    quests: QUESTS.map((q) => ({ questId: q.id, status: 'available', progress: 0 })),
    restorations,
    landmarks,
    discoveredSpecies: [],
    discoveredFish: [],
    discoveredBugs: [],
    discoveredCollectibles: [],
    cookedRecipes: [],
    photos: [],
    memories: [
      {
        id: 'mem_arrival',
        title: 'Arrived in Mossbound Valley',
        description: 'Stepped onto the mossy path beside your little woodland cottage.',
        day: 1,
        season: 'Spring',
        emoji: '🌿',
      },
    ],
    progression: {
      explorer: 15,
      gardener: 10,
      naturalist: 0,
      crafter: 0,
      community: 0,
    },
    companionSpeciesId: null,
    propCooldowns: {},
    audio,
    hudPrefs: {
      minimalHud: false,
      showGridSnap: true,
      showControlsHint: true,
    },
    coins: 180,
    totalEarnedCoins: 0,
    toolTier: 1,
    shippingBin: [],
    artisanJobs: {},
    dailyRequests: generateDailyRequests(1, 'Spring'),
  };
}

export function getTimePeriod(minuteOfDay: number): 'morning' | 'day' | 'evening' | 'night' {
  if (minuteOfDay >= 330 && minuteOfDay < 600) return 'morning';
  if (minuteOfDay >= 600 && minuteOfDay < 1050) return 'day';
  if (minuteOfDay >= 1050 && minuteOfDay < 1230) return 'evening';
  return 'night';
}

export function formatClock(minuteOfDay: number): string {
  const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mins = m % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mins.toString().padStart(2, '0')} ${period}`;
}

export function pickWeatherForSeason(season: Season, roll: number): Weather {
  if (season === 'Spring') {
    if (roll < 0.42) return 'Sunny';
    if (roll < 0.62) return 'Breezy';
    if (roll < 0.8) return 'Rainy';
    if (roll < 0.92) return 'Foggy';
    return 'Cloudy';
  }
  if (season === 'Summer') {
    if (roll < 0.55) return 'Sunny';
    if (roll < 0.72) return 'Breezy';
    if (roll < 0.86) return 'Cloudy';
    if (roll < 0.94) return 'Rainy';
    return 'Stormy';
  }
  if (season === 'Autumn') {
    if (roll < 0.35) return 'Sunny';
    if (roll < 0.6) return 'Breezy';
    if (roll < 0.78) return 'Cloudy';
    if (roll < 0.9) return 'Foggy';
    return 'Rainy';
  }
  // Winter
  if (roll < 0.45) return 'Snowy';
  if (roll < 0.72) return 'Sunny';
  if (roll < 0.88) return 'Cloudy';
  return 'Foggy';
}

export function advanceGameMinutes(
  state: GameSaveData,
  deltaGameMinutes: number,
  weatherRoll = Math.random()
): {
  dayChanged: boolean;
  seasonChanged: boolean;
  harvestReadyCount: number;
} {
  let newMinutes = state.minuteOfDay + deltaGameMinutes;
  let dayChanged = false;
  let seasonChanged = false;

  while (newMinutes >= 1440) {
    newMinutes -= 1440;
    state.day += 1;
    dayChanged = true;

    // 7 days per season for brisk cozy pacing so players enjoy all 4 seasons
    const seasonIndex = Math.floor((state.day - 1) / 7) % SEASONS.length;
    const nextSeason = SEASONS[seasonIndex];
    if (nextSeason !== state.season) {
      state.season = nextSeason;
      seasonChanged = true;
    }
    state.weather = pickWeatherForSeason(state.season, weatherRoll);

    for (const npc of state.npcs) {
      npc.talkedToday = false;
      npc.giftedToday = false;
    }
  }
  state.minuteOfDay = newMinutes;

  // Rain/Storm auto-waters outdoor crops
  const isRaining = state.weather === 'Rainy' || state.weather === 'Stormy';
  let harvestReadyCount = 0;

  for (const crop of state.crops) {
    const def = CROPS[crop.cropId];
    if (!def) continue;
    if (isRaining) crop.watered = true;
    if (crop.stage >= def.growthStages) {
      harvestReadyCount += 1;
      continue;
    }
    const growthMultiplier = crop.watered ? 1.0 : 0.35;
    const seasonBonus = def.seasons.includes(state.season) ? 1.15 : 0.75;
    crop.progressMinutes += deltaGameMinutes * growthMultiplier * seasonBonus;

    while (crop.progressMinutes >= def.minutesPerStage && crop.stage < def.growthStages) {
      crop.progressMinutes -= def.minutesPerStage;
      crop.stage += 1;
      if (dayChanged) crop.watered = isRaining;
    }
    if (crop.stage >= def.growthStages) harvestReadyCount += 1;
  }

  // Advance artisan machines (preserves jars, tea infusers, passive beehives!)
  advanceArtisanJobs(state, deltaGameMinutes);

  // Tick down foraging cooldowns
  for (const key of Object.keys(state.propCooldowns)) {
    state.propCooldowns[key] = Math.max(0, state.propCooldowns[key] - deltaGameMinutes);
    if (state.propCooldowns[key] === 0) delete state.propCooldowns[key];
  }

  // Refresh daily bulletin on day rollover
  if (dayChanged) {
    state.dailyRequests = generateDailyRequests(state.day, state.season);
  }

  return { dayChanged, seasonChanged, harvestReadyCount };
}

export function sleepToNextMorning(state: GameSaveData): {
  newDay: number;
  newSeason: Season;
  summary: DaySummaryReport;
} {
  const minutesUntilMorning =
    state.minuteOfDay < 420 ? 420 - state.minuteOfDay : 1440 - state.minuteOfDay + 420;
  const shipped = settleShippingBin(state);
  const res = advanceGameMinutes(state, minutesUntilMorning, Math.random());
  const cropsWateredBySprinklers = applyMorningSprinklers(state);
  const summary = buildMorningSummary(
    state,
    shipped,
    cropsWateredBySprinklers,
    res.harvestReadyCount
  );
  return { newDay: state.day, newSeason: state.season, summary };
}

// Inventory helpers
export function countItemInInventory(
  inventory: (InventorySlot | null)[],
  itemId: string
): number {
  let total = 0;
  for (const slot of inventory) {
    if (slot && slot.itemId === itemId) total += slot.count;
  }
  return total;
}

export function addItemToInventory(
  inventory: (InventorySlot | null)[],
  itemId: string,
  count: number
): { added: number; remaining: number } {
  const def = ITEMS[itemId];
  if (!def || count <= 0) return { added: 0, remaining: count };

  let remaining = count;
  if (def.stackable) {
    for (let i = 0; i < inventory.length; i++) {
      const slot = inventory[i];
      if (slot && slot.itemId === itemId && slot.count < 99) {
        const space = 99 - slot.count;
        const put = Math.min(space, remaining);
        slot.count += put;
        remaining -= put;
        if (remaining === 0) return { added: count, remaining: 0 };
      }
    }
  }

  for (let i = 0; i < inventory.length; i++) {
    if (inventory[i] === null) {
      const put = def.stackable ? Math.min(99, remaining) : 1;
      inventory[i] = { itemId, count: put };
      remaining -= put;
      if (remaining === 0) return { added: count, remaining: 0 };
    }
  }

  return { added: count - remaining, remaining };
}

export function removeItemFromInventory(
  inventory: (InventorySlot | null)[],
  itemId: string,
  count: number
): boolean {
  if (countItemInInventory(inventory, itemId) < count) return false;
  let remaining = count;
  for (let i = inventory.length - 1; i >= 0; i--) {
    const slot = inventory[i];
    if (slot && slot.itemId === itemId) {
      const take = Math.min(slot.count, remaining);
      slot.count -= take;
      remaining -= take;
      if (slot.count <= 0) inventory[i] = null;
      if (remaining === 0) return true;
    }
  }
  return true;
}

export function swapInventorySlots(
  inventory: (InventorySlot | null)[],
  fromIdx: number,
  toIdx: number
): void {
  if (fromIdx === toIdx) return;
  if (fromIdx < 0 || toIdx < 0 || fromIdx >= inventory.length || toIdx >= inventory.length) return;
  const a = inventory[fromIdx];
  const b = inventory[toIdx];
  if (a && b && a.itemId === b.itemId && ITEMS[a.itemId]?.stackable) {
    const space = 99 - b.count;
    const move = Math.min(space, a.count);
    b.count += move;
    a.count -= move;
    if (a.count <= 0) inventory[fromIdx] = null;
  } else {
    inventory[fromIdx] = b;
    inventory[toIdx] = a;
  }
}

// Gardening actions
export function tillTile(
  state: GameSaveData,
  map: WorldMapData,
  tx: number,
  ty: number
): { ok: boolean; message: string } {
  if (state.playerPos.scene !== 'world') return { ok: false, message: 'Can only till soil outdoors.' };
  if (tx <= 1 || ty <= 1 || tx >= map.width - 1 || ty >= map.height - 1) {
    return { ok: false, message: 'Cannot till the valley edge.' };
  }
  const key = `${tx},${ty}`;
  const current = state.tileOverrides[key] ?? map.tiles[ty][tx];
  if (
    current === 'soil' ||
    current === 'grass' ||
    current === 'meadow_grass' ||
    current === 'forest_moss' ||
    current === 'autumn_grass'
  ) {
    state.tileOverrides[key] = 'tilled_soil';
    return { ok: true, message: 'Soil prepared for planting!' };
  }
  if (current === 'tilled_soil') return { ok: false, message: 'Already tilled.' };
  return { ok: false, message: 'Cannot till this terrain.' };
}

export function plantCrop(
  state: GameSaveData,
  map: WorldMapData,
  tx: number,
  ty: number,
  seedItemId: string,
  rareRoll = Math.random()
): { ok: boolean; message: string } {
  if (state.playerPos.scene !== 'world') return { ok: false, message: 'Plant seeds outdoors!' };
  const item = ITEMS[seedItemId];
  if (!item || !item.cropId) return { ok: false, message: 'Select a seed packet first.' };
  const cropDef = CROPS[item.cropId];
  const key = `${tx},${ty}`;
  const tile = state.tileOverrides[key] ?? map.tiles[ty]?.[tx];
  if (tile !== 'tilled_soil' && tile !== 'soil') {
    return { ok: false, message: 'Use the Garden Trowel to till soil first.' };
  }
  if (state.crops.some((c) => c.key === key)) {
    return { ok: false, message: 'Something is already growing here.' };
  }
  if (!removeItemFromInventory(state.inventory, seedItemId, 1)) {
    return { ok: false, message: 'Out of seeds.' };
  }
  state.tileOverrides[key] = 'tilled_soil';
  state.crops.push({
    key,
    x: tx,
    y: ty,
    cropId: cropDef.id,
    stage: 0,
    progressMinutes: 0,
    watered: state.weather === 'Rainy' || state.weather === 'Stormy',
    rare: rareRoll < cropDef.rareVariantChance,
    plantedDay: state.day,
  });
  addProgressionXp(state, 'gardener', 6);
  return { ok: true, message: `Planted ${cropDef.name}!` };
}

export function waterCropAt(
  state: GameSaveData,
  tx: number,
  ty: number
): { ok: boolean; message: string } {
  const key = `${tx},${ty}`;
  const crop = state.crops.find((c) => c.key === key);
  if (!crop) return { ok: false, message: 'No planted crop here to water.' };
  if (crop.watered) return { ok: true, message: 'Already freshly watered!' };
  crop.watered = true;
  addProgressionXp(state, 'gardener', 3);
  return { ok: true, message: 'Watered! It sparkles happily.' };
}

export function harvestCropAt(
  state: GameSaveData,
  tx: number,
  ty: number
): { ok: boolean; harvestedItemId?: string; rare?: boolean; message: string } {
  const key = `${tx},${ty}`;
  const idx = state.crops.findIndex((c) => c.key === key);
  if (idx === -1) return { ok: false, message: 'Nothing to harvest here.' };
  const crop = state.crops[idx];
  const def = CROPS[crop.cropId];
  if (!def || crop.stage < def.growthStages) {
    return { ok: false, message: `${def?.name ?? 'Plant'} is still growing (${crop.stage + 1}/${def?.growthStages ?? 4}).` };
  }

  const rewardId = crop.rare && def.rareItemId ? def.rareItemId : def.harvestItemId;
  addItemToInventory(state.inventory, rewardId, crop.rare ? 2 : 1);
  // Bonus seed drop!
  addItemToInventory(state.inventory, def.seedId, 1);

  // Quality star harvest bonus coins based on Gardener skill & rarity!
  const gardenerLevel = getLevelFromXp(state.progression.gardener).level;
  const qualityBonus = crop.rare ? 18 : gardenerLevel >= 3 ? 10 : gardenerLevel >= 2 ? 5 : 0;
  if (qualityBonus > 0) {
    state.coins += qualityBonus;
    state.totalEarnedCoins += qualityBonus;
  }

  state.crops.splice(idx, 1);
  addProgressionXp(state, 'gardener', crop.rare ? 22 : 12);

  if (!state.memories.some((m) => m.id === 'mem_first_harvest')) {
    state.memories.push({
      id: 'mem_first_harvest',
      title: 'First Valley Harvest',
      description: `Harvested your first ripe ${ITEMS[rewardId]?.name ?? def.name} from the garden.`,
      day: state.day,
      season: state.season,
      emoji: ITEMS[rewardId]?.emoji ?? '🌱',
    });
  }

  return {
    ok: true,
    harvestedItemId: rewardId,
    rare: crop.rare,
    message: crop.rare
      ? `🌟 Rare bloom! Harvested ${ITEMS[rewardId]?.name ?? def.name} + seed (+${qualityBonus} 🪙)!`
      : qualityBonus > 0
      ? `⭐ Harvested ${ITEMS[rewardId]?.name ?? def.name} (+${qualityBonus} 🪙 quality bonus)!`
      : `Harvested ${ITEMS[rewardId]?.name ?? def.name}!`,
  };
}

// Crafting & Cooking
export function canCraftRecipe(inventory: (InventorySlot | null)[], recipeId: string): boolean {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  return recipe.ingredients.every((ing) => countItemInInventory(inventory, ing.itemId) >= ing.count);
}

export function craftRecipe(
  state: GameSaveData,
  recipeId: string
): { ok: boolean; message: string } {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, message: 'Unknown recipe.' };
  if (!canCraftRecipe(state.inventory, recipeId)) {
    return { ok: false, message: 'Missing required ingredients.' };
  }
  for (const ing of recipe.ingredients) {
    removeItemFromInventory(state.inventory, ing.itemId, ing.count);
  }
  addItemToInventory(state.inventory, recipe.resultItemId, recipe.resultCount);
  if (recipe.station === 'kitchen' && !state.cookedRecipes.includes(recipe.id)) {
    state.cookedRecipes.push(recipe.id);
  }
  addProgressionXp(state, 'crafter', 18);
  const item = ITEMS[recipe.resultItemId];
  return {
    ok: true,
    message: `${recipe.station === 'kitchen' ? 'Cooked' : 'Crafted'} ${recipe.resultCount}x ${item?.name ?? recipe.resultItemId}!`,
  };
}

// World Editor & Furniture Placement
export function applyWorldEdit(
  state: GameSaveData,
  map: WorldMapData,
  tx: number,
  ty: number,
  nextTile: TerrainTileType
): WorldEditAction | null {
  if (state.playerPos.scene !== 'world') return null;
  if (tx <= 1 || ty <= 1 || tx >= map.width - 1 || ty >= map.height - 1) return null;
  // Don't overwrite buildings
  for (const b of map.buildings) {
    if (tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) return null;
  }
  const key = `${tx},${ty}`;
  const prevTile = state.tileOverrides[key] ?? map.tiles[ty][tx];
  if (prevTile === nextTile) return null;

  state.tileOverrides[key] = nextTile;
  // If replacing tilled soil with water/stone, remove crop safely and refund seed
  if (nextTile !== 'tilled_soil' && nextTile !== 'soil') {
    const cropIdx = state.crops.findIndex((c) => c.key === key);
    if (cropIdx !== -1) {
      const crop = state.crops[cropIdx];
      const def = CROPS[crop.cropId];
      if (def) addItemToInventory(state.inventory, def.seedId, 1);
      state.crops.splice(cropIdx, 1);
    }
  }
  addProgressionXp(state, 'crafter', 2);
  return { x: tx, y: ty, prevTile, nextTile };
}

export function revertWorldEdit(state: GameSaveData, action: WorldEditAction): void {
  const key = `${action.x},${action.y}`;
  state.tileOverrides[key] = action.prevTile;
}

export function canPlaceFurnitureAt(
  state: GameSaveData,
  map: WorldMapData,
  furnitureId: string,
  scene: 'world' | 'cottage',
  tx: number,
  ty: number,
  rotation: 0 | 1 | 2 | 3,
  ignoreUid?: string
): { ok: boolean; reason?: string } {
  const def = FURNITURE[furnitureId];
  if (!def) return { ok: false, reason: 'Unknown furniture' };
  if (def.indoorOnly && scene !== 'cottage') return { ok: false, reason: 'Indoors only' };
  if (def.outdoorOnly && scene !== 'world') return { ok: false, reason: 'Outdoors only' };

  const w = rotation % 2 === 1 && def.rotatable ? def.height : def.width;
  const h = rotation % 2 === 1 && def.rotatable ? def.width : def.height;

  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const x = tx + dx;
      const y = ty + dy;
      const walkable =
        scene === 'cottage'
          ? isWalkableCottageTile(x, y)
          : isWalkableWorldTile(map, state.tileOverrides, x, y);
      if (!walkable) return { ok: false, reason: 'Blocked terrain' };

      // Keep doorway clear
      if (scene === 'cottage' && (x === 7 || x === 8) && y >= COTTAGE_HEIGHT - 3) {
        return { ok: false, reason: 'Keep cottage doorway clear' };
      }
      if (scene === 'world' && Math.hypot(x - map.cottageDoorWorld.x, y - map.cottageDoorWorld.y) < 1.5) {
        return { ok: false, reason: 'Keep cottage entrance clear' };
      }

      if (def.solid) {
        for (const other of state.placedFurniture) {
          if (other.scene !== scene || other.uid === ignoreUid) continue;
          const oDef = FURNITURE[other.furnitureId];
          if (!oDef || !oDef.solid) continue;
          const ow = other.rotation % 2 === 1 && oDef.rotatable ? oDef.height : oDef.width;
          const oh = other.rotation % 2 === 1 && oDef.rotatable ? oDef.width : oDef.height;
          if (x >= other.x && x < other.x + ow && y >= other.y && y < other.y + oh) {
            return { ok: false, reason: 'Space occupied' };
          }
        }
      }
    }
  }
  return { ok: true };
}

export function placeFurnitureFromInventory(
  state: GameSaveData,
  map: WorldMapData,
  itemId: string,
  tx: number,
  ty: number,
  rotation: 0 | 1 | 2 | 3
): { ok: boolean; message: string; placed?: PlacedFurniture } {
  const item = ITEMS[itemId];
  if (!item?.furnitureId) return { ok: false, message: 'Not a placeable item.' };
  const scene = state.playerPos.scene;
  const check = canPlaceFurnitureAt(state, map, item.furnitureId, scene, tx, ty, rotation);
  if (!check.ok) return { ok: false, message: check.reason ?? 'Cannot place here.' };

  if (!removeItemFromInventory(state.inventory, itemId, 1)) {
    return { ok: false, message: 'Item missing from backpack.' };
  }

  const placed: PlacedFurniture = {
    uid: `furn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    furnitureId: item.furnitureId,
    scene,
    x: tx,
    y: ty,
    rotation,
  };
  state.placedFurniture.push(placed);
  addProgressionXp(state, 'crafter', 10);
  return { ok: true, message: `Placed ${item.name}!`, placed };
}

export function pickupFurniture(state: GameSaveData, uid: string): { ok: boolean; message: string } {
  const idx = state.placedFurniture.findIndex((f) => f.uid === uid);
  if (idx === -1) return { ok: false, message: 'Not found.' };
  const placed = state.placedFurniture[idx];
  const matchingItem = Object.values(ITEMS).find((it) => it.furnitureId === placed.furnitureId);
  if (!matchingItem) {
    return { ok: false, message: 'Core cottage fixture cannot be removed.' };
  }
  state.placedFurniture.splice(idx, 1);
  addItemToInventory(state.inventory, matchingItem.id, 1);
  return { ok: true, message: `Picked up ${matchingItem.name}.` };
}

// Dynamic Ecosystem Engine
export function computeEcosystemMetrics(
  state: GameSaveData,
  map: WorldMapData
): EcosystemMetrics {
  let flowerDensity = 0;
  let waterPresence = 0;
  let lanternGlow = 0;
  let treeCanopy = 0;

  // Count player-grown flowers
  for (const crop of state.crops) {
    const def = CROPS[crop.cropId];
    if (def?.isFlower && crop.stage >= 2) flowerDensity += 4;
    if (def?.glowsAtNight && crop.stage >= 2) lanternGlow += 3;
  }

  // Count placed ecosystem furniture
  for (const furn of state.placedFurniture) {
    const def = FURNITURE[furn.furnitureId];
    if (!def) continue;
    if (def.ecosystemTag === 'flower') flowerDensity += 5;
    if (def.ecosystemTag === 'lantern') lanternGlow += 6;
    if (def.ecosystemTag === 'birdhouse') treeCanopy += 5;
  }

  // Count player-painted ponds/flowers/grass
  for (const tile of Object.values(state.tileOverrides)) {
    if (tile === 'water' || tile === 'shallow_water') waterPresence += 3;
    else if (tile === 'meadow_grass') flowerDensity += 1;
  }

  // Base natural world props
  for (const p of map.props) {
    if (p.kind.startsWith('tree_')) treeCanopy += 0.2;
    if (p.kind === 'wildflower') flowerDensity += 0.3;
  }

  const restorationCount = Object.values(state.restorations).filter(Boolean).length;
  const wildlifeDiversity = state.discoveredSpecies.length;

  const harmonyRaw =
    20 +
    Math.min(25, restorationCount * 5) +
    Math.min(20, flowerDensity * 0.5) +
    Math.min(15, wildlifeDiversity * 1.5) +
    Math.min(10, waterPresence * 0.4) +
    Math.min(10, lanternGlow * 0.5);

  return {
    flowerDensity: Math.round(flowerDensity),
    waterPresence: Math.round(waterPresence),
    treeCanopy: Math.round(treeCanopy),
    lanternGlow: Math.round(lanternGlow),
    restorationCount,
    wildlifeDiversity,
    valleyHarmonyScore: Math.min(100, Math.round(harmonyRaw)),
  };
}

export function getEligibleSpeciesForRegionAndTime(
  state: GameSaveData,
  region: RegionId,
  metrics: EcosystemMetrics
): string[] {
  const period = getTimePeriod(state.minuteOfDay);
  const eligible: string[] = [];

  for (const sp of Object.values(SPECIES)) {
    if (!sp.regions.includes(region)) continue;
    if (!sp.activeTimes.includes(period)) continue;
    if (sp.preferredWeather && sp.preferredWeather.length > 0 && state.weather === 'Snowy' && !sp.preferredWeather.includes('Snowy')) {
      continue;
    }
    if (sp.ecosystemRequirement === 'restored' && metrics.restorationCount < 1) continue;
    if (sp.ecosystemRequirement === 'night_glow' && period !== 'evening' && period !== 'night') continue;
    if (sp.ecosystemRequirement === 'flowers' && metrics.flowerDensity < 5 && region !== 'sunpetal') continue;
    eligible.push(sp.id);
  }
  return eligible;
}

// Restoration & Quests
export function canRestoreSite(state: GameSaveData, siteId: string): boolean {
  if (state.restorations[siteId]) return false;
  const site = RESTORATION_SITES.find((s) => s.id === siteId);
  if (!site) return false;
  return site.requirements.every((req) => countItemInInventory(state.inventory, req.itemId) >= req.count);
}

export function completeRestorationSite(
  state: GameSaveData,
  siteId: string
): { ok: boolean; message: string } {
  const site = RESTORATION_SITES.find((s) => s.id === siteId);
  if (!site) return { ok: false, message: 'Site not found.' };
  if (state.restorations[siteId]) return { ok: false, message: 'Already restored!' };
  if (!canRestoreSite(state, siteId)) return { ok: false, message: 'Gather the required materials first.' };

  for (const req of site.requirements) {
    removeItemFromInventory(state.inventory, req.itemId, req.count);
  }
  state.restorations[siteId] = true;
  addProgressionXp(state, 'community', 50);

  // Advance restore quests
  for (const qp of state.quests) {
    const q = QUESTS.find((qd) => qd.id === qp.questId);
    if (q?.type === 'restore' && qp.status === 'active') {
      qp.progress = Object.values(state.restorations).filter(Boolean).length;
    }
  }

  state.memories.push({
    id: `mem_${siteId}`,
    title: `Restored ${site.name}`,
    description: site.rewardText,
    day: state.day,
    season: state.season,
    emoji: '🌸',
  });

  return { ok: true, message: site.rewardText };
}

export function addProgressionXp(
  state: GameSaveData,
  category: ProgressionCategory,
  amount: number
): void {
  state.progression[category] = (state.progression[category] ?? 0) + amount;
}

export function getLevelFromXp(xp: number): { level: number; current: number; next: number } {
  let level = 1;
  let threshold = 50;
  let remaining = xp;
  while (remaining >= threshold) {
    remaining -= threshold;
    level += 1;
    threshold = Math.round(threshold * 1.45);
  }
  return { level, current: remaining, next: threshold };
}

export function getFacingOffset(facing: Direction): { dx: number; dy: number } {
  if (facing === 'up') return { dx: 0, dy: -1 };
  if (facing === 'down') return { dx: 0, dy: 1 };
  if (facing === 'left') return { dx: -1, dy: 0 };
  return { dx: 1, dy: 0 };
}

// Persistence helpers
export function serializeSaveData(state: GameSaveData): string {
  state.savedAt = new Date().toISOString();
  return JSON.stringify(state);
}

export function deserializeSaveData(raw: string): GameSaveData | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GameSaveData>;
    if (!parsed || typeof parsed !== 'object' || !parsed.playerPos || !Array.isArray(parsed.inventory)) {
      return null;
    }
    const base = createInitialSaveData();
    return {
      ...base,
      ...parsed,
      appearance: { ...base.appearance, ...(parsed.appearance ?? {}) },
      houseStyle: { ...base.houseStyle, ...(parsed.houseStyle ?? {}) },
      progression: { ...base.progression, ...(parsed.progression ?? {}) },
      audio: { ...base.audio, ...(parsed.audio ?? {}) },
      hudPrefs: { ...base.hudPrefs, ...(parsed.hudPrefs ?? {}) },
      restorations: { ...base.restorations, ...(parsed.restorations ?? {}) },
      landmarks: { ...base.landmarks, ...(parsed.landmarks ?? {}) },
      coins: typeof parsed.coins === 'number' ? parsed.coins : base.coins,
      totalEarnedCoins:
        typeof parsed.totalEarnedCoins === 'number' ? parsed.totalEarnedCoins : base.totalEarnedCoins,
      toolTier: parsed.toolTier === 2 || parsed.toolTier === 3 ? parsed.toolTier : 1,
      shippingBin: Array.isArray(parsed.shippingBin) ? parsed.shippingBin : [],
      artisanJobs: parsed.artisanJobs && typeof parsed.artisanJobs === 'object' ? parsed.artisanJobs : {},
      dailyRequests:
        Array.isArray(parsed.dailyRequests) && parsed.dailyRequests.length > 0
          ? parsed.dailyRequests
          : generateDailyRequests(parsed.day ?? 1, parsed.season ?? 'Spring'),
    };
  } catch {
    return null;
  }
}

export function saveGameToLocalStorage(state: GameSaveData): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(SAVE_STORAGE_KEY, serializeSaveData(state));
    return true;
  } catch {
    return false;
  }
}

export function loadGameFromLocalStorage(): GameSaveData | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    return deserializeSaveData(raw);
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getRegionName(x: number, y: number): string {
  const reg = getRegionAt(x, y);
  return reg;
}
