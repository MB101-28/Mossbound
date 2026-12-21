import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSaveData, addItemToInventory } from './simulation';
import {
  advanceArtisanJobs,
  applyMorningSprinklers,
  buyMarketItem,
  generateDailyRequests,
  getFestivalForDay,
  getItemSellValue,
  settleShippingBin,
  shipItemFromInventory,
  upgradePlayerTools,
} from './economy';

test('shipping bin accepts crops, rejects tools, and settles coins with category breakdown', () => {
  const save = createInitialSaveData();
  const initialCoins = save.coins;
  // Slot 0 is tool_hoe (cannot ship)
  const toolAttempt = shipItemFromInventory(save, 0, 1);
  assert.equal(toolAttempt.ok, false);

  // Add 3 strawberries and ship them
  addItemToInventory(save.inventory, 'crop_strawberry', 3);
  const idx = save.inventory.findIndex((s) => s?.itemId === 'crop_strawberry');
  assert.ok(idx >= 0);

  const shipRes = shipItemFromInventory(save, idx, 3);
  assert.equal(shipRes.ok, true);
  assert.equal(shipRes.valueAdded, getItemSellValue('crop_strawberry') * 3);

  const settled = settleShippingBin(save);
  assert.equal(settled.shippedCount, 3);
  assert.equal(settled.shippedEarnings, shipRes.valueAdded);
  assert.equal(save.coins, initialCoins + shipRes.valueAdded);
  assert.equal(save.shippingBin.length, 0);
  assert.equal(settled.shippedBreakdown.length, 1);
});

test('quality multipliers increase crop sell value accurately', () => {
  const base = getItemSellValue('crop_strawberry', 0);
  const silver = getItemSellValue('crop_strawberry', 1);
  const gold = getItemSellValue('crop_strawberry', 2);
  assert.ok(silver > base);
  assert.ok(gold > silver);
});

test('market purchases deduct coins and tool upgrades progress tier cleanly', () => {
  const save = createInitialSaveData();
  save.coins = 500;
  const bought = buyMarketItem(save, 'furn_sprinkler', addItemToInventory);
  assert.equal(bought.ok, true);
  assert.ok(save.coins < 500);

  assert.equal(save.toolTier, 1);
  const up1 = upgradePlayerTools(save);
  assert.equal(up1.ok, true);
  assert.equal(save.toolTier, 2);

  save.coins = 600;
  const up2 = upgradePlayerTools(save);
  assert.equal(up2.ok, true);
  assert.equal(save.toolTier, 3);

  const up3 = upgradePlayerTools(save);
  assert.equal(up3.ok, false);
});

test('morning sprinklers auto-water 3x3 surrounding crops and beehives passively produce honey', () => {
  const save = createInitialSaveData();
  save.crops = [
    { key: '20,24', x: 20, y: 24, cropId: 'strawberry', stage: 0, progressMinutes: 0, watered: false, rare: false, plantedDay: 1 },
    { key: '21,25', x: 21, y: 25, cropId: 'carrot', stage: 0, progressMinutes: 0, watered: false, rare: false, plantedDay: 1 },
    { key: '28,28', x: 28, y: 28, cropId: 'carrot', stage: 0, progressMinutes: 0, watered: false, rare: false, plantedDay: 1 },
  ];
  save.placedFurniture = [
    { uid: 'spr_1', furnitureId: 'sprinkler', scene: 'world', x: 20, y: 25, rotation: 0 },
    { uid: 'hive_1', furnitureId: 'beehive', scene: 'world', x: 21, y: 24, rotation: 0 },
  ];

  const watered = applyMorningSprinklers(save);
  assert.equal(watered, 2);
  assert.equal(save.crops[0].watered, true);
  assert.equal(save.crops[1].watered, true);
  assert.equal(save.crops[2].watered, false);

  advanceArtisanJobs(save, 20);
  assert.ok(save.artisanJobs['hive_1']);
  assert.equal(save.artisanJobs['hive_1'].ready, false);

  const ready = advanceArtisanJobs(save, 300);
  assert.equal(ready, 1);
  assert.equal(save.artisanJobs['hive_1'].ready, true);
});

test('seasonal festivals trigger on day 7 and daily requests generate valid rewards', () => {
  assert.equal(getFestivalForDay('Spring', 7)?.name, 'Blossom Lantern Festival');
  assert.equal(getFestivalForDay('Winter', 14)?.name, 'Starlight Snow Festival');
  assert.equal(getFestivalForDay('Summer', 3), null);

  const reqs = generateDailyRequests(1, 'Spring');
  assert.equal(reqs.length, 2);
  assert.ok(reqs[0].rewardCoins > 20);
});
