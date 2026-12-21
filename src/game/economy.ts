import { ITEMS, MARKET_CATALOG, NPCS, SEASON_FESTIVALS, TOOL_UPGRADE_COST } from './data';
import {
  ArtisanJob,
  DailyRequest,
  DaySummaryReport,
  FestivalDef,
  GameSaveData,
  Season,
  Weather,
} from './types';

export function getQualityMultiplier(quality?: 0 | 1 | 2): number {
  if (quality === 2) return 1.5;
  if (quality === 1) return 1.25;
  return 1.0;
}

export function getItemSellValue(itemId: string, quality?: 0 | 1 | 2): number {
  const def = ITEMS[itemId];
  if (!def || def.value <= 0 || def.category === 'tool') return 0;
  return Math.max(1, Math.round(def.value * getQualityMultiplier(quality)));
}

export function isItemShippable(itemId: string): boolean {
  const def = ITEMS[itemId];
  return !!def && def.category !== 'tool' && def.value > 0;
}

export function getFestivalForDay(season: Season, day: number): FestivalDef | null {
  const dayOfSeason = ((day - 1) % 7) + 1;
  return (
    SEASON_FESTIVALS.find((f) => f.season === season && f.dayOfSeason === dayOfSeason) ?? null
  );
}

export function getDaysUntilFestival(day: number): number {
  const dayOfSeason = ((day - 1) % 7) + 1;
  return Math.max(0, 7 - dayOfSeason);
}

export function getDailyFortune(day: number): string {
  const notes = [
    'Spirits hum warmly—rare golden harvests feel close today! ✨',
    'A gentle breeze favors curious anglers by Moonmilk Lake. 🎣',
    'Sunlight lingers on the meadows; bees and flowers thrive! 🌻',
    'Cozy hearth luck! Neighbors especially adore homemade gifts today. 💝',
    'Shimmering dew blesses every watered seed before dusk. 💧',
    'Starlight whispers of hidden curios beneath woodland paths. 🌟',
  ];
  return notes[((day * 7 + 3) % notes.length + notes.length) % notes.length];
}

export function generateDailyRequests(day: number, season: Season): DailyRequest[] {
  const pool: { itemId: string; count: number; title: string; bonus: number }[] =
    season === 'Winter'
      ? [
          { itemId: 'forage_mushroom', count: 2, title: 'Warm Glowcap Broth', bonus: 42 },
          { itemId: 'crop_carrot', count: 2, title: 'Snow Bunny Treats', bonus: 38 },
          { itemId: 'artisan_tea', count: 1, title: 'Evening Fireside Tea', bonus: 55 },
          { itemId: 'mat_wood', count: 4, title: 'Extra Hearth Kindling', bonus: 36 },
        ]
      : season === 'Autumn'
      ? [
          { itemId: 'crop_pumpkin', count: 1, title: 'Harvest Feast Lantern', bonus: 48 },
          { itemId: 'forage_apple', count: 2, title: 'Spiced Cider Pressing', bonus: 42 },
          { itemId: 'artisan_jam', count: 1, title: 'Market Jam Sampling', bonus: 60 },
          { itemId: 'crop_potato', count: 2, title: 'Cozy Stew Staples', bonus: 35 },
        ]
      : [
          { itemId: 'crop_strawberry', count: 2, title: 'Fresh Morning Tart', bonus: 40 },
          { itemId: 'crop_sunflower', count: 1, title: 'Sunpetal Bouquet', bonus: 42 },
          { itemId: 'forage_honey', count: 1, title: 'Sweet Tea Drizzle', bonus: 48 },
          { itemId: 'crop_lavender', count: 1, title: 'Sleepy Sachet Bundle', bonus: 42 },
        ];

  const picked = [pool[day % pool.length], pool[(day + 2) % pool.length]];
  return picked.map((entry, idx) => {
    const npc = NPCS[(day + idx * 2) % NPCS.length];
    return {
      id: `req_d${day}_${idx}`,
      npcId: npc.id,
      title: entry.title,
      itemId: entry.itemId,
      count: entry.count,
      rewardCoins: Math.max(25, getItemSellValue(entry.itemId) * entry.count + entry.bonus),
      completed: false,
    };
  });
}

export function shipItemFromInventory(
  state: GameSaveData,
  slotIndex: number,
  amount = 1
): { ok: boolean; message: string; valueAdded: number } {
  const slot = state.inventory[slotIndex];
  if (!slot) return { ok: false, message: 'Select an item to ship.', valueAdded: 0 };
  if (!isItemShippable(slot.itemId)) {
    return { ok: false, message: 'Keep your trusty tools with you!', valueAdded: 0 };
  }
  const shipCount = Math.min(slot.count, Math.max(1, amount));
  const unitValue = getItemSellValue(slot.itemId, slot.quality);
  const existing = state.shippingBin.find(
    (s) => s.itemId === slot.itemId && s.unitValue === unitValue
  );
  if (existing) {
    existing.count += shipCount;
  } else {
    state.shippingBin.push({ itemId: slot.itemId, count: shipCount, unitValue });
  }
  slot.count -= shipCount;
  if (slot.count <= 0) state.inventory[slotIndex] = null;

  const def = ITEMS[slot.itemId];
  return {
    ok: true,
    message: `📦 Shipped ${shipCount}× ${def?.name ?? 'Item'} (+${shipCount * unitValue} 🪙 tonight)`,
    valueAdded: shipCount * unitValue,
  };
}

export function settleShippingBin(state: GameSaveData): {
  shippedCount: number;
  shippedEarnings: number;
  shippedBreakdown: { category: string; amount: number; count: number }[];
} {
  let shippedCount = 0;
  let shippedEarnings = 0;
  const catMap: Record<string, { amount: number; count: number }> = {};

  for (const entry of state.shippingBin) {
    const lineTotal = entry.count * entry.unitValue;
    shippedCount += entry.count;
    shippedEarnings += lineTotal;
    const cat = ITEMS[entry.itemId]?.category ?? 'forage';
    const label =
      cat === 'crop'
        ? '🌾 Crops & Blooms'
        : cat === 'fish'
        ? '🐟 Valley Fish'
        : cat === 'meal'
        ? '🍯 Artisan & Meals'
        : cat === 'forage'
        ? '🍄 Forage'
        : '✨ Treasures';
    if (!catMap[label]) catMap[label] = { amount: 0, count: 0 };
    catMap[label].amount += lineTotal;
    catMap[label].count += entry.count;
  }

  state.coins += shippedEarnings;
  state.totalEarnedCoins += shippedEarnings;
  state.shippingBin = [];

  const shippedBreakdown = Object.entries(catMap).map(([category, v]) => ({
    category,
    amount: v.amount,
    count: v.count,
  }));
  return { shippedCount, shippedEarnings, shippedBreakdown };
}

export function buyMarketItem(
  state: GameSaveData,
  itemId: string,
  addItem: (
    inv: GameSaveData['inventory'],
    id: string,
    count: number
  ) => { added: number; remaining: number }
): { ok: boolean; message: string } {
  const listing = MARKET_CATALOG.find((m) => m.itemId === itemId);
  if (!listing) return { ok: false, message: 'Item not available in market.' };
  if (state.coins < listing.price) {
    return { ok: false, message: `Need ${listing.price} 🪙 (you have ${state.coins} 🪙).` };
  }
  const res = addItem(state.inventory, itemId, 1);
  if (res.added <= 0) return { ok: false, message: 'Backpack is full!' };
  state.coins -= listing.price;
  const def = ITEMS[itemId];
  return { ok: true, message: `🛍️ Bought ${def?.name ?? itemId} for ${listing.price} 🪙!` };
}

export function upgradePlayerTools(state: GameSaveData): { ok: boolean; message: string } {
  const info = TOOL_UPGRADE_COST[state.toolTier];
  if (!info) return { ok: false, message: 'Your tools are already gleaming Golden! ✨' };
  if (state.coins < info.cost) {
    return { ok: false, message: `Need ${info.cost} 🪙 for ${info.nextName}.` };
  }
  state.coins -= info.cost;
  state.toolTier = (state.toolTier + 1) as 2 | 3;
  return {
    ok: true,
    message: `⚒️ Upgraded to ${info.nextName}! ${info.reachLabel}`,
  };
}

export function getArtisanInputOutput(
  furnitureId: string,
  itemId: string
): { outputItemId: string; durationMinutes: number } | null {
  const def = ITEMS[itemId];
  if (!def) return null;
  if (furnitureId === 'preserves_jar') {
    if (
      itemId.startsWith('crop_') ||
      itemId === 'forage_apple' ||
      itemId === 'forage_berry' ||
      def.category === 'crop'
    ) {
      return { outputItemId: 'artisan_jam', durationMinutes: 140 };
    }
    return null;
  }
  if (furnitureId === 'tea_infuser') {
    if (
      itemId === 'crop_lavender' ||
      itemId === 'crop_sunflower' ||
      itemId === 'crop_moonflower' ||
      itemId === 'forage_mushroom' ||
      itemId === 'forage_honey'
    ) {
      return { outputItemId: 'artisan_tea', durationMinutes: 110 };
    }
    return null;
  }
  if (furnitureId === 'beehive') {
    return { outputItemId: 'artisan_royal_honey', durationMinutes: 220 };
  }
  return null;
}

export function advanceArtisanJobs(
  state: GameSaveData,
  deltaGameMinutes: number
): number {
  let newlyReady = 0;

  // Ensure placed beehives passively buzz & generate golden comb honey
  for (const furn of state.placedFurniture) {
    if (furn.furnitureId === 'beehive' && !state.artisanJobs[furn.uid]) {
      const nearbyFlowerBonus = state.crops.some(
        (c) => Math.hypot(c.x - furn.x, c.y - furn.y) <= 4.5
      )
        ? 0.72
        : 1.0;
      state.artisanJobs[furn.uid] = {
        machineUid: furn.uid,
        inputItemId: 'flower',
        outputItemId: 'artisan_royal_honey',
        progressMinutes: 0,
        durationMinutes: Math.round(240 * nearbyFlowerBonus),
        ready: false,
      };
    }
  }

  for (const job of Object.values(state.artisanJobs) as ArtisanJob[]) {
    if (job.ready) continue;
    job.progressMinutes += deltaGameMinutes;
    if (job.progressMinutes >= job.durationMinutes) {
      job.progressMinutes = job.durationMinutes;
      job.ready = true;
      newlyReady += 1;
    }
  }
  return newlyReady;
}

export function applyMorningSprinklers(state: GameSaveData): number {
  let watered = 0;
  for (const furn of state.placedFurniture) {
    if (furn.furnitureId !== 'sprinkler' || furn.scene !== 'world') continue;
    for (const crop of state.crops) {
      if (Math.abs(crop.x - furn.x) <= 1 && Math.abs(crop.y - furn.y) <= 1) {
        if (!crop.watered) {
          crop.watered = true;
          watered += 1;
        }
      }
    }
  }
  return watered;
}

export function buildMorningSummary(
  state: GameSaveData,
  shipped: {
    shippedCount: number;
    shippedEarnings: number;
    shippedBreakdown: { category: string; amount: number; count: number }[];
  },
  cropsWateredBySprinklers: number,
  cropsReadyCount: number
): DaySummaryReport {
  const fest = getFestivalForDay(state.season, state.day);
  const artisanReadyCount = Object.values(state.artisanJobs).filter((j) => j.ready).length;
  return {
    day: state.day,
    season: state.season,
    weather: state.weather,
    nextWeather: state.weather as Weather,
    shippedCount: shipped.shippedCount,
    shippedEarnings: shipped.shippedEarnings,
    shippedBreakdown: shipped.shippedBreakdown,
    cropsWateredBySprinklers,
    cropsReadyCount,
    artisanReadyCount,
    festivalName: fest?.name ?? null,
    festivalEmoji: fest?.emoji ?? null,
    fortuneNote: getDailyFortune(state.day),
  };
}
