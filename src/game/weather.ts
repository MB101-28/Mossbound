import { Season, Weather } from './types';

export interface SeasonPaletteRGB {
  grassMain: string;
  grassTuft: string;
  grassLight: string;
  grassShadow: string;
  meadowMain: string;
  forestMain: string;
  autumnMain: string;
  highlandMain: string;
  foliageOutline: string;
  foliageDark: string;
  foliageMain: string;
  foliageLight: string;
  foliageHighlight: string;
  roofMossDark: string;
  roofMossMain: string;
  roofMossLight: string;
  waterDeep: string;
  waterShallow: string;
  pathStoneDark: string;
  pathStoneLight: string;
  ambientTint: [number, number, number, number];
}

export interface WeatherAtmosphereState {
  /** Smooth 0..1 progress from prevSeason to currentSeason */
  seasonBlend: number;
  prevSeason: Season;
  currentSeason: Season;
  /** Smooth 0..1 progress from prevWeather to currentWeather */
  weatherBlend: number;
  prevWeather: Weather;
  currentWeather: Weather;
  /** 0..1 snow accumulation on roofs, trees, and grass */
  snowCover: number;
  /** 0..1 fallen autumn leaf blanket density */
  leafCover: number;
  /** 0..1 rain wetness darkening & puddle sheen */
  wetness: number;
  /** 0..1 current wind strength */
  windStrength: number;
  /** Smoothly drifting fog density 0..1 */
  fogDensity: number;
}

const SEASON_PALETTES: Record<Season, SeasonPaletteRGB> = {
  Spring: {
    grassMain: '#6f9f63',
    grassTuft: '#58854e',
    grassLight: '#88ba75',
    grassShadow: '#496e43',
    meadowMain: '#7db068',
    forestMain: '#5d8f58',
    autumnMain: '#8da65f',
    highlandMain: '#6c996e',
    foliageOutline: '#2a4531',
    foliageDark: '#3f6d47',
    foliageMain: '#649e5e',
    foliageLight: '#8cc678',
    foliageHighlight: '#b2dc94',
    roofMossDark: '#477647',
    roofMossMain: '#649a5d',
    roofMossLight: '#89bd76',
    waterDeep: '#3f7a91',
    waterShallow: '#62a8b8',
    pathStoneDark: '#7d7363',
    pathStoneLight: '#b5a894',
    ambientTint: [255, 240, 210, 0.04],
  },
  Summer: {
    grassMain: '#659857',
    grassTuft: '#4f7d44',
    grassLight: '#81b56a',
    grassShadow: '#416839',
    meadowMain: '#79ad5c',
    forestMain: '#4d7d4a',
    autumnMain: '#7ea252',
    highlandMain: '#618f62',
    foliageOutline: '#243d29',
    foliageDark: '#35613a',
    foliageMain: '#55944f',
    foliageLight: '#80be69',
    foliageHighlight: '#a8d984',
    roofMossDark: '#3e6d3e',
    roofMossMain: '#599252',
    roofMossLight: '#81b56a',
    waterDeep: '#38768f',
    waterShallow: '#58a2b5',
    pathStoneDark: '#7d7260',
    pathStoneLight: '#b8aa92',
    ambientTint: [255, 232, 178, 0.07],
  },
  Autumn: {
    grassMain: '#8f9354',
    grassTuft: '#757a42',
    grassLight: '#b0ab62',
    grassShadow: '#5e6237',
    meadowMain: '#a69e52',
    forestMain: '#6f7c46',
    autumnMain: '#be7d3e',
    highlandMain: '#878759',
    foliageOutline: '#4f2c1b',
    foliageDark: '#8a3e21',
    foliageMain: '#cf7434',
    foliageLight: '#eb9f44',
    foliageHighlight: '#f7c963',
    roofMossDark: '#6b6d3c',
    roofMossMain: '#8e8848',
    roofMossLight: '#b5a459',
    waterDeep: '#3e6d82',
    waterShallow: '#5f8fa0',
    pathStoneDark: '#6d5e4e',
    pathStoneLight: '#ad9981',
    ambientTint: [228, 134, 62, 0.14],
  },
  Winter: {
    grassMain: '#d9e7ee',
    grassTuft: '#b5cdd9',
    grassLight: '#edf6fa',
    grassShadow: '#9db8c7',
    meadowMain: '#e0edf2',
    forestMain: '#c4d8e0',
    autumnMain: '#d5dfe6',
    highlandMain: '#e4f1f5',
    foliageOutline: '#2e4a57',
    foliageDark: '#476e7d',
    foliageMain: '#638c9c',
    foliageLight: '#a6c8d6',
    foliageHighlight: '#edf7fa',
    roofMossDark: '#7a9aa8',
    roofMossMain: '#b8d1dc',
    roofMossLight: '#eff8fc',
    waterDeep: '#356680',
    waterShallow: '#6ba4bd',
    pathStoneDark: '#8796a1',
    pathStoneLight: '#dce6ed',
    ambientTint: [195, 224, 248, 0.08],
  },
};

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    ((1 << 24) + (clamp(r) << 16) + (clamp(g) << 8) + clamp(b))
      .toString(16)
      .slice(1)
  );
}

export function lerpColor(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  if (c <= 0.001) return hexA;
  if (c >= 0.999) return hexB;
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  return toHex(r1 + (r2 - r1) * c, g1 + (g2 - g1) * c, b1 + (b2 - b1) * c);
}

export function lerpSeasonPalette(from: Season, to: Season, t: number): SeasonPaletteRGB {
  const a = SEASON_PALETTES[from];
  const b = SEASON_PALETTES[to];
  const c = Math.max(0, Math.min(1, t));
  return {
    grassMain: lerpColor(a.grassMain, b.grassMain, c),
    grassTuft: lerpColor(a.grassTuft, b.grassTuft, c),
    grassLight: lerpColor(a.grassLight, b.grassLight, c),
    grassShadow: lerpColor(a.grassShadow, b.grassShadow, c),
    meadowMain: lerpColor(a.meadowMain, b.meadowMain, c),
    forestMain: lerpColor(a.forestMain, b.forestMain, c),
    autumnMain: lerpColor(a.autumnMain, b.autumnMain, c),
    highlandMain: lerpColor(a.highlandMain, b.highlandMain, c),
    foliageOutline: lerpColor(a.foliageOutline, b.foliageOutline, c),
    foliageDark: lerpColor(a.foliageDark, b.foliageDark, c),
    foliageMain: lerpColor(a.foliageMain, b.foliageMain, c),
    foliageLight: lerpColor(a.foliageLight, b.foliageLight, c),
    foliageHighlight: lerpColor(a.foliageHighlight, b.foliageHighlight, c),
    roofMossDark: lerpColor(a.roofMossDark, b.roofMossDark, c),
    roofMossMain: lerpColor(a.roofMossMain, b.roofMossMain, c),
    roofMossLight: lerpColor(a.roofMossLight, b.roofMossLight, c),
    waterDeep: lerpColor(a.waterDeep, b.waterDeep, c),
    waterShallow: lerpColor(a.waterShallow, b.waterShallow, c),
    pathStoneDark: lerpColor(a.pathStoneDark, b.pathStoneDark, c),
    pathStoneLight: lerpColor(a.pathStoneLight, b.pathStoneLight, c),
    ambientTint: [
      a.ambientTint[0] + (b.ambientTint[0] - a.ambientTint[0]) * c,
      a.ambientTint[1] + (b.ambientTint[1] - a.ambientTint[1]) * c,
      a.ambientTint[2] + (b.ambientTint[2] - a.ambientTint[2]) * c,
      a.ambientTint[3] + (b.ambientTint[3] - a.ambientTint[3]) * c,
    ],
  };
}

export function getBaseSeasonPalette(season: Season): SeasonPaletteRGB {
  return SEASON_PALETTES[season];
}

export function createWeatherAtmosphere(season: Season, weather: Weather): WeatherAtmosphereState {
  return {
    seasonBlend: 1,
    prevSeason: season,
    currentSeason: season,
    weatherBlend: 1,
    prevWeather: weather,
    currentWeather: weather,
    snowCover: season === 'Winter' ? (weather === 'Snowy' ? 0.95 : 0.72) : 0,
    leafCover: season === 'Autumn' ? 0.85 : 0,
    wetness: weather === 'Rainy' ? 0.7 : weather === 'Stormy' ? 0.95 : 0,
    windStrength: getTargetWind(weather, season),
    fogDensity: weather === 'Foggy' ? 0.85 : weather === 'Stormy' ? 0.3 : 0,
  };
}

export function getTargetWind(weather: Weather, season: Season): number {
  if (weather === 'Stormy') return 1.0;
  if (weather === 'Breezy') return 0.78;
  if (weather === 'Snowy') return 0.52;
  if (weather === 'Rainy') return 0.45;
  if (season === 'Autumn') return 0.48;
  if (weather === 'Cloudy') return 0.25;
  return 0.16;
}

export function updateWeatherAtmosphere(
  atm: WeatherAtmosphereState,
  targetSeason: Season,
  targetWeather: Weather,
  dt: number
): void {
  if (targetSeason !== atm.currentSeason) {
    atm.prevSeason = atm.currentSeason;
    atm.currentSeason = targetSeason;
    atm.seasonBlend = 0;
  }
  if (targetWeather !== atm.currentWeather) {
    atm.prevWeather = atm.currentWeather;
    atm.currentWeather = targetWeather;
    atm.weatherBlend = 0;
  }

  // Smooth cinematic transition (~2.4 seconds for season tint shift, ~3s for snow/leaf cover)
  atm.seasonBlend = Math.min(1, atm.seasonBlend + dt * 0.45);
  atm.weatherBlend = Math.min(1, atm.weatherBlend + dt * 0.55);

  const targetSnow =
    targetSeason === 'Winter'
      ? targetWeather === 'Snowy'
        ? 1.0
        : 0.74
      : targetWeather === 'Snowy'
      ? 0.55
      : 0;
  const targetLeaves = targetSeason === 'Autumn' ? 0.9 : targetWeather === 'Breezy' && targetSeason === 'Spring' ? 0.2 : 0;
  const targetWet = targetWeather === 'Stormy' ? 1.0 : targetWeather === 'Rainy' ? 0.75 : targetWeather === 'Foggy' ? 0.22 : 0;
  const targetFog = targetWeather === 'Foggy' ? 0.9 : targetWeather === 'Stormy' ? 0.35 : targetWeather === 'Snowy' ? 0.18 : 0;
  const targetWind = getTargetWind(targetWeather, targetSeason);

  const k = Math.min(1, dt * 0.55);
  atm.snowCover += (targetSnow - atm.snowCover) * k;
  atm.leafCover += (targetLeaves - atm.leafCover) * k;
  atm.wetness += (targetWet - atm.wetness) * k;
  atm.fogDensity += (targetFog - atm.fogDensity) * k;
  atm.windStrength += (targetWind - atm.windStrength) * Math.min(1, dt * 1.1);
}

export function getWindGust(atm: WeatherAtmosphereState, timeSec: number): number {
  const base = atm.windStrength;
  const gust = Math.sin(timeSec * 0.75) * 0.35 + Math.sin(timeSec * 1.9 + 1.2) * 0.2;
  return base * (1 + gust);
}

export function getSeasonalParticleColors(season: Season, weather: Weather): string[] {
  if (weather === 'Snowy' || season === 'Winter') {
    return ['#ffffff', '#e8f4fa', '#d3e9f5', '#f5fbff'];
  }
  if (season === 'Autumn') {
    return ['#e66e33', '#d94d3b', '#f2a93b', '#c95c2d', '#f5cb5c', '#b84232'];
  }
  if (season === 'Spring') {
    return ['#f7c1d1', '#fde0e8', '#f29cb6', '#fff6dc'];
  }
  return ['#f7e48b', '#e8f2a2', '#b9e092'];
}

export interface SkyOverlay {
  r: number;
  g: number;
  b: number;
  alpha: number;
  isNight: boolean;
  isEvening: boolean;
  isDawn: boolean;
}

export function computeAtmosphericOverlay(
  minuteOfDay: number,
  atm: WeatherAtmosphereState
): SkyOverlay {
  const isNight = minuteOfDay >= 1170 || minuteOfDay < 330;
  const isEvening = minuteOfDay >= 1020 && minuteOfDay < 1170;
  const isDawn = minuteOfDay >= 330 && minuteOfDay < 450;

  // Base season atmospheric tint
  const pal = lerpSeasonPalette(atm.prevSeason, atm.currentSeason, atm.seasonBlend);
  let [r, g, b, alpha] = pal.ambientTint;

  if (isNight) {
    // Deep cozy indigo-teal night wash (never crushed pure black so pixel art stays readable!)
    const winterCool = atm.snowCover * 10;
    r = 22 - winterCool * 0.4;
    g = 34 + winterCool * 0.4;
    b = 68 + winterCool;
    alpha = 0.44 - atm.snowCover * 0.08;
  } else if (isEvening) {
    const p = (minuteOfDay - 1020) / 150;
    r = 235 - p * 120;
    g = 142 - p * 75;
    b = 76 + p * 10;
    alpha = 0.14 + p * 0.18;
  } else if (isDawn) {
    const p = 1 - (minuteOfDay - 330) / 120;
    r = 255;
    g = 198 - p * 22;
    b = 148 + p * 22;
    alpha = 0.14 * p;
  }

  // Weather mood shift
  if (atm.currentWeather === 'Stormy' || atm.wetness > 0.5) {
    const w = atm.currentWeather === 'Stormy' ? 0.32 : 0.18 * atm.wetness;
    r = r * (1 - w) + 28 * w;
    g = g * (1 - w) + 46 * w;
    b = b * (1 - w) + 66 * w;
    alpha = Math.min(0.54, alpha + w * 0.55);
  } else if (atm.currentWeather === 'Cloudy') {
    r = r * 0.8 + 150 * 0.2;
    g = g * 0.8 + 165 * 0.2;
    b = b * 0.8 + 178 * 0.2;
    alpha = Math.min(0.45, alpha + 0.06);
  }

  return { r: Math.round(r), g: Math.round(g), b: Math.round(b), alpha, isNight, isEvening, isDawn };
}

export function getWeatherEmoji(weather: Weather): string {
  switch (weather) {
    case 'Sunny': return '☀️';
    case 'Cloudy': return '☁️';
    case 'Breezy': return '🍃';
    case 'Foggy': return '🌫️';
    case 'Rainy': return '🌧️';
    case 'Stormy': return '⛈️';
    case 'Snowy': return '❄️';
  }
}

export function getSeasonEmoji(season: Season): string {
  switch (season) {
    case 'Spring': return '🌸';
    case 'Summer': return '🌻';
    case 'Autumn': return '🍂';
    case 'Winter': return '❄️';
  }
}

export function getNextDynamicWeather(
  current: Weather,
  season: Season,
  roll: number
): Weather {
  const pools: Record<Season, Weather[]> = {
    Spring: ['Sunny', 'Breezy', 'Rainy', 'Cloudy', 'Foggy'],
    Summer: ['Sunny', 'Breezy', 'Cloudy', 'Rainy', 'Stormy'],
    Autumn: ['Breezy', 'Sunny', 'Cloudy', 'Foggy', 'Rainy'],
    Winter: ['Snowy', 'Sunny', 'Cloudy', 'Foggy', 'Snowy'],
  };
  const candidates = pools[season].filter((w) => w !== current);
  const idx = Math.floor(Math.max(0, Math.min(0.999, roll)) * candidates.length);
  return candidates[idx] ?? current;
}
