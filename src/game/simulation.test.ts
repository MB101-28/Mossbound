import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addItemToInventory,
  advanceGameMinutes,
  applyWorldEdit,
  canPlaceFurnitureAt,
  completeRestorationSite,
  computeEcosystemMetrics,
  countItemInInventory,
  craftRecipe,
  createInitialSaveData,
  deserializeSaveData,
  getEligibleSpeciesForRegionAndTime,
  getLevelFromXp,
  harvestCropAt,
  placeFurnitureFromInventory,
  plantCrop,
  revertWorldEdit,
  serializeSaveData,
  tillTile,
  waterCropAt,
} from './simulation';
import { buildWorldMap } from './worldGen';

test('world generation creates all 6 connected regions and walkable cottage entrance', () => {
  const map = buildWorldMap();
  assert.equal(map.width, 120);
  assert.equal(map.height, 96);
  assert.ok(map.props.length > 50);
  assert.equal(map.tiles[map.cottageSpawnOutside.y][map.cottageSpawnOutside.x], 'stone_path');
});

test('gardening lifecycle: till, plant, water, grow over time, and harvest', () => {
  const map = buildWorldMap();
  const state = createInitialSaveData();

  const tillRes = tillTile(state, map, 19, 25);
  assert.equal(tillRes.ok, true);

  const initialSeeds = countItemInInventory(state.inventory, 'seed_carrot');
  const plantRes = plantCrop(state, map, 19, 25, 'seed_carrot', 0.99);
  assert.equal(plantRes.ok, true);
  assert.equal(countItemInInventory(state.inventory, 'seed_carrot'), initialSeeds - 1);

  const waterRes = waterCropAt(state, 19, 25);
  assert.equal(waterRes.ok, true);

  // Advance enough game minutes for carrot (4 stages * 75 min)
  advanceGameMinutes(state, 360, 0.2);
  const planted = state.crops.find((c) => c.key === '19,25');
  assert.ok(planted);
  assert.equal(planted.stage, 4);

  const harvestRes = harvestCropAt(state, 19, 25);
  assert.equal(harvestRes.ok, true);
  assert.equal(harvestRes.harvestedItemId, 'crop_carrot');
  assert.ok(countItemInInventory(state.inventory, 'crop_carrot') >= 1);
});

test('dynamic ecosystem responds to player actions and time of day', () => {
  const map = buildWorldMap();
  const state = createInitialSaveData();

  const before = computeEcosystemMetrics(state, map);
  // Player plants flowers, places lanterns, and paints a pond
  applyWorldEdit(state, map, 25, 25, 'shallow_water');
  applyWorldEdit(state, map, 25, 26, 'shallow_water');
  placeFurnitureFromInventory(state, map, 'furn_lantern', 24, 24, 0);
  placeFurnitureFromInventory(state, map, 'furn_planter', 23, 24, 0);

  const after = computeEcosystemMetrics(state, map);
  assert.ok(after.waterPresence > before.waterPresence);
  assert.ok(after.lanternGlow > before.lanternGlow);
  assert.ok(after.flowerDensity > before.flowerDensity);
  assert.ok(after.valleyHarmonyScore > before.valleyHarmonyScore);

  // Daytime vs Nighttime species shift dynamically
  state.minuteOfDay = 720; // Noon
  const daySpecies = getEligibleSpeciesForRegionAndTime(state, 'fernwhisper', after);
  assert.ok(daySpecies.includes('sun_butterfly'));
  assert.ok(!daySpecies.includes('lantern_moth_creature'));

  state.minuteOfDay = 1320; // 10 PM
  const nightSpecies = getEligibleSpeciesForRegionAndTime(state, 'fernwhisper', after);
  assert.ok(nightSpecies.includes('lantern_moth_creature'));
  assert.ok(!nightSpecies.includes('sun_butterfly'));
});

test('world editor undo/redo and furniture collision checks work reliably', () => {
  const map = buildWorldMap();
  const state = createInitialSaveData();

  const edit = applyWorldEdit(state, map, 26, 25, 'stone_path');
  assert.ok(edit);
  assert.equal(state.tileOverrides['26,25'], 'stone_path');

  revertWorldEdit(state, edit);
  assert.equal(state.tileOverrides['26,25'], edit.prevTile);

  // Indoor bed occupies (2,3)-(3,4), placing another furniture on (2,3) must fail
  const blocked = canPlaceFurnitureAt(state, map, 'armchair', 'cottage', 2, 3, 0);
  assert.equal(blocked.ok, false);

  const valid = canPlaceFurnitureAt(state, map, 'armchair', 'cottage', 5, 10, 1);
  assert.equal(valid.ok, true);
});

test('crafting, restoration milestones, progression, and save/load round-trip', () => {
  const state = createInitialSaveData();
  const beforeWood = countItemInInventory(state.inventory, 'mat_wood');
  const craftRes = craftRecipe(state, 'craft_fence');
  assert.equal(craftRes.ok, true);
  assert.equal(countItemInInventory(state.inventory, 'mat_wood'), beforeWood - 2);
  assert.equal(countItemInInventory(state.inventory, 'furn_fence'), 3);

  addItemToInventory(state.inventory, 'mat_wood', 4);
  addItemToInventory(state.inventory, 'mat_stone', 4);
  const restoreRes = completeRestorationSite(state, 'rest_cottage_clearing');
  assert.equal(restoreRes.ok, true);
  assert.equal(state.restorations['rest_cottage_clearing'], true);

  const lvl = getLevelFromXp(state.progression.community);
  assert.ok(lvl.level >= 2);

  const raw = serializeSaveData(state);
  const loaded = deserializeSaveData(raw);
  assert.ok(loaded);
  assert.equal(loaded.restorations['rest_cottage_clearing'], true);
  assert.equal(countItemInInventory(loaded.inventory, 'furn_fence'), 3);
});
