import React, { useState } from 'react';
import { X, ShoppingBag, Package, Hammer, CalendarDays } from 'lucide-react';
import { ITEMS, MARKET_CATALOG, NPCS, TOOL_UPGRADE_COST } from '../game/data';
import {
  getDaysUntilFestival,
  getFestivalForDay,
  getItemSellValue,
  isItemShippable,
} from '../game/economy';
import { GameSaveData } from '../game/types';

interface ShopModalProps {
  save: GameSaveData;
  initialTab?: 'market' | 'ship' | 'upgrade' | 'bulletin';
  onClose: () => void;
  onBuyItem: (itemId: string) => void;
  onShipSlot: (slotIndex: number, amount: number) => void;
  onUpgradeTools: () => void;
  onFulfillRequest: (requestId: string) => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  save,
  initialTab = 'market',
  onClose,
  onBuyItem,
  onShipSlot,
  onUpgradeTools,
  onFulfillRequest,
}) => {
  const [tab, setTab] = useState<'market' | 'ship' | 'upgrade' | 'bulletin'>(initialTab);
  const [category, setCategory] = useState<'all' | 'seeds' | 'artisan' | 'decor' | 'supplies'>('all');

  const upgradeInfo = TOOL_UPGRADE_COST[save.toolTier];
  const festivalToday = getFestivalForDay(save.season, save.day);
  const daysUntilFest = getDaysUntilFestival(save.day);
  const queuedShipValue = save.shippingBin.reduce((s, e) => s + e.count * e.unitValue, 0);
  const queuedShipCount = save.shippingBin.reduce((s, e) => s + e.count, 0);

  const filteredCatalog = MARKET_CATALOG.filter((m) => category === 'all' || m.category === category);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 md:p-6 pb-20"
      role="dialog"
      aria-modal="true"
      aria-label="Pebblebrook Market & Bulletin"
    >
      <div className="w-full max-w-3xl max-h-[74vh] flex flex-col rounded-2xl bg-[#f7f1e1] border-2 border-[#b99f77] shadow-2xl text-[#35261d] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-[#ece1c8] border-b border-[#c7b392]">
          <div>
            <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
              🏪 Pebblebrook Market & Bulletin
            </h2>
            <p className="text-xs text-[#695241] mt-0.5">
              Purse: <span className="font-mono-tabular font-bold text-[#8a6116]">{save.coins} 🪙</span>
              <span className="mx-2">·</span>
              Shipping tonight: <span className="font-mono-tabular font-semibold text-[#3f6b47]">{queuedShipValue} 🪙</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Market"
            className="p-2 rounded-lg hover:bg-[#ded0b2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 px-4 pt-3 pb-2 bg-[#f3ebd7] border-b border-[#d4c2a3] overflow-x-auto">
          {[
            { id: 'market', label: 'Shop', icon: ShoppingBag, emoji: '🛍️' },
            { id: 'ship', label: `Ship (${queuedShipCount})`, icon: Package, emoji: '📦' },
            { id: 'upgrade', label: 'Tools', icon: Hammer, emoji: '⚒️' },
            { id: 'bulletin', label: 'Bulletin', icon: CalendarDays, emoji: '📌' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? 'bg-[#3e6e48] text-[#f7f1e1] shadow-sm'
                  : 'bg-[#e6dac0] text-[#4c3829] hover:bg-[#dacaa8]'
              }`}
            >
              <span>{t.emoji}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {tab === 'market' && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'seeds', 'artisan', 'decor', 'supplies'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                      category === cat
                        ? 'bg-[#8a6116] text-white'
                        : 'bg-[#eae0ca] text-[#4d392c] hover:bg-[#ded0b2]'
                    }`}
                  >
                    {cat === 'all'
                      ? '✨ All'
                      : cat === 'seeds'
                      ? '🌱 Seeds'
                      : cat === 'artisan'
                      ? '⚙️ Artisan'
                      : cat === 'decor'
                      ? '🏮 Decor'
                      : '🪵 Supplies'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredCatalog.map((listing) => {
                  const def = ITEMS[listing.itemId];
                  if (!def) return null;
                  const canAfford = save.coins >= listing.price;
                  return (
                    <div
                      key={listing.itemId}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#fffaf0] border border-[#d6c5a7]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-2xl shrink-0">{def.emoji}</span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{def.name}</div>
                          <div className="text-[11px] text-[#6d5949] line-clamp-1">
                            {def.description}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyItem(listing.itemId)}
                        className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#e8ba54] hover:bg-[#f0c766] disabled:opacity-45 text-[#2d1f17] cursor-pointer"
                      >
                        {listing.price} 🪙
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'ship' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#e6f0e4] border border-[#adc4a8] p-3 text-xs sm:text-sm text-[#2e4c34]">
                📦 Toss harvests, fish, jam, tea, or forage into your shipping crate. Coins arrive automatically each morning when you rest in bed!
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {save.inventory.map((slot, idx) => {
                  if (!slot || !isItemShippable(slot.itemId)) return null;
                  const def = ITEMS[slot.itemId];
                  const val = getItemSellValue(slot.itemId, slot.quality);
                  return (
                    <div
                      key={`${slot.itemId}_${idx}`}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#fffaf0] border border-[#d6c5a7]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xl">{def?.emoji}</span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold truncate">
                            {def?.name} <span className="text-[#695241]">×{slot.count}</span>
                          </div>
                          <div className="text-[11px] text-[#8a6116] font-mono-tabular">
                            {val} 🪙 each
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onShipSlot(idx, 1)}
                          className="px-2 py-1 rounded bg-[#e8dcc2] hover:bg-[#d9c9a8] text-[11px] font-bold cursor-pointer"
                        >
                          Ship 1
                        </button>
                        {slot.count > 1 && (
                          <button
                            type="button"
                            onClick={() => onShipSlot(idx, slot.count)}
                            className="px-2 py-1 rounded bg-[#3e6e48] hover:bg-[#497f54] text-white text-[11px] font-bold cursor-pointer"
                          >
                            All
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'upgrade' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#fffaf0] border border-[#d4c09e] p-5 text-center space-y-2">
                <div className="text-4xl">
                  {save.toolTier === 3 ? '👑' : save.toolTier === 2 ? '🥈' : '🥉'}
                </div>
                <h3 className="text-lg font-bold">
                  Current Tier:{' '}
                  {save.toolTier === 3
                    ? 'Golden Master Tools ✨'
                    : save.toolTier === 2
                    ? 'Silver Valley Tools'
                    : 'Copper Starter Tools'}
                </h3>
                <p className="text-xs sm:text-sm text-[#695241]">
                  {save.toolTier === 3
                    ? 'Your Garden Trowel & Watering Can tend a lush 3×3 patch in a single cozy sweep!'
                    : save.toolTier === 2
                    ? 'Your tools now till and water 3 tiles in a row!'
                    : 'Upgrade to expand your watering & tilling reach across your garden.'}
                </p>

                {upgradeInfo ? (
                  <button
                    type="button"
                    disabled={save.coins < upgradeInfo.cost}
                    onClick={onUpgradeTools}
                    className="mt-3 px-6 py-2.5 rounded-xl bg-[#e8ba54] hover:bg-[#f0c869] disabled:opacity-45 font-bold text-sm text-[#2d1f17] shadow cursor-pointer"
                  >
                    ⚒️ Upgrade to {upgradeInfo.nextName} — {upgradeInfo.cost} 🪙
                  </button>
                ) : (
                  <div className="mt-2 inline-block px-4 py-1.5 rounded-lg bg-[#e6f0e4] text-[#325e3b] text-xs font-bold">
                    ✨ Maximum Mastery Achieved!
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {[
                  { emoji: '💦', name: 'Brass Sprinkler', note: 'Auto-waters 3×3 tiles every morning!' },
                  { emoji: '🫙', name: 'Preserves Jar', note: 'Drop crops in → Sunlit Artisan Jam (78 🪙)!' },
                  { emoji: '🐝', name: 'Wildflower Beehive', note: 'Passively crafts golden Comb Honey (68 🪙)!' },
                ].map((tip) => (
                  <div key={tip.name} className="rounded-xl bg-[#efe5ce] border border-[#d1be9a] p-3">
                    <div className="font-bold flex items-center gap-1.5">
                      <span>{tip.emoji}</span> {tip.name}
                    </div>
                    <p className="text-[#695241] mt-1">{tip.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'bulletin' && (
            <div className="space-y-4">
              <div
                className="rounded-xl p-4 border"
                style={{
                  backgroundColor: festivalToday ? '#fff4d6' : '#ede4cf',
                  borderColor: festivalToday ? '#d4a644' : '#ccb999',
                }}
              >
                <div className="text-sm font-bold flex items-center gap-2">
                  <span>{festivalToday ? festivalToday.emoji : '📅'}</span>
                  {festivalToday
                    ? `Today's Festival: ${festivalToday.name}!`
                    : `${daysUntilFest} day${daysUntilFest === 1 ? '' : 's'} until ${save.season} Festival`}
                </div>
                <p className="text-xs text-[#695241] mt-1">
                  {festivalToday
                    ? festivalToday.description
                    : 'Every 7th day of a season, Mossbound Valley lights up with sky lanterns, fireworks, harvest feasts, or glowing winter auroras!'}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-bold mb-2">📌 Daily Neighbor Requests</h3>
                <div className="space-y-2">
                  {save.dailyRequests.map((req) => {
                    const npc = NPCS.find((n) => n.id === req.npcId);
                    const itemDef = ITEMS[req.itemId];
                    const haveCount = save.inventory.reduce(
                      (sum, s) => (s && s.itemId === req.itemId ? sum + s.count : sum),
                      0
                    );
                    const ready = !req.completed && haveCount >= req.count;
                    return (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#fffaf0] border border-[#d6c5a7]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-2xl">{npc?.emoji ?? '💌'}</span>
                          <div>
                            <div className="text-sm font-bold">{req.title}</div>
                            <div className="text-xs text-[#695241]">
                              {npc?.name ?? 'Villager'} asks for {req.count}× {itemDef?.emoji}{' '}
                              {itemDef?.name} ({haveCount}/{req.count})
                            </div>
                          </div>
                        </div>
                        {req.completed ? (
                          <span className="text-xs font-bold text-[#3f6b47] shrink-0">✅ Fulfilled</span>
                        ) : (
                          <button
                            type="button"
                            disabled={!ready}
                            onClick={() => onFulfillRequest(req.id)}
                            className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#3e6e48] hover:bg-[#4b8056] disabled:opacity-40 text-white cursor-pointer"
                          >
                            +{req.rewardCoins} 🪙
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
