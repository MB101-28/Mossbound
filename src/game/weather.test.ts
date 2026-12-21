import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAtmosphericOverlay,
  createWeatherAtmosphere,
  getNextDynamicWeather,
  getSeasonalParticleColors,
  getWindGust,
  lerpColor,
  lerpSeasonPalette,
  updateWeatherAtmosphere,
} from './weather';

test('lerpColor blends hex tones smoothly across endpoints and midpoint', () => {
  assert.equal(lerpColor('#000000', '#ffffff', 0), '#000000');
  assert.equal(lerpColor('#000000', '#ffffff', 1), '#ffffff');
  assert.equal(lerpColor('#000000', '#ffffff', 0.5), '#808080');
});

test('weather atmosphere smoothly transitions from Spring to Autumn leaves and Winter snow', () => {
  const atm = createWeatherAtmosphere('Spring', 'Sunny');
  assert.equal(atm.snowCover, 0);
  assert.equal(atm.leafCover, 0);

  // Switch to Autumn Breezy
  updateWeatherAtmosphere(atm, 'Autumn', 'Breezy', 0.2);
  assert.equal(atm.prevSeason, 'Spring');
  assert.equal(atm.currentSeason, 'Autumn');
  assert.ok(atm.seasonBlend > 0 && atm.seasonBlend < 1);

  for (let i = 0; i < 60; i++) {
    updateWeatherAtmosphere(atm, 'Autumn', 'Breezy', 0.1);
  }
  assert.equal(atm.seasonBlend, 1);
  assert.ok(atm.leafCover > 0.75);
  assert.ok(atm.windStrength > 0.6);
  const autumnColors = getSeasonalParticleColors('Autumn', 'Breezy');
  assert.ok(autumnColors.includes('#e66e33'));

  // Transition to Winter Snowy
  updateWeatherAtmosphere(atm, 'Winter', 'Snowy', 0.1);
  for (let i = 0; i < 80; i++) {
    updateWeatherAtmosphere(atm, 'Winter', 'Snowy', 0.1);
  }
  assert.ok(atm.snowCover > 0.9);
  assert.ok(atm.leafCover < 0.05);
  const winterColors = getSeasonalParticleColors('Winter', 'Snowy');
  assert.ok(winterColors.includes('#ffffff'));

  // Palette blending changes grass tones cleanly
  const mid = lerpSeasonPalette('Spring', 'Winter', 0.5);
  assert.notEqual(mid.grassMain, lerpSeasonPalette('Spring', 'Winter', 0).grassMain);
  assert.notEqual(mid.grassMain, lerpSeasonPalette('Spring', 'Winter', 1).grassMain);
});

test('atmospheric overlay shifts across dawn, noon, evening, night, and stormy weather', () => {
  const atm = createWeatherAtmosphere('Autumn', 'Sunny');
  const noon = computeAtmosphericOverlay(720, atm);
  const eve = computeAtmosphericOverlay(1100, atm);
  const night = computeAtmosphericOverlay(1320, atm);

  assert.equal(noon.isNight, false);
  assert.equal(eve.isEvening, true);
  assert.equal(night.isNight, true);
  assert.ok(night.alpha > noon.alpha);
  assert.ok(eve.r > night.r);

  const stormAtm = createWeatherAtmosphere('Summer', 'Stormy');
  const stormNoon = computeAtmosphericOverlay(720, stormAtm);
  assert.ok(stormNoon.alpha > noon.alpha);
  assert.ok(getWindGust(stormAtm, 1.0) > getWindGust(atm, 1.0));
});

test('dynamic intra-day weather shifts pick valid distinct weather for each season', () => {
  const nextAutumn = getNextDynamicWeather('Sunny', 'Autumn', 0.1);
  assert.notEqual(nextAutumn, 'Sunny');
  assert.ok(['Breezy', 'Cloudy', 'Foggy', 'Rainy'].includes(nextAutumn));

  const nextWinter = getNextDynamicWeather('Sunny', 'Winter', 0.05);
  assert.equal(nextWinter, 'Snowy');
});
