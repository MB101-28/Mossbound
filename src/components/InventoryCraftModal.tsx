import React, { useState } from 'react';
import { Check, Home, Layers, Sparkles, Utensils, Wrench, X } from 'lucide-react';
import { HOUSE_THEMES, ITEMS, RECIPES } from '../game/data';
import { canCraftRecipe, countItemInInventory } from '../game/simulation';
import { GameSaveData, ItemCategory } from '../game/types';

export type CraftModalTab = 'bag' | 'workbench' | 'kitchen' | 'home';

interface InventoryCraftModalProps {
  save: GameSaveData;
  initialTab: CraftModalTab;
  onSelectSlotToSwap: (fromIdx: number, toIdx: number) => void;
  onMoveToHotbar: (slotIdx: number) => void;
  onEatItem: (slotIdx: number) => void;
  onCraft: (recipeId: string) => void;
  onApplyHouseTheme: (themeKey: string) => void;
  onSaveBlueprint: (name: string) => void;
  onApplyBlueprint: (blueprintId: string) => void;
  onClose: () => void;
}

export const InventoryCraftModal: React.FC<InventoryCraftModalProps> = ({
  save,
  initialTab,
  onSelectSlotToSwap,
  onMoveToHotbar,
  onEatItem,
  onCraft,
  onApplyHouseTheme,
  onSaveBlueprint,
  onApplyBlueprint,
  onClose,
}) => {
  const [tab, setTab] = useState<CraftModalTab>(initialTab);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ItemCategory>('all');
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [blueprintName, setBlueprintName] = useState('');

  const selectedSlot = selectedSlotIdx !== null ? save.inventory[selectedSlotIdx] : null;
  const selectedDef = selectedSlot ? ITEMS[selectedSlot.itemId] : null;

  const handleSlotClick = (idx: number) => {
    if (selectedSlotIdx === null) {
      if (save.inventory[idx]) setSelectedSlotIdx(idx);
    } else if (selectedSlotIdx === idx) {
      setSelectedSlotIdx(null);
    } else {
      onSelectSlotToSwap(selectedSlotIdx, idx);
      setSelectedSlotIdx(null);
    }
  };

  const workbenchRecipes = RECIPES.filter((r) => r.station === 'workbench');
  const kitchenRecipes = RECIPES.filter((r) => r.station === 'kitchen');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18221a]/70 p-4">
      <div className="w-full max-w-4xl bg-[#f7f1e1] border-2 border-[#b99f77] rounded-2xl shadow-xl overflow-hidden text-[#35261d]">
        {/* Header + Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#dfd1b8] bg-[#efe5ce]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('bag')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'bag' ? 'bg-[#3e6e48] text-white' : 'hover:bg-[#e3d5b8]'
              }`}
            >
              <Layers className="w-4 h-4" /> Backpack
            </button>
            <button
              type="button"
              onClick={() => setTab('workbench')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'workbench' ? 'bg-[#3e6e48] text-white' : 'hover:bg-[#e3d5b8]'
              }`}
            >
              <Wrench className="w-4 h-4" /> Craft
            </button>
            <button
              type="button"
              onClick={() => setTab('kitchen')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'kitchen' ? 'bg-[#3e6e48] text-white' : 'hover:bg-[#e3d5b8]'
              }`}
            >
              <Utensils className="w-4 h-4" /> Kitchen
            </button>
            <button
              type="button"
              onClick={() => setTab('home')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'home' ? 'bg-[#3e6e48] text-white' : 'hover:bg-[#e3d5b8]'
              }`}
            >
              <Home className="w-4 h-4" /> Cottage Style
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inventory and crafting"
            className="p-1.5 rounded-lg hover:bg-[#e2d4b5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 max-h-[76vh] overflow-y-auto cozy-scroll">
          {tab === 'bag' && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_260px] gap-5">
              <div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {(
                    [
                      ['all', 'All'],
                      ['tool', 'Tools'],
                      ['seed', 'Seeds'],
                      ['crop', 'Crops'],
                      ['forage', 'Forage'],
                      ['furniture', 'Furniture'],
                      ['meal', 'Meals'],
                      ['material', 'Materials'],
                    ] as const
                  ).map(([cat, label]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-[#35261d] text-[#f7f1e1]'
                          : 'bg-[#ede3cc] hover:bg-[#e3d4b4]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
                  {save.inventory.map((slot, idx) => {
                    const def = slot ? ITEMS[slot.itemId] : null;
                    const dimmed =
                      categoryFilter !== 'all' && def && def.category !== categoryFilter;
                    const isSelected = selectedSlotIdx === idx;
                    const isHotbar = idx < 9;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSlotClick(idx)}
                        aria-label={def ? `${def.name} (${slot?.count})` : `Empty slot ${idx + 1}`}
                        className={`relative aspect-square rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#e8ba54]/45 border-2 border-[#3e6e48] scale-105'
                            : isHotbar
                            ? 'bg-[#efe4c9] border-[#c2ab84] hover:bg-[#e6d7b5]'
                            : 'bg-[#fffaf0] border-[#dfd1b8] hover:bg-[#f2e8d2]'
                        } ${dimmed ? 'opacity-35' : ''}`}
                      >
                        {isHotbar && (
                          <span className="absolute top-0.5 left-1 text-[9px] font-mono-tabular text-[#7a6452]">
                            {idx + 1}
                          </span>
                        )}
                        {def && <span className="text-2xl leading-none">{def.emoji}</span>}
                        {slot && slot.count > 1 && (
                          <span className="absolute bottom-0.5 right-1 text-[11px] font-mono-tabular font-bold">
                            {slot.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-[#6d5949] mt-2">
                  Click an item, then click another slot to move or stack. Slots 1–9 appear on your hotbar.
                </p>
              </div>

              {/* Inspector panel */}
              <div className="bg-[#efe5ce] border border-[#cfbe9f] rounded-xl p-4 flex flex-col justify-between">
                {selectedDef && selectedSlot ? (
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 rounded-xl bg-[#fffaf0] border border-[#cbb797] flex items-center justify-center text-3xl">
                        {selectedDef.emoji}
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-lg leading-tight">
                          {selectedDef.name}
                        </h3>
                        <div className="text-xs text-[#6d5949] capitalize">
                          {selectedDef.category} · Qty {selectedSlot.count}
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-[#4a372c] leading-relaxed mb-4">
                      {selectedDef.description}
                    </p>
                    <div className="space-y-2">
                      {selectedSlotIdx !== null && selectedSlotIdx >= 9 && (
                        <button
                          type="button"
                          onClick={() => {
                            onMoveToHotbar(selectedSlotIdx);
                            setSelectedSlotIdx(null);
                          }}
                          className="w-full py-2 rounded-lg bg-[#3e6e48] hover:bg-[#497f54] text-white text-xs font-semibold cursor-pointer"
                        >
                          Send to Hotbar
                        </button>
                      )}
                      {selectedDef.edible && selectedSlotIdx !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            onEatItem(selectedSlotIdx);
                            setSelectedSlotIdx(null);
                          }}
                          className="w-full py-2 rounded-lg bg-[#e8ba54] hover:bg-[#f0c769] text-[#2e2016] text-xs font-semibold cursor-pointer"
                        >
                          Enjoy Snack / Meal
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-[#6d5949] text-center my-auto py-8">
                    Select any item in your backpack to inspect, organize, or enjoy it.
                  </div>
                )}
              </div>
            </div>
          )}

          {(tab === 'workbench' || tab === 'kitchen') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(tab === 'workbench' ? workbenchRecipes : kitchenRecipes).map((recipe) => {
                const res = ITEMS[recipe.resultItemId];
                const craftable = canCraftRecipe(save.inventory, recipe.id);
                const cookedAlready =
                  tab === 'kitchen' && save.cookedRecipes.includes(recipe.id);
                return (
                  <div
                    key={recipe.id}
                    className="bg-[#fffaf0] border border-[#d6c6aa] rounded-xl p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#efe5ce] flex items-center justify-center text-2xl shrink-0">
                        {res?.emoji ?? '✨'}
                      </div>
                      <div>
                        <div className="font-semibold text-sm flex items-center gap-1.5">
                          {res?.name} {recipe.resultCount > 1 ? `×${recipe.resultCount}` : ''}
                          {cookedAlready && (
                            <Check className="w-3.5 h-3.5 text-[#3e6e48]" aria-label="Cooked before" />
                          )}
                        </div>
                        <div className="text-xs text-[#6d5949] mt-0.5">{res?.description}</div>
                        <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 mt-1.5 text-xs font-mono-tabular">
                          {recipe.ingredients.map((ing) => {
                            const ingDef = ITEMS[ing.itemId];
                            const have = countItemInInventory(save.inventory, ing.itemId);
                            const ok = have >= ing.count;
                            return (
                              <span
                                key={ing.itemId}
                                className={ok ? 'text-[#2f633a] font-semibold' : 'text-[#b04b40]'}
                              >
                                {ingDef?.emoji} {ingDef?.name} {have}/{ing.count}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!craftable}
                      onClick={() => onCraft(recipe.id)}
                      className="px-3.5 py-2 rounded-lg bg-[#3e6e48] disabled:bg-[#c9bfae] hover:bg-[#497f54] text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      {tab === 'kitchen' ? 'Cook' : 'Craft'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'home' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg font-bold mb-2">Cottage Room Themes</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {Object.entries(HOUSE_THEMES).map(([key, theme]) => {
                    const active = save.houseStyle.roomThemeName === theme.name;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onApplyHouseTheme(key)}
                        className={`p-3.5 rounded-xl border text-left cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#e3edd8] border-2 border-[#3e6e48]'
                            : 'bg-[#fffaf0] border-[#d6c6aa] hover:bg-[#f2e8d2]'
                        }`}
                      >
                        <div className="font-semibold text-sm flex items-center justify-between">
                          {theme.name}
                          {active && <Sparkles className="w-4 h-4 text-[#3e6e48]" />}
                        </div>
                        <div className="text-xs text-[#6d5949] mt-1">
                          {theme.floorTheme.replace('_', ' ')} · {theme.wallTheme.replace('_', ' ')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold mb-2">Saved Layout Blueprints</h3>
                <div className="flex flex-wrap gap-2 mb-3">
                  <input
                    type="text"
                    value={blueprintName}
                    onChange={(e) => setBlueprintName(e.target.value)}
                    placeholder="Name current cottage layout (e.g. Autumn Reading Nook)"
                    className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-[#fffaf0] border border-[#cbb797] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!blueprintName.trim()) return;
                      onSaveBlueprint(blueprintName.trim());
                      setBlueprintName('');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#3e6e48] hover:bg-[#497f54] text-white text-sm font-semibold cursor-pointer"
                  >
                    Save Layout Blueprint
                  </button>
                </div>
                {save.blueprints.length === 0 ? (
                  <p className="text-sm text-[#6d5949]">
                    No saved blueprints yet. Arrange your cottage and save a layout to rearrange anytime!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {save.blueprints.map((bp) => (
                      <div
                        key={bp.id}
                        className="bg-[#fffaf0] border border-[#d6c6aa] rounded-xl p-3.5 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-sm">{bp.name}</div>
                          <div className="text-xs text-[#6d5949]">
                            {bp.houseStyle.roomThemeName} · {bp.items.length} pieces
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onApplyBlueprint(bp.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#e8ba54] hover:bg-[#f0c769] text-[#2e2016] text-xs font-semibold cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
