import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CustomizeModal } from './components/CustomizeModal';
import { DaySummaryModal } from './components/DaySummaryModal';
import { DialogueModal } from './components/DialogueModal';
import { FishingMinigame } from './components/FishingMinigame';
import { GameHUD } from './components/GameHUD';
import { CraftModalTab, InventoryCraftModal } from './components/InventoryCraftModal';
import { JournalModal, JournalTab } from './components/JournalModal';
import { MapModal } from './components/MapModal';
import { PauseSettingsModal } from './components/PauseSettingsModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { audioEngine } from './game/audio';
import {
  COTTAGE_HEIGHT,
  COTTAGE_WIDTH,
  CROPS,
  FURNITURE,
  HOUSE_THEMES,
  INITIAL_LANDMARKS,
  ITEMS,
  NPCS,
  QUESTS,
  RESTORATION_SITES,
  SHIPPING_BIN_POS,
  SPECIES,
  TILE_SIZE,
} from './game/data';
import {
  buyMarketItem,
  getArtisanInputOutput,
  getFestivalForDay,
  shipItemFromInventory,
  upgradePlayerTools,
} from './game/economy';
import {
  createParticlePool,
  Particle,
  renderMossboundFrame,
  spawnParticle,
} from './game/renderer';
import {
  addItemToInventory,
  addProgressionXp,
  advanceGameMinutes,
  applyWorldEdit,
  canPlaceFurnitureAt,
  canRestoreSite,
  clearSavedGame,
  completeRestorationSite,
  computeEcosystemMetrics,
  countItemInInventory,
  craftRecipe,
  createInitialSaveData,
  deserializeSaveData,
  getEligibleSpeciesForRegionAndTime,
  getFacingOffset,
  getTimePeriod,
  harvestCropAt,
  loadGameFromLocalStorage,
  pickupFurniture,
  placeFurnitureFromInventory,
  plantCrop,
  removeItemFromInventory,
  revertWorldEdit,
  saveGameToLocalStorage,
  serializeSaveData,
  sleepToNextMorning,
  swapInventorySlots,
  tillTile,
  waterCropAt,
} from './game/simulation';
import {
  AudioSettings,
  DaySummaryReport,
  Direction,
  GamePhase,
  GameSaveData,
  HUDPreferences,
  NPCDef,
  PlayerAction,
  PlayerAppearance,
  Season,
  TerrainTileType,
  Weather,
  WildlifeEntity,
  WorldEditAction,
} from './game/types';
import {
  buildWorldMap,
  getRegionAt,
  isWalkableCottageTile,
  isWalkableWorldTile,
  isWaterTile,
} from './game/worldGen';
import {
  createWeatherAtmosphere,
  getNextDynamicWeather,
  getSeasonalParticleColors,
  getSeasonEmoji,
  getWeatherEmoji,
  getWindGust,
  updateWeatherAtmosphere,
} from './game/weather';

type ActiveModal =
  | null
  | 'customize'
  | 'bag'
  | 'journal'
  | 'map'
  | 'shop'
  | 'day_summary'
  | 'pause'
  | 'dialogue'
  | 'fishing';

export default function App() {
  const worldMap = useMemo(() => buildWorldMap(), []);
  const initialLoaded = useMemo(() => loadGameFromLocalStorage(), []);
  const hasSavedGameInit = initialLoaded !== null;

  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [hasSave, setHasSave] = useState(hasSavedGameInit);
  const [phase, setPhase] = useState<GamePhase>(autostart ? 'playing' : 'title');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [craftTab, setCraftTab] = useState<CraftModalTab>('bag');
  const [journalTab, setJournalTab] = useState<JournalTab>('progress');
  const [shopTab, setShopTab] = useState<'market' | 'ship' | 'upgrade' | 'bulletin'>('market');
  const [daySummary, setDaySummary] = useState<DaySummaryReport | null>(null);
  const [uiTick, setUiTick] = useState(0);
  const [contextPrompt, setContextPrompt] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedBrushTile, setSelectedBrushTile] = useState<TerrainTileType>('stone_path');
  const [placementRotation, setPlacementRotation] = useState<0 | 1 | 2 | 3>(0);
  const [pickupMode, setPickupMode] = useState(false);
  const [dialogueState, setDialogueState] = useState<{
    npcDef: NPCDef;
    text: string;
  } | null>(null);
  const [fishingTargetId, setFishingTargetId] = useState<string>('fish_minnow');

  const saveRef = useRef<GameSaveData>(initialLoaded ?? createInitialSaveData());
  const phaseRef = useRef<GamePhase>(phase);
  const modalRef = useRef<ActiveModal>(activeModal);
  const selectedBrushRef = useRef<TerrainTileType>(selectedBrushTile);
  const placementRotRef = useRef<0 | 1 | 2 | 3>(placementRotation);
  const pickupModeRef = useRef(pickupMode);

  phaseRef.current = phase;
  modalRef.current = activeModal;
  selectedBrushRef.current = selectedBrushTile;
  placementRotRef.current = placementRotation;
  pickupModeRef.current = pickupMode;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const touchMoveRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const hoverTileRef = useRef<{ x: number; y: number } | null>(null);
  const undoStackRef = useRef<WorldEditAction[]>([]);
  const redoStackRef = useRef<WorldEditAction[]>([]);
  const particlesRef = useRef<Particle[]>(createParticlePool());
  const particleCursorRef = useRef({ index: 0 });
  const atmosphereRef = useRef(
    createWeatherAtmosphere(saveRef.current.season, saveRef.current.weather)
  );
  const wildlifeRef = useRef<WildlifeEntity[]>([]);
  const speechBubblesRef = useRef<{ x: number; y: number; text: string; ttl: number }[]>([]);
  const cameraRef = useRef({ x: 22, y: 22, zoom: 1.45 });
  const playerAnimRef = useRef<{
    action: PlayerAction;
    actionTimer: number;
    animDist: number;
    squash: { x: number; y: number };
    stepSoundAccum: number;
  }>({
    action: 'idle',
    actionTimer: 0,
    animDist: 0,
    squash: { x: 1, y: 1 },
    stepSoundAccum: 0,
  });

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  const bumpUi = useCallback(() => setUiTick((t) => t + 1), []);

  // Sync body dataset state
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // Seed initial living wildlife around the player's valley
  const syncWildlifePopulation = useCallback(() => {
    const save = saveRef.current;
    const metrics = computeEcosystemMetrics(save, worldMap);
    const list = wildlifeRef.current;

    // Seasonal fauna polish: swap warm butterflies out during snowy Winter!
    if (save.season === 'Winter') {
      for (let i = list.length - 1; i >= 0; i--) {
        const sp = SPECIES[list[i].speciesId];
        if (sp && sp.behavior === 'flutter' && !list[i].isCompanion) {
          list.splice(i, 1);
        }
      }
    }

    // Keep companion + up to 28 region-appropriate creatures
    const targetCount = Math.min(34, 18 + Math.floor(metrics.valleyHarmonyScore / 7));
    if (list.length < targetCount) {
      const regions = Object.keys(SPECIES).filter(
        (id) => save.season !== 'Winter' || SPECIES[id]?.behavior !== 'flutter'
      );
      const px = save.playerPos.x;
      const py = save.playerPos.y;
      const nearRegion = getRegionAt(px, py);
      const eligibleNear = getEligibleSpeciesForRegionAndTime(save, nearRegion, metrics).filter(
        (id) => save.season !== 'Winter' || SPECIES[id]?.behavior !== 'flutter'
      );
      const pool = eligibleNear.length > 0 ? eligibleNear : regions;

      for (let i = list.length; i < targetCount; i++) {
        const spId = pool[i % pool.length];
        const sp = SPECIES[spId];
        if (!sp) continue;
        // Spawn near appropriate region or gently around cottage clearing
        let sx = px + (Math.random() - 0.5) * 28;
        let sy = py + (Math.random() - 0.5) * 24;
        if (sp.behavior === 'swim') {
          sx = 15 + Math.random() * 7;
          sy = 69 + Math.random() * 6;
        } else {
          sx = Math.max(3, Math.min(worldMap.width - 4, Math.round(sx)));
          sy = Math.max(3, Math.min(worldMap.height - 4, Math.round(sy)));
          if (!isWalkableWorldTile(worldMap, save.tileOverrides, Math.floor(sx), Math.floor(sy))) {
            sx = 22 + (Math.random() - 0.5) * 6;
            sy = 24 + (Math.random() - 0.5) * 5;
          }
        }
        list.push({
          uid: `w_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          speciesId: spId,
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          targetX: sx,
          targetY: sy,
          facing: 'down',
          state: 'wander',
          stateTimer: 1 + Math.random() * 3,
          animPhase: Math.random() * Math.PI * 2,
          friendship: 0,
          wearingLeafHat: spId === 'sleepy_hedgehog' && Math.random() < 0.35,
        });
      }
    }
  }, [worldMap]);

  useEffect(() => {
    syncWildlifePopulation();
  }, [syncWildlifePopulation]);

  const startGame = useCallback(
    (fresh: boolean) => {
      audioEngine.unlock();
      audioEngine.playUiClick();
      if (fresh) {
        saveRef.current = createInitialSaveData();
        wildlifeRef.current = [];
        undoStackRef.current = [];
        redoStackRef.current = [];
        syncWildlifePopulation();
      }
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      keysPressedRef.current.clear();
      setActiveModal(null);
      setPhase('playing');
      bumpUi();
    },
    [bumpUi, syncWildlifePopulation]
  );

  // Trigger particle burst helper
  const burstParticles = useCallback(
    (
      wx: number,
      wy: number,
      kind: Particle['kind'],
      color: string,
      count: number
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.6 + Math.random() * 2.2;
        spawnParticle(particlesRef.current, particleCursorRef.current, {
          x: wx,
          y: wy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.6,
          life: 0.45 + Math.random() * 0.4,
          maxLife: 0.85,
          size: 3 + Math.random() * 2,
          color,
          kind,
        });
      }
    },
    []
  );

  // Photography capture from live canvas
  const snapPhoto = useCallback(() => {
    const canvas = canvasRef.current;
    const save = saveRef.current;
    if (!canvas) return;
    audioEngine.playShutter();
    const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    const px = save.playerPos.x;
    const py = save.playerPos.y;
    const region = getRegionAt(px, py);

    // Detect wildlife and landmarks in frame
    const subjects: string[] = [];
    for (const w of wildlifeRef.current) {
      if (Math.hypot(w.x - px, w.y - py) <= 9) {
        if (!subjects.includes(w.speciesId)) subjects.push(w.speciesId);
        if (!save.discoveredSpecies.includes(w.speciesId)) {
          save.discoveredSpecies.push(w.speciesId);
          addProgressionXp(save, 'naturalist', 20);
        }
      }
    }
    const nearLandmark = INITIAL_LANDMARKS.find((lm) => Math.hypot(lm.x - px, lm.y - py) <= 10);
    const title =
      subjects.length > 0
        ? `${SPECIES[subjects[0]]?.name ?? 'Wildlife'} Sighting`
        : nearLandmark
        ? nearLandmark.name
        : 'Valley Scenery';

    save.photos.unshift({
      id: `photo_${Date.now()}`,
      title,
      region,
      day: save.day,
      season: save.season,
      timeOfDay: getTimePeriod(save.minuteOfDay),
      subjects,
      dataUrl,
      caption:
        subjects.length > 0
          ? `Photographed ${subjects.map((id) => SPECIES[id]?.name).join(', ')}.`
          : 'A quiet moment captured in Mossbound.',
    });
    if (save.photos.length > 24) save.photos.pop();
    addProgressionXp(save, 'naturalist', 15);
    playerAnimRef.current.action = 'camera';
    playerAnimRef.current.actionTimer = 0.45;
    showToast(`📸 Saved photo: ${title}!`);
    saveGameToLocalStorage(save);
    setHasSave(true);
    bumpUi();
  }, [bumpUi, showToast]);

  // Compute nearest interactable context
  const findNearestInteraction = useCallback(() => {
    const save = saveRef.current;
    const px = save.playerPos.x;
    const py = save.playerPos.y;
    const facing = getFacingOffset(save.playerPos.facing);
    const targetTx = Math.floor(px + facing.dx * 0.95);
    const targetTy = Math.floor(py + facing.dy * 0.95);

    if (save.playerPos.scene === 'cottage') {
      // Door exit
      if (py >= COTTAGE_HEIGHT - 2.4 && Math.abs(px - 7.5) <= 1.8) {
        return { label: '[E] Step Outside', type: 'exit_cottage' as const };
      }
      // Furniture interaction indoors
      for (const f of save.placedFurniture) {
        if (f.scene !== 'cottage') continue;
        const def = FURNITURE[f.furnitureId];
        if (!def) continue;
        if (pickupModeRef.current && Math.hypot(px - (f.x + 0.5), py - (f.y + 0.5)) <= 2.1) {
          return { label: `[E] Pick Up ${def.name}`, type: 'pickup_furn' as const, uid: f.uid };
        }
        if (def.interactiveAction && Math.hypot(px - (f.x + def.width * 0.5), py - (f.y + def.height * 0.5)) <= 2.0) {
          const actionLabels: Record<string, string> = {
            sleep: '[E] Sleep Until Morning',
            cook: '[E] Cook at Stove',
            craft: '[E] Craft at Desk',
            sit: `[E] Sit on ${def.name}`,
            read: '[E] Read Field Notes',
            photo_wall: '[E] View Photo Album',
          };
          return {
            label: actionLabels[def.interactiveAction] ?? `[E] Use ${def.name}`,
            type: 'use_furn' as const,
            action: def.interactiveAction,
          };
        }
      }
      return null;
    }

    // World interactions
    if (Math.hypot(px - worldMap.cottageDoorWorld.x - 0.5, py - worldMap.cottageDoorWorld.y - 0.3) <= 1.7) {
      return { label: '[E] Enter Cottage', type: 'enter_cottage' as const };
    }

    // Wooden Shipping Bin beside cottage clearing
    if (Math.hypot(px - SHIPPING_BIN_POS.x - 0.5, py - SHIPPING_BIN_POS.y - 0.5) <= 1.9) {
      return { label: '[E] 📦 Open Shipping Bin', type: 'open_ship' as const };
    }

    // Nearby NPC
    for (const npc of save.npcs) {
      if (Math.hypot(px - npc.x, py - npc.y) <= 2.1) {
        const def = NPCS.find((d) => d.id === npc.id);
        if (def) return { label: `[E] Talk to ${def.name}`, type: 'talk_npc' as const, npcId: def.id };
      }
    }

    // Nearby Restoration Site
    for (const site of RESTORATION_SITES) {
      if (!save.restorations[site.id] && Math.hypot(px - site.x - 0.5, py - site.y - 0.5) <= 2.6) {
        const ready = canRestoreSite(save, site.id);
        return {
          label: ready ? `[E] Restore ${site.name}` : `${site.name} (Check Journal for Materials)`,
          type: 'restore_site' as const,
          siteId: site.id,
        };
      }
    }

    // Ripe crop in front or underfoot
    const checkCoords = [
      [targetTx, targetTy],
      [Math.floor(px), Math.floor(py)],
    ];
    for (const [cx, cy] of checkCoords) {
      const crop = save.crops.find((c) => c.x === cx && c.y === cy);
      if (crop) {
        const cDef = CROPS[crop.cropId];
        if (cDef && crop.stage >= cDef.growthStages) {
          return { label: `[E] Harvest ${cDef.name}`, type: 'harvest' as const, x: cx, y: cy };
        }
      }
    }

    // Outdoor pickup / interactive furniture (incl. Artisan Machines!)
    for (const f of save.placedFurniture) {
      if (f.scene !== 'world') continue;
      const def = FURNITURE[f.furnitureId];
      if (!def) continue;
      if (pickupModeRef.current && Math.hypot(px - (f.x + 0.5), py - (f.y + 0.5)) <= 2.1) {
        return { label: `[E] Pick Up ${def.name}`, type: 'pickup_furn' as const, uid: f.uid };
      }
      if (def.interactiveAction === 'artisan' && Math.hypot(px - (f.x + 0.5), py - (f.y + 0.5)) <= 1.95) {
        const job = save.artisanJobs?.[f.uid];
        if (job?.ready) {
          const out = ITEMS[job.outputItemId];
          return {
            label: `[E] Collect ${out?.emoji ?? '✨'} ${out?.name ?? 'Artisan Good'}`,
            type: 'use_artisan' as const,
            uid: f.uid,
            furnitureId: f.furnitureId,
          };
        }
        return {
          label: job
            ? `${def.emoji} Crafting (${Math.round((job.progressMinutes / Math.max(1, job.durationMinutes)) * 100)}%)`
            : `[E] ${def.emoji} Load ${def.name}`,
          type: 'use_artisan' as const,
          uid: f.uid,
          furnitureId: f.furnitureId,
        };
      }
      if (def.interactiveAction === 'sit' && Math.hypot(px - (f.x + 0.5), py - (f.y + 0.5)) <= 1.8) {
        return { label: `[E] Sit on ${def.name}`, type: 'use_furn' as const, action: 'sit' };
      }
    }

    // World Props (forage, workbench, bell, signpost, message_bottle, bench)
    for (const prop of worldMap.props) {
      if (Math.hypot(px - prop.x - 0.5, py - prop.y - 0.5) <= 1.75) {
        if (prop.kind === 'workbench') return { label: '[E] Use Workbench', type: 'open_craft' as const };
        if (prop.kind === 'bell') return { label: '[E] Ring Brass Bell', type: 'ring_bell' as const };
        if (prop.kind === 'bench') return { label: '[E] Sit & Watch Valley', type: 'use_furn' as const, action: 'sit' };
        if (prop.kind === 'signpost' && prop.label) return { label: `[E] Read Sign`, type: 'read_prop' as const, message: prop.label };
        if (prop.kind === 'message_bottle' && prop.secretMessage) {
          return { label: '[E] Open Message Bottle', type: 'read_prop' as const, message: prop.secretMessage };
        }
        if (prop.harvestableItemId && !(save.propCooldowns[prop.uid] > 0)) {
          const itemDef = ITEMS[prop.harvestableItemId];
          return {
            label: `[E] Gather ${itemDef?.name ?? 'Item'}`,
            type: 'gather_prop' as const,
            propUid: prop.uid,
            itemId: prop.harvestableItemId,
            x: prop.x,
            y: prop.y,
          };
        }
      }
    }

    // Friendly wildlife pet / feed
    for (const w of wildlifeRef.current) {
      if (Math.hypot(px - w.x, py - w.y) <= 1.8) {
        const sp = SPECIES[w.speciesId];
        if (sp) return { label: `[E] Greet ${sp.name}`, type: 'greet_wildlife' as const, uid: w.uid };
      }
    }

    return null;
  }, [worldMap]);

  // Execute tool or interaction
  const handleActionOrInteract = useCallback(
    (preferTool: boolean, tileOverride?: { x: number; y: number }) => {
      if (phaseRef.current !== 'playing' || modalRef.current !== null) return;
      const save = saveRef.current;
      audioEngine.unlock();

      const facing = getFacingOffset(save.playerPos.facing);
      const tx = tileOverride?.x ?? Math.floor(save.playerPos.x + facing.dx * 0.95);
      const ty = tileOverride?.y ?? Math.floor(save.playerPos.y + facing.dy * 0.95);

      // Context interaction first unless explicitly using a tile tool via click
      const nearest = findNearestInteraction();
      if (nearest && (!preferTool || nearest.type === 'enter_cottage' || nearest.type === 'exit_cottage' || nearest.type === 'talk_npc' || nearest.type === 'harvest' || nearest.type === 'restore_site' || nearest.type === 'pickup_furn')) {
        if (nearest.type === 'enter_cottage') {
          save.playerPos.scene = 'cottage';
          save.playerPos.x = worldMap.cottageSpawnInside.x;
          save.playerPos.y = worldMap.cottageSpawnInside.y;
          save.playerPos.facing = 'up';
          audioEngine.playUiClick();
          bumpUi();
          return;
        }
        if (nearest.type === 'exit_cottage') {
          save.playerPos.scene = 'world';
          save.playerPos.x = worldMap.cottageSpawnOutside.x;
          save.playerPos.y = worldMap.cottageSpawnOutside.y;
          save.playerPos.facing = 'down';
          audioEngine.playUiClick();
          bumpUi();
          return;
        }
        if (nearest.type === 'talk_npc') {
          const def = NPCS.find((d) => d.id === nearest.npcId);
          const st = save.npcs.find((n) => n.id === nearest.npcId);
          if (def && st) {
            const pool = def.greetings[save.season] ?? def.chatLines;
            const line = pool[Math.floor(Math.random() * pool.length)];
            if (!st.talkedToday) {
              st.talkedToday = true;
              st.friendship = Math.min(100, st.friendship + 5);
              st.hearts = Math.min(5, Math.floor(st.friendship / 20));
              addProgressionXp(save, 'community', 8);
            }
            setDialogueState({ npcDef: def, text: line });
            setActiveModal('dialogue');
            audioEngine.playUiClick();
            bumpUi();
          }
          return;
        }
        if (nearest.type === 'restore_site') {
          const res = completeRestorationSite(save, nearest.siteId);
          if (res.ok) {
            audioEngine.playDiscover();
            burstParticles(save.playerPos.x, save.playerPos.y, 'sparkle', '#f7d86b', 22);
            syncWildlifePopulation();
            saveGameToLocalStorage(save);
          }
          showToast(res.message);
          bumpUi();
          return;
        }
        if (nearest.type === 'harvest') {
          const res = harvestCropAt(save, nearest.x, nearest.y);
          if (res.ok) {
            audioEngine.playHarvest();
            burstParticles(nearest.x + 0.5, nearest.y + 0.5, 'sparkle', '#fff3a1', 14);
            playerAnimRef.current.action = 'celebrate';
            playerAnimRef.current.actionTimer = 0.45;
          }
          showToast(res.message);
          bumpUi();
          return;
        }
        if (nearest.type === 'pickup_furn') {
          const res = pickupFurniture(save, nearest.uid);
          if (res.ok) audioEngine.playUiClick();
          showToast(res.message);
          bumpUi();
          return;
        }
        if (nearest.type === 'open_ship') {
          audioEngine.playUiClick();
          setShopTab('ship');
          setActiveModal('shop');
          return;
        }
        if (nearest.type === 'use_artisan') {
          const existing = save.artisanJobs[nearest.uid];
          if (existing?.ready) {
            addItemToInventory(save.inventory, existing.outputItemId, 1);
            const outDef = ITEMS[existing.outputItemId];
            delete save.artisanJobs[nearest.uid];
            addProgressionXp(save, 'crafter', 22);
            audioEngine.playHarvest();
            burstParticles(save.playerPos.x, save.playerPos.y - 0.3, 'sparkle', '#f7d86b', 16);
            playerAnimRef.current.action = 'celebrate';
            playerAnimRef.current.actionTimer = 0.4;
            showToast(`✨ Collected ${outDef?.emoji ?? ''} ${outDef?.name ?? 'Artisan Good'}!`);
            bumpUi();
            return;
          }
          if (existing) {
            const pct = Math.round((existing.progressMinutes / Math.max(1, existing.durationMinutes)) * 100);
            showToast(`⏳ Still crafting... (${pct}%)`);
            return;
          }
          if (nearest.furnitureId === 'beehive') {
            showToast('🐝 Bees are happily gathering pollen nearby!');
            return;
          }
          // Try selected hotbar slot first, otherwise find any compatible crop/herb in backpack
          let chosenIdx = -1;
          let recipe: { outputItemId: string; durationMinutes: number } | null = null;
          const held = save.inventory[save.selectedHotbarIndex];
          if (held) {
            const tryHeld = getArtisanInputOutput(nearest.furnitureId, held.itemId);
            if (tryHeld) {
              chosenIdx = save.selectedHotbarIndex;
              recipe = tryHeld;
            }
          }
          if (chosenIdx === -1) {
            for (let i = 0; i < save.inventory.length; i++) {
              const s = save.inventory[i];
              if (!s) continue;
              const cand = getArtisanInputOutput(nearest.furnitureId, s.itemId);
              if (cand) {
                chosenIdx = i;
                recipe = cand;
                break;
              }
            }
          }
          if (chosenIdx >= 0 && recipe) {
            const used = save.inventory[chosenIdx]!;
            const usedName = ITEMS[used.itemId]?.name ?? used.itemId;
            used.count -= 1;
            if (used.count <= 0) save.inventory[chosenIdx] = null;
            save.artisanJobs[nearest.uid] = {
              machineUid: nearest.uid,
              inputItemId: used.itemId,
              outputItemId: recipe.outputItemId,
              progressMinutes: 0,
              durationMinutes: recipe.durationMinutes,
              ready: false,
            };
            audioEngine.playPlant();
            burstParticles(save.playerPos.x, save.playerPos.y, 'sparkle', '#f2b866', 10);
            showToast(`🫙 Loaded ${usedName}! Check back soon for ${ITEMS[recipe.outputItemId]?.name}.`);
            bumpUi();
          } else {
            showToast(
              nearest.furnitureId === 'preserves_jar'
                ? 'Carry a crop or fruit (like strawberry/apple) to make jam!'
                : 'Carry lavender, sunflower, mushroom, or honey to brew tea!'
            );
          }
          return;
        }
        if (nearest.type === 'use_furn') {
          if (nearest.action === 'sleep') {
            const { summary } = sleepToNextMorning(save);
            syncWildlifePopulation();
            audioEngine.playDiscover();
            saveGameToLocalStorage(save);
            setDaySummary(summary);
            setActiveModal('day_summary');
            bumpUi();
            return;
          }
          if (nearest.action === 'cook') {
            setCraftTab('kitchen');
            setActiveModal('bag');
            return;
          }
          if (nearest.action === 'craft') {
            setCraftTab('workbench');
            setActiveModal('bag');
            return;
          }
          if (nearest.action === 'photo_wall') {
            setJournalTab('photos');
            setActiveModal('journal');
            return;
          }
          if (nearest.action === 'sit') {
            playerAnimRef.current.action = 'sit';
            playerAnimRef.current.actionTimer = 2.4;
            showToast('Resting peacefully...');
            return;
          }
          if (nearest.action === 'read') {
            setJournalTab('wildlife');
            setActiveModal('journal');
            return;
          }
        }
        if (nearest.type === 'open_craft') {
          setCraftTab('workbench');
          setActiveModal('bag');
          return;
        }
        if (nearest.type === 'ring_bell') {
          audioEngine.playBell();
          burstParticles(save.playerPos.x, save.playerPos.y - 0.5, 'sparkle', '#f5d25d', 10);
          speechBubblesRef.current.push({ x: save.playerPos.x, y: save.playerPos.y, text: '🔔 Ding-dong!', ttl: 2 });
          return;
        }
        if (nearest.type === 'read_prop') {
          audioEngine.playUiClick();
          showToast(nearest.message);
          return;
        }
        if (nearest.type === 'gather_prop') {
          addItemToInventory(save.inventory, nearest.itemId, 1);
          save.propCooldowns[nearest.propUid] = 480; // regrows next day
          const it = ITEMS[nearest.itemId];
          if (it?.category === 'collectible' && !save.discoveredCollectibles.includes(it.id)) {
            save.discoveredCollectibles.push(it.id);
            addProgressionXp(save, 'explorer', 15);
          } else {
            addProgressionXp(save, 'explorer', 5);
          }
          audioEngine.playHarvest();
          burstParticles(nearest.x + 0.5, nearest.y + 0.5, 'sparkle', '#b8e89b', 8);
          playerAnimRef.current.action = 'pickup';
          playerAnimRef.current.actionTimer = 0.35;
          showToast(`Gathered ${it?.emoji ?? ''} ${it?.name ?? nearest.itemId}`);
          bumpUi();
          return;
        }
        if (nearest.type === 'greet_wildlife') {
          const w = wildlifeRef.current.find((e) => e.uid === nearest.uid);
          if (w) {
            const sp = SPECIES[w.speciesId];
            const slot = save.inventory[save.selectedHotbarIndex];
            const fedFavorite = slot && sp?.preferredFoodIds.includes(slot.itemId);
            if (fedFavorite && slot) {
              removeItemFromInventory(save.inventory, slot.itemId, 1);
              w.friendship = Math.min(100, w.friendship + 35);
              showToast(`Offered ${ITEMS[slot.itemId]?.name} to ${sp.name}! 💚`);
            } else {
              w.friendship = Math.min(100, w.friendship + 15);
              showToast(`Gently petted ${sp?.name ?? 'creature'}!`);
            }
            if (sp && !save.discoveredSpecies.includes(sp.id)) {
              save.discoveredSpecies.push(sp.id);
              addProgressionXp(save, 'naturalist', 20);
            }
            burstParticles(w.x, w.y - 0.3, 'heart', '#f2798f', 6);
            playerAnimRef.current.action = 'pet';
            playerAnimRef.current.actionTimer = 0.45;
            audioEngine.playPlant();
            bumpUi();
            return;
          }
        }
      }

      // Otherwise use selected Hotbar tool/item!
      const slot = save.inventory[save.selectedHotbarIndex];
      const item = slot ? ITEMS[slot.itemId] : null;
      if (!item) return;

      if (item.id === 'tool_hoe') {
        const targets: [number, number][] = [[tx, ty]];
        if (save.toolTier === 2) {
          targets.push([tx + facing.dx, ty + facing.dy], [tx + facing.dx * 2, ty + facing.dy * 2]);
        } else if (save.toolTier === 3) {
          for (let oy = -1; oy <= 1; oy++) {
            for (let ox = -1; ox <= 1; ox++) {
              if (ox !== 0 || oy !== 0) targets.push([tx + ox, ty + oy]);
            }
          }
        }
        let anyOk = false;
        let lastMsg = '';
        for (const [cx, cy] of targets) {
          const res = tillTile(save, worldMap, cx, cy);
          lastMsg = res.message;
          if (res.ok) {
            anyOk = true;
            burstParticles(cx + 0.5, cy + 0.5, 'dust', '#8f6747', 5);
          }
        }
        if (anyOk) {
          audioEngine.playTill();
          playerAnimRef.current.action = 'plant';
          playerAnimRef.current.actionTimer = 0.3;
        }
        showToast(save.toolTier > 1 && anyOk ? `⚒️ Tilled ${targets.length > 1 ? 'garden patch' : 'soil'}!` : lastMsg);
        bumpUi();
      } else if (item.id === 'tool_can') {
        const targets: [number, number][] = [[tx, ty]];
        if (save.toolTier === 2) {
          targets.push([tx + facing.dx, ty + facing.dy], [tx + facing.dx * 2, ty + facing.dy * 2]);
        } else if (save.toolTier === 3) {
          for (let oy = -1; oy <= 1; oy++) {
            for (let ox = -1; ox <= 1; ox++) {
              if (ox !== 0 || oy !== 0) targets.push([tx + ox, ty + oy]);
            }
          }
        }
        let wateredCount = 0;
        let lastMsg = '';
        for (const [cx, cy] of targets) {
          const res = waterCropAt(save, cx, cy);
          lastMsg = res.message;
          if (res.ok) {
            wateredCount += 1;
            burstParticles(cx + 0.5, cy + 0.4, 'water', '#80d0eb', 7);
          }
        }
        if (wateredCount > 0) {
          audioEngine.playWater();
          playerAnimRef.current.action = 'water';
          playerAnimRef.current.actionTimer = 0.4;
        }
        showToast(wateredCount > 1 ? `💦 Watered ${wateredCount} plants!` : lastMsg);
        bumpUi();
      } else if (item.category === 'seed') {
        const res = plantCrop(save, worldMap, tx, ty, item.id);
        if (res.ok) {
          audioEngine.playPlant();
          burstParticles(tx + 0.5, ty + 0.5, 'sparkle', '#9de077', 8);
          playerAnimRef.current.action = 'plant';
          playerAnimRef.current.actionTimer = 0.35;
        }
        showToast(res.message);
        bumpUi();
      } else if (item.id === 'tool_camera') {
        snapPhoto();
      } else if (item.id === 'tool_rod') {
        if (save.playerPos.scene !== 'world') {
          showToast('Cast your line outdoors by a lake or river!');
          return;
        }
        const checkTiles = [
          [tx, ty],
          [Math.floor(save.playerPos.x + facing.dx * 1.6), Math.floor(save.playerPos.y + facing.dy * 1.6)],
        ];
        const nearWater = checkTiles.some(([wx, wy]) => {
          const t = save.tileOverrides[`${wx},${wy}`] ?? worldMap.tiles[wy]?.[wx];
          return t ? isWaterTile(t) : false;
        });
        if (!nearWater) {
          showToast('Face a pond, river, or Moonmilk Lake to fish!');
          return;
        }
        audioEngine.playFishSplash();
        playerAnimRef.current.action = 'fish';
        playerAnimRef.current.actionTimer = 1.0;
        const reg = getRegionAt(save.playerPos.x, save.playerPos.y);
        const period = getTimePeriod(save.minuteOfDay);
        let fishId = 'fish_minnow';
        if (reg === 'moonmilk' && (period === 'night' || period === 'evening')) fishId = 'fish_moon_trout';
        else if (save.restorations.rest_pebble_fountain && Math.random() < 0.35) fishId = 'fish_golden_koi';
        else if (Math.random() < 0.55) fishId = 'fish_moss_carp';
        setFishingTargetId(fishId);
        setActiveModal('fishing');
      } else if (item.id === 'tool_net') {
        playerAnimRef.current.action = 'net';
        playerAnimRef.current.actionTimer = 0.35;
        const bugTarget = wildlifeRef.current.find(
          (w) =>
            Math.hypot(w.x - save.playerPos.x, w.y - save.playerPos.y) <= 2.4 &&
            (w.speciesId === 'sun_butterfly' || w.speciesId === 'lantern_moth_creature')
        );
        const reg = getRegionAt(save.playerPos.x, save.playerPos.y);
        const bugId = bugTarget
          ? bugTarget.speciesId === 'lantern_moth_creature'
            ? 'bug_lantern_moth'
            : 'bug_sun_butterfly'
          : reg === 'fernwhisper'
          ? 'bug_jewel_beetle'
          : 'bug_cloud_ladybug';
        if (bugTarget || Math.random() < 0.5) {
          addItemToInventory(save.inventory, bugId, 1);
          if (!save.discoveredBugs.includes(bugId)) save.discoveredBugs.push(bugId);
          addProgressionXp(save, 'naturalist', 14);
          audioEngine.playHarvest();
          showToast(`Caught ${ITEMS[bugId]?.emoji ?? '🦋'} ${ITEMS[bugId]?.name ?? ''}!`);
          bumpUi();
        } else {
          showToast('Swished the net! Walk closer to fluttering insects.');
        }
      } else if (item.id === 'tool_editor') {
        const action = applyWorldEdit(save, worldMap, tx, ty, selectedBrushRef.current);
        if (action) {
          undoStackRef.current.push(action);
          redoStackRef.current = [];
          audioEngine.playTill();
          burstParticles(tx + 0.5, ty + 0.5, 'sparkle', '#f5d25d', 6);
          bumpUi();
        }
      } else if (item.furnitureId) {
        const res = placeFurnitureFromInventory(
          save,
          worldMap,
          item.id,
          tx,
          ty,
          placementRotRef.current
        );
        if (res.ok) {
          audioEngine.playCraft();
          burstParticles(tx + 0.5, ty + 0.5, 'sparkle', '#d8f0b8', 8);
          syncWildlifePopulation();
        }
        showToast(res.message);
        bumpUi();
      } else if (item.edible) {
        removeItemFromInventory(save.inventory, item.id, 1);
        playerAnimRef.current.action = 'eat';
        playerAnimRef.current.actionTimer = 0.5;
        audioEngine.playHarvest();
        showToast(`Enjoyed ${item.emoji} ${item.name}! Cozy vibes +1`);
        bumpUi();
      }
    },
    [bumpUi, burstParticles, findNearestInteraction, showToast, snapPhoto, syncWildlifePopulation, worldMap]
  );

  // Unified Keyboard Input Hub
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }

      if (phaseRef.current === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startGame(!hasSave);
        }
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        if (modalRef.current !== null) {
          setActiveModal(null);
          setPhase('playing');
        } else if (phaseRef.current === 'playing') {
          setPhase('paused');
          setActiveModal('pause');
        } else if (phaseRef.current === 'paused') {
          setActiveModal(null);
          setPhase('playing');
        }
        return;
      }

      if (modalRef.current !== null) return;

      // Hotbar 1-9
      if (e.key >= '1' && e.key <= '9') {
        saveRef.current.selectedHotbarIndex = Number(e.key) - 1;
        audioEngine.playUiClick();
        bumpUi();
        return;
      }

      if (e.code === 'KeyI') {
        setCraftTab('bag');
        setActiveModal('bag');
        return;
      }
      if (e.code === 'KeyC') {
        setCraftTab('workbench');
        setActiveModal('bag');
        return;
      }
      if (e.code === 'KeyJ') {
        setActiveModal('journal');
        return;
      }
      if (e.code === 'KeyB') {
        setShopTab('market');
        setActiveModal('shop');
        return;
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        setActiveModal('map');
        return;
      }
      if (e.code === 'KeyM') {
        saveRef.current.audio.muted = !saveRef.current.audio.muted;
        audioEngine.updateSettings(saveRef.current.audio);
        bumpUi();
        return;
      }
      if (e.code === 'KeyR') {
        setPlacementRotation((r) => ((r + 1) % 4) as 0 | 1 | 2 | 3);
        return;
      }
      if (e.code === 'KeyX') {
        setPickupMode((v) => !v);
        return;
      }
      if (e.code === 'KeyZ') {
        const last = undoStackRef.current.pop();
        if (last) {
          revertWorldEdit(saveRef.current, last);
          redoStackRef.current.push(last);
          bumpUi();
        }
        return;
      }
      if (e.code === 'KeyY') {
        const next = redoStackRef.current.pop();
        if (next) {
          const applied = applyWorldEdit(saveRef.current, worldMap, next.x, next.y, next.nextTile);
          if (applied) undoStackRef.current.push(applied);
          bumpUi();
        }
        return;
      }

      if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) {
        e.preventDefault();
        handleActionOrInteract(false);
        return;
      }

      keysPressedRef.current.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.code);
    };

    const clearHeld = () => {
      keysPressedRef.current.clear();
      touchMoveRef.current = { dx: 0, dy: 0 };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', clearHeld);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', clearHeld);
    };
  }, [bumpUi, handleActionOrInteract, hasSave, startGame, worldMap]);

  // Isolated 60fps Simulation & Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      // Crisp 2x pixel-art resolution: 4x faster rendering + authentic pixel aesthetic
      canvas.width = Math.max(320, Math.floor(window.innerWidth / 2));
      canvas.height = Math.max(240, Math.floor(window.innerHeight / 2));
    };
    resize();
    window.addEventListener('resize', resize);

    let lastTime = performance.now();
    let lastRenderAt = 0;
    let lastRenderCostMs = 0;
    let rafId = 0;
    let lastShownMinute = -1;
    let lastPrompt: string | null = null;
    let ambientParticleAccum = 0;
    let nextDynamicWeatherMin = saveRef.current.minuteOfDay + 260;

    const step = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      const timeSec = now / 1000;
      const save = saveRef.current;
      const anim = playerAnimRef.current;
      const minRenderGapMs = Math.min(60, Math.max(32, lastRenderCostMs * 1.45));

      if (phaseRef.current === 'title') {
        // Frame the mossy cottage and clearing cleanly in the right two-thirds of the title screen
        cameraRef.current.x = 20.5 + Math.sin(timeSec * 0.14) * 1.8;
        cameraRef.current.y = 20.0 + Math.cos(timeSec * 0.1) * 1.0;
        cameraRef.current.zoom = 0.75;
      } else if (phaseRef.current === 'playing') {
        // Advance game clock gently (~1 game minute per real second)
        if (modalRef.current === null) {
          advanceGameMinutes(save, dt * 1.15);
        }

        // Player Movement
        if (modalRef.current === null) {
          let mx = touchMoveRef.current.dx;
          let my = touchMoveRef.current.dy;
          const k = keysPressedRef.current;
          if (k.has('KeyW') || k.has('ArrowUp')) my -= 1;
          if (k.has('KeyS') || k.has('ArrowDown')) my += 1;
          if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
          if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;

          const running = k.has('ShiftLeft') || k.has('ShiftRight');
          const speed = running ? 6.8 : 4.5;

          if (mx !== 0 || my !== 0) {
            const len = Math.hypot(mx, my);
            mx /= len;
            my /= len;

            if (Math.abs(mx) > Math.abs(my)) {
              save.playerPos.facing = mx < 0 ? 'left' : 'right';
            } else {
              save.playerPos.facing = my < 0 ? 'up' : 'down';
            }

            const nextX = save.playerPos.x + mx * speed * dt;
            const nextY = save.playerPos.y + my * speed * dt;

            const canStep = (cx: number, cy: number) => {
              const tx = Math.floor(cx);
              const ty = Math.floor(cy);
              if (save.playerPos.scene === 'cottage') {
                if (!isWalkableCottageTile(tx, ty)) return false;
              } else {
                if (!isWalkableWorldTile(worldMap, save.tileOverrides, tx, ty)) return false;
              }
              // Solid furniture collision
              for (const f of save.placedFurniture) {
                if (f.scene !== save.playerPos.scene) continue;
                const def = FURNITURE[f.furnitureId];
                if (!def?.solid) continue;
                const fw = f.rotation % 2 === 1 && def.rotatable ? def.height : def.width;
                const fh = f.rotation % 2 === 1 && def.rotatable ? def.width : def.height;
                if (cx > f.x + 0.15 && cx < f.x + fw - 0.15 && cy > f.y + 0.15 && cy < f.y + fh - 0.15) {
                  return false;
                }
              }
              return true;
            };

            let moved = false;
            if (canStep(nextX, save.playerPos.y)) {
              save.playerPos.x = nextX;
              moved = true;
            }
            if (canStep(save.playerPos.x, nextY)) {
              save.playerPos.y = nextY;
              moved = true;
            }

            if (moved) {
              anim.animDist += speed * dt;
              anim.stepSoundAccum += speed * dt;
              if (anim.actionTimer <= 0) anim.action = running ? 'run' : 'walk';
              if (anim.stepSoundAccum >= 1.55) {
                anim.stepSoundAccum = 0;
                const tile =
                  save.playerPos.scene === 'cottage'
                    ? 'wood_bridge'
                    : save.tileOverrides[`${Math.floor(save.playerPos.x)},${Math.floor(save.playerPos.y)}`] ??
                      worldMap.tiles[Math.floor(save.playerPos.y)]?.[Math.floor(save.playerPos.x)] ??
                      'grass';
                audioEngine.playStep(
                  tile === 'shallow_water'
                    ? 'water'
                    : tile === 'stone_path' || tile === 'cobble_plaza'
                    ? 'stone'
                    : tile === 'wood_bridge'
                    ? 'wood'
                    : 'grass'
                );
                // Cozy footstep puffs (snowflakes, fallen leaves, water splashes, or dust!)
                if (save.playerPos.scene === 'world') {
                  const puffColor =
                    tile === 'shallow_water'
                      ? '#d9f4ff'
                      : atmosphereRef.current.snowCover > 0.45
                      ? '#edf7fa'
                      : atmosphereRef.current.leafCover > 0.45
                      ? '#e88b43'
                      : '#d6caa8';
                  spawnParticle(particlesRef.current, particleCursorRef.current, {
                    x: save.playerPos.x + (Math.random() - 0.5) * 0.25,
                    y: save.playerPos.y + 0.25,
                    vx: (Math.random() - 0.5) * 0.6,
                    vy: -0.4 - Math.random() * 0.3,
                    life: 0.38,
                    maxLife: 0.38,
                    size: tile === 'shallow_water' ? 3 : running ? 3.5 : 2.5,
                    color: puffColor,
                    kind: tile === 'shallow_water' ? 'ripple' : 'dust',
                  });
                }
              }
            }
          } else if (anim.actionTimer <= 0) {
            anim.action = 'idle';
          }

          // Check Landmark discovery
          if (save.playerPos.scene === 'world') {
            for (const lm of INITIAL_LANDMARKS) {
              if (!save.landmarks[lm.id] && Math.hypot(save.playerPos.x - lm.x, save.playerPos.y - lm.y) <= 5.5) {
                save.landmarks[lm.id] = true;
                addProgressionXp(save, 'explorer', 30);
                audioEngine.playDiscover();
                showToast(`🧭 Discovered ${lm.name}!`);
                bumpUi();
              }
            }
          }
        }

        if (anim.actionTimer > 0) {
          anim.actionTimer -= dt;
          if (anim.actionTimer <= 0) anim.action = 'idle';
        }
        anim.squash.x += (1 - anim.squash.x) * Math.min(1, dt * 10);
        anim.squash.y += (1 - anim.squash.y) * Math.min(1, dt * 10);

        // Smooth camera follow with full-frame cottage fit so mahogany border & doorway always clear HUD/hotbar
        const isCottage = save.playerPos.scene === 'cottage';
        const targetCamX = isCottage ? COTTAGE_WIDTH * 0.5 : save.playerPos.x;
        const targetCamY = isCottage ? COTTAGE_HEIGHT * 0.5 + 0.55 : save.playerPos.y;
        cameraRef.current.x += (targetCamX - cameraRef.current.x) * Math.min(1, dt * 8);
        cameraRef.current.y += (targetCamY - cameraRef.current.y) * Math.min(1, dt * 8);
        if (isCottage) {
          const fitW = (canvas.width - 72) / (COTTAGE_WIDTH * TILE_SIZE);
          const fitH = (canvas.height - 96) / (COTTAGE_HEIGHT * TILE_SIZE);
          cameraRef.current.zoom = Math.max(0.55, Math.min(0.84, Math.min(fitW, fitH)));
        } else {
          cameraRef.current.zoom = 0.75;
        }

        // Wildlife AI update
        for (const w of wildlifeRef.current) {
          const sp = SPECIES[w.speciesId];
          if (!sp) continue;
          w.animPhase += dt * 2.5;
          w.stateTimer -= dt;

          const distToPlayer = Math.hypot(w.x - save.playerPos.x, w.y - save.playerPos.y);
          if (save.companionSpeciesId === w.speciesId && w.friendship >= 25) {
            if (distToPlayer > 2.2) {
              w.targetX = save.playerPos.x - 1.2;
              w.targetY = save.playerPos.y + 0.8;
              w.state = 'approach';
            } else {
              w.state = 'rest';
            }
          } else if (sp.temperament === 'shy' && distToPlayer < 2.3 && w.friendship < 30) {
            const awayX = w.x - save.playerPos.x;
            const awayY = w.y - save.playerPos.y;
            const len = Math.max(0.1, Math.hypot(awayX, awayY));
            w.targetX = w.x + (awayX / len) * 5;
            w.targetY = w.y + (awayY / len) * 5;
            w.state = 'flee';
            w.stateTimer = 1.6;
          } else if (w.stateTimer <= 0) {
            w.state = Math.random() < 0.35 ? 'rest' : 'wander';
            w.stateTimer = 1.8 + Math.random() * 3.5;
            if (w.state === 'wander') {
              w.targetX = Math.max(3, Math.min(worldMap.width - 4, w.x + (Math.random() - 0.5) * 6));
              w.targetY = Math.max(3, Math.min(worldMap.height - 4, w.y + (Math.random() - 0.5) * 6));
            }
          }

          if (w.state !== 'rest') {
            const dx = w.targetX - w.x;
            const dy = w.targetY - w.y;
            const d = Math.hypot(dx, dy);
            if (d > 0.15) {
              const spd = w.state === 'flee' ? 3.4 : sp.behavior === 'flutter' ? 2.2 : 1.4;
              const nx = w.x + (dx / d) * spd * dt;
              const ny = w.y + (dy / d) * spd * dt;
              const canMove =
                sp.behavior === 'flutter' ||
                sp.behavior === 'drift' ||
                sp.behavior === 'swim'
                  ? true
                  : isWalkableWorldTile(worldMap, save.tileOverrides, Math.floor(nx), Math.floor(ny));
              if (canMove) {
                w.x = nx;
                w.y = ny;
                w.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
              } else {
                w.state = 'rest';
              }
            }
          }
        }

        // NPC schedule positions
        const period = getTimePeriod(save.minuteOfDay);
        for (const npc of save.npcs) {
          const def = NPCS.find((d) => d.id === npc.id);
          if (!def) continue;
          const target = period === 'morning' ? def.homePos : period === 'evening' || period === 'night' ? def.eveningPos : def.dayPos;
          const dx = target.x - npc.x;
          const dy = target.y - npc.y;
          const d = Math.hypot(dx, dy);
          if (d > 0.15) {
            npc.x += (dx / d) * 1.4 * dt;
            npc.y += (dy / d) * 1.4 * dt;
          }
        }

        // Update audio environment
        const isNight = save.minuteOfDay >= 1140 || save.minuteOfDay < 340;
        audioEngine.setEnvironment(
          getRegionAt(save.playerPos.x, save.playerPos.y),
          save.weather,
          isNight,
          phaseRef.current !== 'playing'
        );
      }

      // Smooth dynamic seasonal & weather atmosphere interpolation
      updateWeatherAtmosphere(atmosphereRef.current, save.season, save.weather, dt);

      // Gentle automatic intra-day dynamic weather transitions (every ~4.5 game hours)
      if (phaseRef.current === 'playing' && modalRef.current === null && save.minuteOfDay >= nextDynamicWeatherMin) {
        const nextW = getNextDynamicWeather(save.weather, save.season, Math.random());
        save.weather = nextW;
        nextDynamicWeatherMin = save.minuteOfDay + 240 + Math.random() * 140;
        if (nextDynamicWeatherMin >= 1440) nextDynamicWeatherMin -= 1440;
        showToast(`${getWeatherEmoji(nextW)} Weather shifting to ${nextW}`);
        bumpUi();
      }

      // Lush ambient seasonal weather particles (falling autumn leaves, winter snowflakes, spring petals, rain, fireflies)
      ambientParticleAccum += dt;
      if (ambientParticleAccum >= 0.13 && save.playerPos.scene === 'world') {
        ambientParticleAccum = 0;
        const cx = cameraRef.current.x;
        const cy = cameraRef.current.y;
        const atm = atmosphereRef.current;
        const wind = getWindGust(atm, timeSec);
        const isNight = save.minuteOfDay >= 1170 || save.minuteOfDay < 330;
        const palette = getSeasonalParticleColors(save.season, save.weather);

        if (save.weather === 'Rainy' || save.weather === 'Stormy') {
          const dropCount = save.weather === 'Stormy' ? 6 : 4;
          for (let i = 0; i < dropCount; i++) {
            spawnParticle(particlesRef.current, particleCursorRef.current, {
              x: cx + (Math.random() - 0.5) * 32 + wind * 2,
              y: cy - 11 + Math.random() * 14,
              vx: -1.8 - wind * 2.4,
              vy: 9.5 + Math.random() * 2.5,
              life: 0.9,
              maxLife: 0.9,
              size: 2,
              color: '#b8e0f5',
              kind: 'rain',
            });
          }
          if (Math.random() < 0.4) {
            spawnParticle(particlesRef.current, particleCursorRef.current, {
              x: cx + (Math.random() - 0.5) * 24,
              y: cy + (Math.random() - 0.5) * 14,
              vx: 0,
              vy: 0,
              life: 0.45,
              maxLife: 0.45,
              size: 4,
              color: '#d8f2ff',
              kind: 'ripple',
            });
          }
        }

        if (save.weather === 'Snowy' || save.season === 'Winter') {
          const flakeCount = save.weather === 'Snowy' ? 4 : 2;
          for (let i = 0; i < flakeCount; i++) {
            const isCrystal = Math.random() < 0.28;
            spawnParticle(particlesRef.current, particleCursorRef.current, {
              x: cx + (Math.random() - 0.5) * 34 - wind * 3,
              y: cy - 11 + Math.random() * 5,
              vx: wind * 1.4 + (Math.random() - 0.5) * 0.6,
              vy: 1.5 + Math.random() * 1.2,
              life: 4.5,
              maxLife: 4.5,
              size: isCrystal ? 3.5 : 1.6 + Math.random() * 1.4,
              color: palette[i % palette.length],
              kind: 'snow',
            });
          }
        } else if (save.season === 'Autumn') {
          // Iconic swirling golden, amber, russet & crimson falling autumn leaves!
          const leafCount = save.weather === 'Breezy' ? 3 : 2;
          for (let i = 0; i < leafCount; i++) {
            if (i === 1 && Math.random() < 0.35) continue;
            spawnParticle(particlesRef.current, particleCursorRef.current, {
              x: cx + (Math.random() - 0.5) * 32 - wind * 3,
              y: cy - 10 + Math.random() * 4,
              vx: 0.8 + wind * 2.1 + (Math.random() - 0.5) * 0.5,
              vy: 1.15 + Math.random() * 0.75,
              life: 4.8,
              maxLife: 4.8,
              size: 4.2 + Math.random() * 2.2,
              color: palette[Math.floor(Math.random() * palette.length)],
              rotSpeed: (Math.random() - 0.5) * 5.0,
              kind: 'leaf',
            });
          }
        } else if (save.season === 'Spring' && (save.weather === 'Breezy' || Math.random() < 0.55)) {
          // Drifting cherry blossom petals
          spawnParticle(particlesRef.current, particleCursorRef.current, {
            x: cx + (Math.random() - 0.5) * 30 - wind * 2,
            y: cy - 10,
            vx: 0.7 + wind * 1.6,
            vy: 1.05 + Math.random() * 0.5,
            life: 4.2,
            maxLife: 4.2,
            size: 3.2 + Math.random() * 1.2,
            color: palette[Math.floor(Math.random() * palette.length)],
            kind: 'petal',
          });
        }

        if ((isNight || save.minuteOfDay >= 1020) && save.weather !== 'Stormy' && Math.random() < 0.7) {
          spawnParticle(particlesRef.current, particleCursorRef.current, {
            x: cx + (Math.random() - 0.5) * 24,
            y: cy + (Math.random() - 0.5) * 16,
            vx: (Math.random() - 0.5) * 0.65,
            vy: (Math.random() - 0.5) * 0.5,
            life: 2.8,
            maxLife: 2.8,
            size: 2.4,
            color: '#fff599',
            kind: 'firefly',
          });
        }
      }

      // Tick particles with gentle sinusoidal leaf/snow flutter sway
      for (const pt of particlesRef.current) {
        if (!pt.active) continue;
        if (pt.kind === 'leaf' || pt.kind === 'petal') {
          pt.x += (pt.vx + Math.sin(timeSec * 2.4 + pt.phase) * 0.75) * dt;
          pt.y += pt.vy * dt;
          pt.rot += pt.rotSpeed * dt;
        } else if (pt.kind === 'snow') {
          pt.x += (pt.vx + Math.sin(timeSec * 1.8 + pt.phase) * 0.55) * dt;
          pt.y += pt.vy * dt;
        } else {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
        }
        pt.life -= dt;
        if (pt.life <= 0) pt.active = false;
      }
      speechBubblesRef.current = speechBubblesRef.current
        .map((b) => ({ ...b, ttl: b.ttl - dt }))
        .filter((b) => b.ttl > 0);

      // Build placement/edit preview if applicable
      const slot = save.inventory[save.selectedHotbarIndex];
      const item = slot ? ITEMS[slot.itemId] : null;
      const facing = getFacingOffset(save.playerPos.facing);
      const aimTile = hoverTileRef.current ?? {
        x: Math.floor(save.playerPos.x + facing.dx * 0.95),
        y: Math.floor(save.playerPos.y + facing.dy * 0.95),
      };

      const placementPreview =
        phaseRef.current === 'playing' && item?.furnitureId
          ? {
              furnitureId: item.furnitureId,
              x: aimTile.x,
              y: aimTile.y,
              rotation: placementRotRef.current,
              valid: canPlaceFurnitureAt(
                save,
                worldMap,
                item.furnitureId,
                save.playerPos.scene,
                aimTile.x,
                aimTile.y,
                placementRotRef.current
              ).ok,
            }
          : null;

      if (now - lastRenderAt >= minRenderGapMs) {
        const renderStart = performance.now();
        renderMossboundFrame(ctx, canvas.width, canvas.height, {
          save,
          map: worldMap,
          npcDefs: NPCS,
          wildlife: wildlifeRef.current,
          particles: particlesRef.current,
          atmosphere: atmosphereRef.current,
          cameraX: cameraRef.current.x,
          cameraY: cameraRef.current.y,
          zoom: cameraRef.current.zoom,
          timeSec,
          playerAction: anim.action,
          playerAnimDist: anim.animDist,
          playerSquash: anim.squash,
          hoverTile: phaseRef.current === 'playing' ? hoverTileRef.current : null,
          placementPreview,
          tileEditPreview:
            item?.id === 'tool_editor' && save.playerPos.scene === 'world'
              ? { tileType: selectedBrushRef.current, x: aimTile.x, y: aimTile.y }
              : null,
          speechBubbles: speechBubblesRef.current,
          cameraViewfinderActive: phaseRef.current === 'playing' && item?.id === 'tool_camera' && modalRef.current === null,
        });
        lastRenderCostMs = performance.now() - renderStart;
        lastRenderAt = now;
      }

      // Update HUD only when displayed minute or context prompt actually changes
      if (phaseRef.current === 'playing') {
        const curMin = Math.floor(save.minuteOfDay);
        if (curMin !== lastShownMinute) {
          lastShownMinute = curMin;
          setUiTick((t) => (t + 1) % 10000);
        }
        const nearest = findNearestInteraction();
        const nextLabel = nearest ? nearest.label : null;
        if (nextLabel !== lastPrompt) {
          lastPrompt = nextLabel;
          setContextPrompt(nextLabel);
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [bumpUi, findNearestInteraction, showToast, worldMap]);

  // Auto-save every 30s
  useEffect(() => {
    const id = window.setInterval(() => {
      if (phaseRef.current === 'playing') {
        saveGameToLocalStorage(saveRef.current);
        setHasSave(true);
      }
    }, 30000);
    return () => clearInterval(id);
  }, []);

  // Mouse pointer hover & click-to-act on canvas
  const screenToTile = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    const bufX = (clientX - rect.left) * scaleX;
    const bufY = (clientY - rect.top) * scaleY;
    const s = TILE_SIZE * cameraRef.current.zoom;
    const wx = cameraRef.current.x + (bufX - canvas.width * 0.5) / s;
    const wy = cameraRef.current.y + (bufY - canvas.height * 0.5) / s;
    return { x: Math.floor(wx), y: Math.floor(wy) };
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing' || activeModal !== null) return;
    hoverTileRef.current = screenToTile(e.clientX, e.clientY);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing' || activeModal !== null) return;
    const tile = screenToTile(e.clientX, e.clientY);
    if (!tile) return;
    const save = saveRef.current;
    if (Math.hypot(tile.x + 0.5 - save.playerPos.x, tile.y + 0.5 - save.playerPos.y) <= 3.6) {
      handleActionOrInteract(true, tile);
    } else {
      handleActionOrInteract(false);
    }
  };

  const ecosystem = useMemo(() => computeEcosystemMetrics(saveRef.current, worldMap), [uiTick, worldMap]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1b291e]">
      <canvas
        ref={canvasRef}
        data-testid="mossbound-canvas"
        onMouseMove={handleCanvasMouseMove}
        onClick={handleCanvasClick}
        className="block w-full h-full pixel-canvas cursor-crosshair"
      />

      {phase === 'title' && (
        <TitleScreen
          hasSave={hasSave}
          onStartNew={() => startGame(true)}
          onContinue={() => startGame(false)}
          onOpenCustomize={() => setActiveModal('customize')}
        />
      )}

      {phase !== 'title' && (
        <GameHUD
          save={saveRef.current}
          ecosystem={ecosystem}
          contextPrompt={contextPrompt}
          toastMessage={toastMessage}
          selectedBrushTile={selectedBrushTile}
          pickupMode={pickupMode}
          canUndo={undoStackRef.current.length > 0}
          canRedo={redoStackRef.current.length > 0}
          onSelectHotbar={(idx) => {
            saveRef.current.selectedHotbarIndex = idx;
            audioEngine.playUiClick();
            bumpUi();
          }}
          onSelectBrushTile={(t) => setSelectedBrushTile(t)}
          onUndo={() => {
            const last = undoStackRef.current.pop();
            if (last) {
              revertWorldEdit(saveRef.current, last);
              redoStackRef.current.push(last);
              bumpUi();
            }
          }}
          onRedo={() => {
            const next = redoStackRef.current.pop();
            if (next) {
              const applied = applyWorldEdit(saveRef.current, worldMap, next.x, next.y, next.nextTile);
              if (applied) undoStackRef.current.push(applied);
              bumpUi();
            }
          }}
          onRotatePlacement={() => setPlacementRotation((r) => ((r + 1) % 4) as 0 | 1 | 2 | 3)}
          onToggleGridSnap={() => {
            saveRef.current.hudPrefs.showGridSnap = !saveRef.current.hudPrefs.showGridSnap;
            bumpUi();
          }}
          onTogglePickupMode={() => setPickupMode((v) => !v)}
          onToggleMute={() => {
            saveRef.current.audio.muted = !saveRef.current.audio.muted;
            audioEngine.updateSettings(saveRef.current.audio);
            bumpUi();
          }}
          onOpenInventory={() => {
            setCraftTab('bag');
            setActiveModal('bag');
          }}
          onOpenCraft={() => {
            setCraftTab('workbench');
            setActiveModal('bag');
          }}
          onOpenJournal={() => {
            setJournalTab('progress');
            setActiveModal('journal');
          }}
          onOpenMap={() => setActiveModal('map')}
          onOpenShop={() => {
            setShopTab('market');
            setActiveModal('shop');
          }}
          onSaveNow={() => {
            saveGameToLocalStorage(saveRef.current);
            setHasSave(true);
            audioEngine.playUiClick();
            showToast('💾 Valley saved!');
          }}
          onPause={() => {
            setPhase('paused');
            setActiveModal('pause');
          }}
          onInteract={() => handleActionOrInteract(false)}
          onTouchMove={(dx, dy) => {
            touchMoveRef.current = { dx, dy };
          }}
          onCycleSeasonWeather={() => {
            const seasons: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
            const nextIdx = (seasons.indexOf(saveRef.current.season) + 1) % seasons.length;
            const nextSeason = seasons[nextIdx];
            saveRef.current.season = nextSeason;
            saveRef.current.weather =
              nextSeason === 'Winter'
                ? 'Snowy'
                : nextSeason === 'Autumn'
                ? 'Breezy'
                : nextSeason === 'Spring'
                ? 'Breezy'
                : 'Sunny';
            syncWildlifePopulation();
            audioEngine.playUiClick();
            const fest = getFestivalForDay(nextSeason, saveRef.current.day);
            showToast(
              `${getSeasonEmoji(nextSeason)} ${nextSeason} · ${saveRef.current.weather} ${getWeatherEmoji(saveRef.current.weather)}${fest ? ` · ${fest.emoji} ${fest.name}!` : ''}`
            );
            bumpUi();
          }}
        />
      )}

      {activeModal === 'customize' && (
        <CustomizeModal
          appearance={saveRef.current.appearance}
          onChange={(next: PlayerAppearance) => {
            saveRef.current.appearance = next;
            bumpUi();
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'bag' && (
        <InventoryCraftModal
          save={saveRef.current}
          initialTab={craftTab}
          onSelectSlotToSwap={(from, to) => {
            swapInventorySlots(saveRef.current.inventory, from, to);
            audioEngine.playUiClick();
            bumpUi();
          }}
          onMoveToHotbar={(slotIdx) => {
            const target = saveRef.current.inventory.findIndex((s, i) => i < 9 && s === null);
            swapInventorySlots(saveRef.current.inventory, slotIdx, target !== -1 ? target : 8);
            audioEngine.playUiClick();
            bumpUi();
          }}
          onEatItem={(slotIdx) => {
            const slot = saveRef.current.inventory[slotIdx];
            const item = slot ? ITEMS[slot.itemId] : null;
            if (item && slot) {
              removeItemFromInventory(saveRef.current.inventory, item.id, 1);
              audioEngine.playHarvest();
              showToast(`Enjoyed ${item.emoji} ${item.name}!`);
              bumpUi();
            }
          }}
          onCraft={(recipeId) => {
            const res = craftRecipe(saveRef.current, recipeId);
            if (res.ok) audioEngine.playCraft();
            showToast(res.message);
            bumpUi();
          }}
          onApplyHouseTheme={(themeKey) => {
            const theme = HOUSE_THEMES[themeKey];
            if (theme) {
              saveRef.current.houseStyle = {
                floorTheme: theme.floorTheme,
                wallTheme: theme.wallTheme,
                roomThemeName: theme.name,
              };
              audioEngine.playCraft();
              showToast(`Applied ${theme.name} theme!`);
              bumpUi();
            }
          }}
          onSaveBlueprint={(name) => {
            const cottageItems = saveRef.current.placedFurniture
              .filter((f) => f.scene === 'cottage')
              .map(({ uid: _uid, ...rest }) => rest);
            saveRef.current.blueprints.push({
              id: `bp_${Date.now()}`,
              name,
              houseStyle: { ...saveRef.current.houseStyle },
              items: cottageItems,
              createdAt: new Date().toISOString(),
            });
            audioEngine.playCraft();
            showToast(`Saved blueprint "${name}"!`);
            bumpUi();
          }}
          onApplyBlueprint={(bpId) => {
            const bp = saveRef.current.blueprints.find((b) => b.id === bpId);
            if (!bp) return;
            const worldFurn = saveRef.current.placedFurniture.filter((f) => f.scene !== 'cottage');
            const restored = bp.items.map((it, idx) => ({ ...it, uid: `bp_item_${Date.now()}_${idx}` }));
            saveRef.current.placedFurniture = [...worldFurn, ...restored];
            saveRef.current.houseStyle = { ...bp.houseStyle };
            audioEngine.playCraft();
            showToast(`Applied blueprint "${bp.name}"!`);
            bumpUi();
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'journal' && (
        <JournalModal
          save={saveRef.current}
          ecosystem={ecosystem}
          initialTab={journalTab}
          onSetCompanion={(spId) => {
            saveRef.current.companionSpeciesId = spId;
            if (spId) {
              const found = wildlifeRef.current.find((w) => w.speciesId === spId);
              if (found) found.friendship = Math.max(found.friendship, 30);
              showToast(`${SPECIES[spId]?.name ?? 'Creature'} is now walking beside you!`);
            } else {
              showToast('Your companion returned to roam freely.');
            }
            bumpUi();
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'map' && (
        <MapModal
          save={saveRef.current}
          onFastTravel={(x, y, label) => {
            saveRef.current.playerPos.scene = 'world';
            saveRef.current.playerPos.x = x;
            saveRef.current.playerPos.y = y;
            audioEngine.playDiscover();
            setActiveModal(null);
            showToast(`🧭 Arrived at ${label}`);
            bumpUi();
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'dialogue' && dialogueState && (
        <DialogueModal
          npcDef={dialogueState.npcDef}
          npcState={
            saveRef.current.npcs.find((n) => n.id === dialogueState.npcDef.id) ??
            saveRef.current.npcs[0]
          }
          save={saveRef.current}
          dialogueText={dialogueState.text}
          onChatMore={() => {
            const lines = dialogueState.npcDef.chatLines;
            const next = lines[Math.floor(Math.random() * lines.length)];
            setDialogueState({ ...dialogueState, text: next });
            audioEngine.playUiClick();
          }}
          onGiftSelectedItem={() => {
            const save = saveRef.current;
            const slot = save.inventory[save.selectedHotbarIndex];
            const item = slot ? ITEMS[slot.itemId] : null;
            const npcState = save.npcs.find((n) => n.id === dialogueState.npcDef.id);
            if (!item || !npcState || npcState.giftedToday) return;

            removeItemFromInventory(save.inventory, item.id, 1);
            npcState.giftedToday = true;
            const loved = dialogueState.npcDef.favoriteItems.includes(item.id);
            npcState.friendship = Math.min(100, npcState.friendship + (loved ? 25 : 12));
            npcState.hearts = Math.min(5, Math.floor(npcState.friendship / 20));
            addProgressionXp(save, 'community', loved ? 20 : 10);
            audioEngine.playHarvest();
            setDialogueState({
              ...dialogueState,
              text: loved
                ? dialogueState.npcDef.giftResponseLoved
                : dialogueState.npcDef.giftResponseLiked,
            });
            bumpUi();
          }}
          onAcceptOrCompleteQuest={(questId) => {
            const save = saveRef.current;
            const qp = save.quests.find((q) => q.questId === questId);
            const qDef = QUESTS.find((q) => q.id === questId);
            if (!qp || !qDef) return;
            if (qp.status === 'available') {
              qp.status = 'active';
              audioEngine.playUiClick();
              setDialogueState({
                ...dialogueState,
                text: `Thank you so much! ${qDef.description}`,
              });
              bumpUi();
              return;
            }
            if (qp.status === 'active') {
              if (qDef.type === 'deliver') {
                if (countItemInInventory(save.inventory, qDef.targetId) < qDef.targetCount) return;
                removeItemFromInventory(save.inventory, qDef.targetId, qDef.targetCount);
              }
              qp.status = 'completed';
              for (const rw of qDef.rewardItems) {
                addItemToInventory(save.inventory, rw.itemId, rw.count);
              }
              const npcState = save.npcs.find((n) => n.id === qDef.giverId);
              if (npcState) {
                npcState.friendship = Math.min(100, npcState.friendship + qDef.rewardFriendship);
                npcState.hearts = Math.min(5, Math.floor(npcState.friendship / 20));
              }
              addProgressionXp(save, qDef.xpCategory, qDef.xpAmount);
              audioEngine.playDiscover();
              setDialogueState({
                ...dialogueState,
                text: 'You really came through! Please take this little thank-you gift!',
              });
              showToast(`🎉 Completed "${qDef.title}"!`);
              bumpUi();
            }
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'fishing' && (
        <FishingMinigame
          targetFishId={fishingTargetId}
          onSuccess={(fishId) => {
            const save = saveRef.current;
            addItemToInventory(save.inventory, fishId, 1);
            if (!save.discoveredFish.includes(fishId)) save.discoveredFish.push(fishId);
            addProgressionXp(save, 'naturalist', 18);
            audioEngine.playHarvest();
            const fDef = ITEMS[fishId];
            showToast(`Caught ${fDef?.emoji ?? '🐟'} ${fDef?.name ?? 'Fish'}!`);
            setActiveModal(null);
            bumpUi();
          }}
          onCancel={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'shop' && (
        <ShopModal
          save={saveRef.current}
          initialTab={shopTab}
          onClose={() => setActiveModal(null)}
          onBuyItem={(itemId) => {
            const res = buyMarketItem(saveRef.current, itemId, addItemToInventory);
            if (res.ok) audioEngine.playHarvest();
            showToast(res.message);
            bumpUi();
          }}
          onShipSlot={(slotIndex, amount) => {
            const res = shipItemFromInventory(saveRef.current, slotIndex, amount);
            if (res.ok) audioEngine.playUiClick();
            showToast(res.message);
            bumpUi();
          }}
          onUpgradeTools={() => {
            const res = upgradePlayerTools(saveRef.current);
            if (res.ok) audioEngine.playDiscover();
            showToast(res.message);
            bumpUi();
          }}
          onFulfillRequest={(requestId) => {
            const save = saveRef.current;
            const req = save.dailyRequests.find((r) => r.id === requestId);
            if (!req || req.completed) return;
            if (countItemInInventory(save.inventory, req.itemId) < req.count) return;
            removeItemFromInventory(save.inventory, req.itemId, req.count);
            req.completed = true;
            save.coins += req.rewardCoins;
            save.totalEarnedCoins += req.rewardCoins;
            const npcState = save.npcs.find((n) => n.id === req.npcId);
            if (npcState) {
              npcState.friendship = Math.min(100, npcState.friendship + 15);
              npcState.hearts = Math.min(5, Math.floor(npcState.friendship / 20));
            }
            addProgressionXp(save, 'community', 25);
            audioEngine.playDiscover();
            showToast(`💌 Request fulfilled! Earned +${req.rewardCoins} 🪙 & friendship!`);
            bumpUi();
          }}
        />
      )}

      {activeModal === 'day_summary' && daySummary && (
        <DaySummaryModal
          summary={daySummary}
          totalCoins={saveRef.current.coins}
          onContinue={() => {
            setActiveModal(null);
            setDaySummary(null);
          }}
        />
      )}

      {activeModal === 'pause' && (
        <PauseSettingsModal
          audio={saveRef.current.audio}
          hudPrefs={saveRef.current.hudPrefs}
          season={saveRef.current.season}
          weather={saveRef.current.weather}
          onChangeSeason={(s: Season) => {
            saveRef.current.season = s;
            syncWildlifePopulation();
            audioEngine.playUiClick();
            showToast(`${getSeasonEmoji(s)} Season shifted to ${s}`);
            bumpUi();
          }}
          onChangeWeather={(w: Weather) => {
            saveRef.current.weather = w;
            audioEngine.playUiClick();
            showToast(`${getWeatherEmoji(w)} Weather shifted to ${w}`);
            bumpUi();
          }}
          onUpdateAudio={(next: AudioSettings) => {
            saveRef.current.audio = next;
            audioEngine.updateSettings(next);
            bumpUi();
          }}
          onUpdateHudPrefs={(next: HUDPreferences) => {
            saveRef.current.hudPrefs = next;
            bumpUi();
          }}
          onExportSave={() => serializeSaveData(saveRef.current)}
          onImportSave={(raw) => {
            const parsed = deserializeSaveData(raw);
            if (!parsed) return false;
            saveRef.current = parsed;
            saveGameToLocalStorage(parsed);
            setHasSave(true);
            bumpUi();
            return true;
          }}
          onResetSave={() => {
            clearSavedGame();
            saveRef.current = createInitialSaveData();
            wildlifeRef.current = [];
            syncWildlifePopulation();
            setHasSave(false);
            bumpUi();
          }}
          onReturnToTitle={() => {
            saveGameToLocalStorage(saveRef.current);
            setHasSave(true);
            setActiveModal(null);
            setPhase('title');
          }}
          onResume={() => {
            setActiveModal(null);
            setPhase('playing');
          }}
        />
      )}
    </div>
  );
}
