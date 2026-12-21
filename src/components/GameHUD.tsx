import React from 'react';
import {
  Backpack,
  BookOpen,
  Compass,
  Hammer,
  Pause,
  RotateCw,
  Save,
  Undo2,
  Redo2,
  Store,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ITEMS, REGION_INFO } from '../game/data';
import { getFestivalForDay } from '../game/economy';
import { formatClock } from '../game/simulation';
import { EcosystemMetrics, GameSaveData, TerrainTileType } from '../game/types';
import { getRegionAt } from '../game/worldGen';

interface GameHUDProps {
  save: GameSaveData;
  ecosystem: EcosystemMetrics;
  contextPrompt: string | null;
  toastMessage: string | null;
  selectedBrushTile: TerrainTileType;
  pickupMode: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onSelectHotbar: (idx: number) => void;
  onSelectBrushTile: (t: TerrainTileType) => void;
  onUndo: () => void;
  onRedo: () => void;
  onRotatePlacement: () => void;
  onToggleGridSnap: () => void;
  onTogglePickupMode: () => void;
  onToggleMute: () => void;
  onOpenInventory: () => void;
  onOpenCraft: () => void;
  onOpenJournal: () => void;
  onOpenMap: () => void;
  onOpenShop: () => void;
  onSaveNow: () => void;
  onPause: () => void;
  onInteract: () => void;
  onTouchMove: (dx: number, dy: number) => void;
  onCycleSeasonWeather: () => void;
}

const BRUSH_OPTIONS: { tile: TerrainTileType; label: string; color: string }[] = [
  { tile: 'grass', label: 'Grass', color: '#6ca05a' },
  { tile: 'meadow_grass', label: 'Meadow', color: '#80b566' },
  { tile: 'stone_path', label: 'Path', color: '#b2a692' },
  { tile: 'shallow_water', label: 'Pond', color: '#579cb0' },
  { tile: 'soil', label: 'Soil', color: '#7a593f' },
];

export const GameHUD: React.FC<GameHUDProps> = ({
  save,
  ecosystem,
  contextPrompt,
  toastMessage,
  selectedBrushTile,
  pickupMode,
  canUndo,
  canRedo,
  onSelectHotbar,
  onSelectBrushTile,
  onUndo,
  onRedo,
  onRotatePlacement,
  onToggleGridSnap,
  onTogglePickupMode,
  onToggleMute,
  onOpenInventory,
  onOpenCraft,
  onOpenJournal,
  onOpenMap,
  onOpenShop,
  onSaveNow,
  onPause,
  onInteract,
  onTouchMove,
  onCycleSeasonWeather,
}) => {
  const regionId = getRegionAt(save.playerPos.x, save.playerPos.y);
  const region = REGION_INFO[regionId];
  const festival = getFestivalForDay(save.season, save.day);
  const selectedSlot = save.inventory[save.selectedHotbarIndex];
  const selectedItem = selectedSlot ? ITEMS[selectedSlot.itemId] : null;
  const isBrushActive = selectedItem?.id === 'tool_editor' && save.playerPos.scene === 'world';
  const isFurnitureSelected = !!selectedItem?.furnitureId;

  const weatherIcon: Record<string, string> = {
    Sunny: '☀️',
    Cloudy: '☁️',
    Breezy: '🍃',
    Foggy: '🌫️',
    Rainy: '🌧️',
    Stormy: '⛈️',
    Snowy: '❄️',
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 md:p-4">
      {/* Top Row: Left Valley Readout + Right Compact Utility Controls */}
      <div className="flex items-start justify-between gap-2 md:gap-4">
        {/* Top-left corner cluster */}
        <div className="pointer-events-auto bg-[#f7f1e1]/95 border border-[#c7b392] rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 shadow-sm text-[#35261d] min-w-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleSeasonWeather();
            }}
            aria-label={`Cycle Season & Weather (currently ${save.season}, ${save.weather})`}
            title="Click to shift season & weather"
            className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[#695241] hover:text-[#35261d] font-medium whitespace-nowrap cursor-pointer"
          >
            <span>{save.season}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">D{save.day}</span>
            <span aria-hidden="true">·</span>
            <span>{weatherIcon[save.weather] ?? ''}</span>
            <span className="hidden sm:inline">{save.weather}</span>
          </button>
          <div className="flex items-baseline gap-2 sm:gap-3 mt-0.5">
            <span className="font-mono-tabular font-semibold text-sm sm:text-base text-[#2d1f17] whitespace-nowrap">
              {formatClock(save.minuteOfDay)}
            </span>
            <span className="text-[11px] sm:text-xs font-semibold text-[#3f6b47] truncate max-w-[95px] sm:max-w-[180px]">
              {save.playerPos.scene === 'cottage' ? 'Cottage' : region.name}
            </span>
          </div>
          {!save.hudPrefs.minimalHud && (
            <div className="flex items-center gap-2 text-[11px] text-[#6d5949] mt-0.5 font-mono-tabular whitespace-nowrap">
              <span className="font-bold text-[#8a6116]">{save.coins ?? 0} 🪙</span>
              <span aria-hidden="true">·</span>
              <span className="hidden sm:inline">
                Harmony {ecosystem.valleyHarmonyScore}% · {ecosystem.restorationCount}/6
              </span>
              {festival && (
                <span className="text-[#a85f10] font-semibold">
                  · {festival.emoji} Fest!
                </span>
              )}
            </div>
          )}
        </div>

        {/* Top-right compact square/button controls */}
        <div className="pointer-events-auto flex flex-wrap justify-end items-center gap-0.5 sm:gap-1.5 bg-[#f7f1e1]/95 border border-[#c7b392] rounded-xl p-1 sm:p-1.5 shadow-sm shrink-0 max-w-[200px] sm:max-w-none">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenInventory();
            }}
            aria-label="Open Backpack (I)"
            title="Backpack (I)"
            className="w-8 h-8 sm:w-auto sm:h-9 sm:px-2.5 rounded-lg hover:bg-[#e8dcc2] text-[#35261d] flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Backpack className="w-4 h-4" />
            <span className="hidden sm:inline">Bag</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenCraft();
            }}
            aria-label="Open Crafting & Home (C)"
            title="Craft & Home (C)"
            className="w-8 h-8 sm:w-auto sm:h-9 sm:px-2.5 rounded-lg hover:bg-[#e8dcc2] text-[#35261d] flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Hammer className="w-4 h-4" />
            <span className="hidden sm:inline">Craft</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenJournal();
            }}
            aria-label="Open Field Journal (J)"
            title="Journal (J)"
            className="w-8 h-8 sm:w-auto sm:h-9 sm:px-2.5 rounded-lg hover:bg-[#e8dcc2] text-[#35261d] flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden sm:inline">Journal</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShop();
            }}
            aria-label="Open Market & Bulletin (B)"
            title="Market & Bulletin (B)"
            className="w-8 h-8 sm:w-auto sm:h-9 sm:px-2.5 rounded-lg hover:bg-[#e8dcc2] text-[#35261d] flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Store className="w-4 h-4" />
            <span className="hidden sm:inline">Shop</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMap();
            }}
            aria-label="Open Valley Map (M or Tab)"
            title="Valley Map (Tab)"
            className="w-8 h-8 sm:w-auto sm:h-9 sm:px-2.5 rounded-lg hover:bg-[#e8dcc2] text-[#35261d] flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span className="hidden sm:inline">Map</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onSaveNow();
            }}
            aria-label="Save Progress"
            title="Save Valley"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg hover:bg-[#e8dcc2] text-[#35261d] flex items-center justify-center cursor-pointer"
          >
            <Save className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={save.audio.muted ? 'Unmute Audio' : 'Mute Audio'}
            title="Toggle Sound"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg hover:bg-[#e8dcc2] text-[#35261d] flex items-center justify-center cursor-pointer"
          >
            {save.audio.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause Menu (Esc)"
            title="Pause / Settings (Esc)"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg hover:bg-[#e8dcc2] text-[#35261d] flex items-center justify-center cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Area: Toasts, Context Prompt, Editor Tools, Hotbar & Touch Controls */}
      <div className="flex flex-col items-center gap-2">
        {toastMessage && (
          <div className="bg-[#344e39]/95 text-[#f7f1e1] px-4 py-1.5 rounded-lg text-xs md:text-sm font-medium shadow">
            {toastMessage}
          </div>
        )}

        {contextPrompt && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onInteract();
            }}
            className="pointer-events-auto bg-[#f7f1e1]/95 hover:bg-[#fffaf0] border border-[#b99f77] text-[#35261d] px-4 py-1.5 rounded-lg text-xs md:text-sm font-semibold shadow-sm cursor-pointer"
          >
            {contextPrompt}
          </button>
        )}

        {/* World Editor sub-bar */}
        {isBrushActive && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-[#f7f1e1]/95 border border-[#c7b392] rounded-xl px-2.5 py-1.5 shadow-sm">
            {BRUSH_OPTIONS.map((opt) => (
              <button
                key={opt.tile}
                type="button"
                tabIndex={-1}
                onClick={() => onSelectBrushTile(opt.tile)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  selectedBrushTile === opt.tile
                    ? 'bg-[#3e6e48] text-white'
                    : 'bg-[#ede3cc] text-[#35261d] hover:bg-[#e3d4b4]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block border border-black/20"
                  style={{ backgroundColor: opt.color }}
                />
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              tabIndex={-1}
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Undo terrain edit"
              className="p-1.5 rounded-md bg-[#ede3cc] disabled:opacity-40 text-[#35261d] hover:bg-[#e3d4b4] cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Redo terrain edit"
              className="p-1.5 rounded-md bg-[#ede3cc] disabled:opacity-40 text-[#35261d] hover:bg-[#e3d4b4] cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Furniture placement controls */}
        {(isFurnitureSelected || save.playerPos.scene === 'cottage') && (
          <div className="pointer-events-auto flex items-center gap-1.5 bg-[#f7f1e1]/95 border border-[#c7b392] rounded-xl px-2.5 py-1 text-xs font-semibold text-[#35261d]">
            {isFurnitureSelected && (
              <button
                type="button"
                tabIndex={-1}
                onClick={onRotatePlacement}
                className="px-2 py-1 rounded bg-[#ede3cc] hover:bg-[#e0d0ad] flex items-center gap-1 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" /> Rotate [R]
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              onClick={onToggleGridSnap}
              className={`px-2 py-1 rounded cursor-pointer ${
                save.hudPrefs.showGridSnap ? 'bg-[#3e6e48] text-white' : 'bg-[#ede3cc]'
              }`}
            >
              Grid Snap: {save.hudPrefs.showGridSnap ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={onTogglePickupMode}
              className={`px-2 py-1 rounded cursor-pointer ${
                pickupMode ? 'bg-[#c96249] text-white' : 'bg-[#ede3cc]'
              }`}
            >
              Move / Pick Up [X]
            </button>
          </div>
        )}

        {/* Mobile Touch Controls */}
        <div className="flex md:hidden w-full justify-between items-end px-1 pointer-events-none">
          <div className="pointer-events-auto grid grid-cols-3 gap-1 w-28 h-28">
            <div />
            <button
              type="button"
              aria-label="Move Up"
              onTouchStart={() => onTouchMove(0, -1)}
              onTouchEnd={() => onTouchMove(0, 0)}
              onMouseDown={() => onTouchMove(0, -1)}
              onMouseUp={() => onTouchMove(0, 0)}
              className="bg-[#f7f1e1]/85 border border-[#b99f77] rounded-lg text-sm font-bold"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              aria-label="Move Left"
              onTouchStart={() => onTouchMove(-1, 0)}
              onTouchEnd={() => onTouchMove(0, 0)}
              onMouseDown={() => onTouchMove(-1, 0)}
              onMouseUp={() => onTouchMove(0, 0)}
              className="bg-[#f7f1e1]/85 border border-[#b99f77] rounded-lg text-sm font-bold"
            >
              ◀
            </button>
            <div />
            <button
              type="button"
              aria-label="Move Right"
              onTouchStart={() => onTouchMove(1, 0)}
              onTouchEnd={() => onTouchMove(0, 0)}
              onMouseDown={() => onTouchMove(1, 0)}
              onMouseUp={() => onTouchMove(0, 0)}
              className="bg-[#f7f1e1]/85 border border-[#b99f77] rounded-lg text-sm font-bold"
            >
              ▶
            </button>
            <div />
            <button
              type="button"
              aria-label="Move Down"
              onTouchStart={() => onTouchMove(0, 1)}
              onTouchEnd={() => onTouchMove(0, 0)}
              onMouseDown={() => onTouchMove(0, 1)}
              onMouseUp={() => onTouchMove(0, 0)}
              className="bg-[#f7f1e1]/85 border border-[#b99f77] rounded-lg text-sm font-bold"
            >
              ▼
            </button>
            <div />
          </div>
          <button
            type="button"
            onClick={onInteract}
            className="pointer-events-auto h-14 px-5 rounded-full bg-[#e8ba54] border-2 border-[#a87f2b] text-[#2e2016] font-bold text-sm shadow"
          >
            Act
          </button>
        </div>

        {/* Bottom 9-Slot Hotbar */}
        <div className="pointer-events-auto flex flex-col items-center gap-1">
          {selectedItem && (
            <div className="text-[11px] font-semibold text-[#f8f2e1] bg-[#2a382b]/90 px-2.5 py-0.5 rounded">
              {selectedItem.name}
            </div>
          )}
          <div className="flex items-center gap-0.5 sm:gap-1 bg-[#f7f1e1]/95 border-2 border-[#b99f77] rounded-xl p-1 sm:p-1.5 shadow-md">
            {Array.from({ length: 9 }).map((_, idx) => {
              const slot = save.inventory[idx];
              const def = slot ? ITEMS[slot.itemId] : null;
              const active = save.selectedHotbarIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectHotbar(idx);
                  }}
                  aria-label={def ? `Slot ${idx + 1}: ${def.name}` : `Empty hotbar slot ${idx + 1}`}
                  title={def ? `${def.name} — ${def.description}` : `Slot ${idx + 1}`}
                  className={`relative w-9 h-9 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center transition-transform cursor-pointer ${
                    active
                      ? 'bg-[#e8ba54]/40 border-2 border-[#3e6e48] -translate-y-0.5'
                      : 'bg-[#ede3cc]/70 border border-[#d1c0a3] hover:bg-[#e5d8bc]'
                  }`}
                >
                  <span className="absolute top-0.5 left-1 text-[9px] font-mono-tabular text-[#6e5847]">
                    {idx + 1}
                  </span>
                  {def && <span className="text-lg md:text-xl leading-none">{def.emoji}</span>}
                  {slot && slot.count > 1 && (
                    <span className="absolute bottom-0.5 right-1 text-[10px] font-mono-tabular font-bold text-[#35261d]">
                      {slot.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
