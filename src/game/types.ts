export type GamePhase = 'title' | 'playing' | 'paused';

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export type Weather =
  | 'Sunny'
  | 'Cloudy'
  | 'Breezy'
  | 'Foggy'
  | 'Rainy'
  | 'Stormy'
  | 'Snowy';

export type RegionId =
  | 'fernwhisper'
  | 'sunpetal'
  | 'pebblebrook'
  | 'moonmilk'
  | 'cloudberry'
  | 'amberfall';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type PlayerAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'pickup'
  | 'plant'
  | 'water'
  | 'fish'
  | 'sit'
  | 'sleep'
  | 'eat'
  | 'pet'
  | 'celebrate'
  | 'camera'
  | 'net';

export interface PlayerAppearance {
  name: string;
  skinTone: string;
  hairStyle: 'bob' | 'long' | 'curly' | 'bun' | 'short' | 'braids';
  hairColor: string;
  outfit: 'meadow_dress' | 'forest_cloak' | 'overalls' | 'baker_apron' | 'knit_sweater';
  outfitColor: string;
  hat: 'none' | 'witch_moss' | 'straw_sun' | 'mushroom_cap' | 'knit_beanie' | 'flower_crown';
  glasses: 'none' | 'round_brass' | 'square_wood' | 'sun_amber';
  shoes: 'boots' | 'mary_janes' | 'sneakers' | 'slippers';
  backpack: 'none' | 'wicker' | 'leaf_pack' | 'canvas';
  accessory: 'none' | 'scarf' | 'satchel' | 'bell_ribbon';
}

export type ItemCategory =
  | 'tool'
  | 'seed'
  | 'crop'
  | 'forage'
  | 'fish'
  | 'bug'
  | 'meal'
  | 'furniture'
  | 'material'
  | 'collectible';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  emoji: string;
  description: string;
  color: string;
  stackable: boolean;
  value: number;
  cropId?: string;
  furnitureId?: string;
  edible?: boolean;
  tileEditType?: TerrainTileType;
}

export interface InventorySlot {
  itemId: string;
  count: number;
  quality?: 0 | 1 | 2; // 0: normal, 1: silver, 2: gold
}

export interface ShippingBinItem {
  itemId: string;
  count: number;
  unitValue: number;
}

export interface ArtisanJob {
  machineUid: string;
  inputItemId: string;
  outputItemId: string;
  progressMinutes: number;
  durationMinutes: number;
  ready: boolean;
}

export interface DailyRequest {
  id: string;
  npcId: string;
  title: string;
  itemId: string;
  count: number;
  rewardCoins: number;
  completed: boolean;
}

export interface DaySummaryReport {
  day: number;
  season: Season;
  weather: Weather;
  nextWeather: Weather;
  shippedCount: number;
  shippedEarnings: number;
  shippedBreakdown: { category: string; amount: number; count: number }[];
  cropsWateredBySprinklers: number;
  cropsReadyCount: number;
  artisanReadyCount: number;
  festivalName: string | null;
  festivalEmoji: string | null;
  fortuneNote: string;
}

export interface FestivalDef {
  season: Season;
  dayOfSeason: number;
  name: string;
  emoji: string;
  description: string;
  accentColor: string;
}

export type TerrainTileType =
  | 'grass'
  | 'meadow_grass'
  | 'forest_moss'
  | 'autumn_grass'
  | 'highland_grass'
  | 'stone_path'
  | 'wood_bridge'
  | 'water'
  | 'shallow_water'
  | 'sand'
  | 'soil'
  | 'tilled_soil'
  | 'cliff_wall'
  | 'snow_patch'
  | 'cobble_plaza';

export interface CropDef {
  id: string;
  name: string;
  seedId: string;
  harvestItemId: string;
  seasons: Season[];
  growthStages: number;
  minutesPerStage: number;
  isFlower?: boolean;
  isTree?: boolean;
  glowsAtNight?: boolean;
  rareVariantChance: number;
  rareItemId?: string;
  color: string;
  accentColor: string;
}

export interface PlantedCrop {
  key: string; // `${x},${y}`
  x: number;
  y: number;
  cropId: string;
  stage: number;
  progressMinutes: number;
  watered: boolean;
  rare: boolean;
  plantedDay: number;
}

export type FurnitureCategory =
  | 'seating'
  | 'table'
  | 'bed'
  | 'lighting'
  | 'plant'
  | 'kitchen'
  | 'storage'
  | 'decor'
  | 'outdoor'
  | 'habitat'
  | 'artisan';

export interface FurnitureDef {
  id: string;
  name: string;
  category: FurnitureCategory;
  emoji: string;
  width: number;
  height: number;
  rotatable: boolean;
  solid: boolean;
  interactiveAction?: 'sit' | 'sleep' | 'cook' | 'craft' | 'read' | 'ring' | 'photo_wall' | 'artisan';
  lightRadius?: number;
  indoorOnly?: boolean;
  outdoorOnly?: boolean;
  ecosystemTag?: 'flower' | 'pond' | 'birdhouse' | 'lantern' | 'beehive';
  primaryColor: string;
  accentColor: string;
}

export interface PlacedFurniture {
  uid: string;
  furnitureId: string;
  scene: 'world' | 'cottage';
  x: number;
  y: number;
  rotation: 0 | 1 | 2 | 3;
  photoId?: string;
}

export interface HouseStyle {
  floorTheme: 'oak_herringbone' | 'moss_stone' | 'checker_cream' | 'cedar_plank';
  wallTheme: 'warm_plaster' | 'sage_timber' | 'autumn_brick' | 'sky_panel';
  roomThemeName: string;
}

export interface FurnitureBlueprint {
  id: string;
  name: string;
  houseStyle: HouseStyle;
  items: Omit<PlacedFurniture, 'uid'>[];
  createdAt: string;
}

export type WildlifeBehavior =
  | 'hop'
  | 'flutter'
  | 'swim'
  | 'prowl'
  | 'perch'
  | 'forage'
  | 'leap'
  | 'drift';

export interface SpeciesDef {
  id: string;
  name: string;
  emoji: string;
  regions: RegionId[];
  behavior: WildlifeBehavior;
  temperament: 'shy' | 'curious' | 'gentle';
  activeTimes: ('morning' | 'day' | 'evening' | 'night')[];
  preferredWeather?: Weather[];
  preferredFoodIds: string[];
  rarity: 'common' | 'uncommon' | 'rare';
  ecosystemRequirement?: 'flowers' | 'water' | 'trees' | 'restored' | 'night_glow';
  primaryColor: string;
  accentColor: string;
  description: string;
  funFact: string;
}

export interface WildlifeEntity {
  uid: string;
  speciesId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  facing: Direction;
  state: 'wander' | 'rest' | 'flee' | 'approach' | 'play' | 'sleep';
  stateTimer: number;
  animPhase: number;
  friendship: number; // 0..100
  isCompanion?: boolean;
  wearingLeafHat?: boolean;
}

export interface NPCDef {
  id: string;
  name: string;
  role: string;
  emoji: string;
  region: RegionId;
  personality: string;
  favoriteItems: string[];
  primaryColor: string;
  accentColor: string;
  hatColor?: string;
  homePos: { x: number; y: number };
  dayPos: { x: number; y: number };
  eveningPos: { x: number; y: number };
  greetings: Record<Season, string[]>;
  chatLines: string[];
  giftResponseLoved: string;
  giftResponseLiked: string;
}

export interface NPCState {
  id: string;
  x: number;
  y: number;
  facing: Direction;
  friendship: number; // 0..100
  hearts: number; // 0..5
  talkedToday: boolean;
  giftedToday: boolean;
  moodNote: string;
}

export interface QuestDef {
  id: string;
  title: string;
  giverId: string;
  description: string;
  type: 'deliver' | 'photo' | 'plant' | 'restore' | 'catch';
  targetId: string;
  targetCount: number;
  rewardItems: { itemId: string; count: number }[];
  rewardFriendship: number;
  xpCategory: ProgressionCategory;
  xpAmount: number;
}

export interface QuestProgress {
  questId: string;
  status: 'available' | 'active' | 'completed';
  progress: number;
}

export interface RestorationSite {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  y: number;
  radius: number;
  description: string;
  requirements: { itemId: string; count: number }[];
  restored: boolean;
  rewardText: string;
}

export interface Landmark {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  y: number;
  discovered: boolean;
  fastTravel: boolean;
  description: string;
  secretNote?: string;
}

export interface RecipeDef {
  id: string;
  resultItemId: string;
  resultCount: number;
  station: 'workbench' | 'kitchen';
  ingredients: { itemId: string; count: number }[];
  unlockedByDefault: boolean;
}

export interface PhotoEntry {
  id: string;
  title: string;
  region: RegionId;
  day: number;
  season: Season;
  timeOfDay: string;
  subjects: string[]; // species or landmark ids
  dataUrl: string;
  caption: string;
}

export interface ScrapbookMemory {
  id: string;
  title: string;
  description: string;
  day: number;
  season: Season;
  emoji: string;
  photoDataUrl?: string;
}

export type ProgressionCategory =
  | 'explorer'
  | 'gardener'
  | 'naturalist'
  | 'crafter'
  | 'community';

export interface ProgressionState {
  explorer: number;
  gardener: number;
  naturalist: number;
  crafter: number;
  community: number;
}

export interface EcosystemMetrics {
  flowerDensity: number;
  waterPresence: number;
  treeCanopy: number;
  lanternGlow: number;
  restorationCount: number;
  wildlifeDiversity: number;
  valleyHarmonyScore: number; // 0..100
}

export interface WorldProp {
  uid: string;
  kind:
    | 'tree_oak'
    | 'tree_pine'
    | 'tree_autumn'
    | 'tree_blossom'
    | 'tree_apple'
    | 'glow_mushroom'
    | 'wildflower'
    | 'berry_bush'
    | 'lantern_post'
    | 'signpost'
    | 'bell'
    | 'bench'
    | 'stepping_stone'
    | 'easel'
    | 'workbench'
    | 'well'
    | 'ruin_pillar'
    | 'picnic_blanket'
    | 'windmill'
    | 'lily_pad'
    | 'rock'
    | 'shell'
    | 'feather'
    | 'fossil'
    | 'acorn'
    | 'message_bottle';
  x: number;
  y: number;
  region: RegionId;
  variant: number;
  harvestableItemId?: string;
  cooldownMinutes?: number;
  label?: string;
  secretMessage?: string;
}

export interface WorldEditAction {
  x: number;
  y: number;
  prevTile: TerrainTileType;
  nextTile: TerrainTileType;
}

export interface AudioSettings {
  muted: boolean;
  musicVolume: number;
  ambienceVolume: number;
  sfxVolume: number;
}

export interface HUDPreferences {
  minimalHud: boolean;
  showGridSnap: boolean;
  showControlsHint: boolean;
}

export interface GameSaveData {
  version: number;
  savedAt: string;
  playerPos: { x: number; y: number; scene: 'world' | 'cottage'; facing: Direction };
  appearance: PlayerAppearance;
  day: number;
  minuteOfDay: number; // 0..1439 (e.g. 480 = 08:00)
  season: Season;
  weather: Weather;
  inventory: (InventorySlot | null)[];
  selectedHotbarIndex: number;
  crops: PlantedCrop[];
  placedFurniture: PlacedFurniture[];
  houseStyle: HouseStyle;
  blueprints: FurnitureBlueprint[];
  tileOverrides: Record<string, TerrainTileType>;
  npcs: NPCState[];
  quests: QuestProgress[];
  restorations: Record<string, boolean>;
  landmarks: Record<string, boolean>;
  discoveredSpecies: string[];
  discoveredFish: string[];
  discoveredBugs: string[];
  discoveredCollectibles: string[];
  cookedRecipes: string[];
  photos: PhotoEntry[];
  memories: ScrapbookMemory[];
  progression: ProgressionState;
  companionSpeciesId: string | null;
  propCooldowns: Record<string, number>;
  audio: AudioSettings;
  hudPrefs: HUDPreferences;
  coins: number;
  totalEarnedCoins: number;
  toolTier: 1 | 2 | 3;
  shippingBin: ShippingBinItem[];
  artisanJobs: Record<string, ArtisanJob>;
  dailyRequests: DailyRequest[];
}
