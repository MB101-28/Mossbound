import { AudioSettings, RegionId, Weather } from './types';

const REGION_SCALES: Record<RegionId, number[]> = {
  fernwhisper: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // C major pentatonic warm
  sunpetal: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33], // D major pentatonic bright
  pebblebrook: [261.63, 329.63, 392.0, 493.88, 523.25, 587.33], // Cmaj9 cozy village
  moonmilk: [220.0, 261.63, 329.63, 392.0, 493.88, 659.25], // A minor9 dreamy lake
  cloudberry: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25], // E minor pentatonic breezy
  amberfall: [246.94, 293.66, 349.23, 440.0, 523.25, 587.33], // Warm autumn Fmaj7
};

class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private settings: AudioSettings = {
    muted: false,
    musicVolume: 0.45,
    ambienceVolume: 0.5,
    sfxVolume: 0.65,
  };
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private currentRegion: RegionId = 'fernwhisper';
  private currentWeather: Weather = 'Sunny';
  private isNight = false;
  private isPaused = false;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.ctx.destination);
      this.ambienceGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);

      this.applyVolumes();
      this.startAmbienceLoop();
      this.startMusicLoop();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public updateSettings(next: AudioSettings) {
    this.settings = { ...next };
    this.applyVolumes();
  }

  public setEnvironment(region: RegionId, weather: Weather, isNight: boolean, paused: boolean) {
    this.currentRegion = region;
    this.currentWeather = weather;
    this.isNight = isNight;
    this.isPaused = paused;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx || !this.musicGain || !this.ambienceGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const muteMult = this.settings.muted || this.isPaused ? 0 : 1;
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.25 * muteMult, now, 0.25);

    const rainBoost =
      this.currentWeather === 'Rainy' || this.currentWeather === 'Stormy'
        ? 0.35
        : this.currentWeather === 'Breezy' || this.currentWeather === 'Snowy'
        ? 0.18
        : 0.08;
    this.ambienceGain.gain.setTargetAtTime(
      this.settings.ambienceVolume * rainBoost * muteMult,
      now,
      0.4
    );
    this.sfxGain.gain.setTargetAtTime(
      this.settings.sfxVolume * 0.45 * (this.settings.muted ? 0 : 1),
      now,
      0.05
    );

    if (this.rainFilter) {
      const freq =
        this.currentWeather === 'Rainy' || this.currentWeather === 'Stormy'
          ? 1100
          : this.currentWeather === 'Breezy'
          ? 640
          : this.currentWeather === 'Snowy'
          ? 320
          : 420;
      this.rainFilter.frequency.setTargetAtTime(freq, now, 0.5);
    }
  }

  private startAmbienceLoop() {
    if (!this.ctx || !this.ambienceGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.8;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    noise.connect(filter);
    filter.connect(this.ambienceGain);
    noise.start();
    this.rainSource = noise;
    this.rainFilter = filter;
  }

  private startMusicLoop() {
    if (this.musicTimer !== null) return;
    const tick = () => {
      if (this.ctx && this.musicGain && !this.settings.muted && !this.isPaused && this.ctx.state === 'running') {
        const scale = REGION_SCALES[this.currentRegion] ?? REGION_SCALES.fernwhisper;
        const pattern = [0, 2, 4, 3, 5, 2, 1, 4];
        const noteIdx = pattern[this.stepIdx % pattern.length];
        const freq = scale[noteIdx % scale.length] * (this.isNight ? 0.5 : 1);
        this.playWarmNote(freq, 1.35, 'triangle', 0.16);

        if (this.stepIdx % 4 === 0) {
          this.playWarmNote(scale[0] * 0.5, 2.6, 'sine', 0.14);
        }
        if (this.stepIdx % 8 === 3 && Math.random() < 0.6) {
          // Gentle bird chirp or night chime
          const birdFreq = this.isNight ? 1046 : 1318 + Math.random() * 260;
          this.playWarmNote(birdFreq, 0.18, 'sine', 0.04);
        }
        this.stepIdx += 1;
      }
      const tempoMs = this.isNight ? 1150 : 880;
      this.musicTimer = window.setTimeout(tick, tempoMs);
    };
    this.musicTimer = window.setTimeout(tick, 500);
  }

  private playWarmNote(
    freq: number,
    duration: number,
    type: OscillatorType,
    peakGain: number
  ) {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.2
  ) {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    if (this.ctx.state === 'suspended') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    const jitter = 0.94 + Math.random() * 0.12;
    osc.frequency.setValueAtTime(freqStart * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd * jitter), now + duration);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playUiClick() {
    this.unlock();
    this.playTone(540, 680, 0.07, 'triangle', 0.12);
  }

  public playStep(surface: 'grass' | 'stone' | 'wood' | 'water') {
    if (surface === 'water') this.playTone(320, 480, 0.08, 'sine', 0.07);
    else if (surface === 'stone') this.playTone(180, 120, 0.045, 'triangle', 0.06);
    else if (surface === 'wood') this.playTone(220, 150, 0.05, 'square', 0.04);
    else this.playTone(140, 95, 0.05, 'sine', 0.04);
  }

  public playTill() {
    this.playTone(180, 110, 0.1, 'triangle', 0.18);
  }

  public playPlant() {
    this.playTone(360, 540, 0.12, 'sine', 0.15);
  }

  public playWater() {
    this.playTone(440, 720, 0.16, 'sine', 0.12);
    setTimeout(() => this.playTone(580, 880, 0.14, 'sine', 0.09), 50);
  }

  public playHarvest() {
    this.playTone(523, 784, 0.14, 'triangle', 0.22);
    setTimeout(() => this.playTone(784, 1046, 0.18, 'sine', 0.18), 70);
  }

  public playShutter() {
    this.playTone(900, 320, 0.06, 'square', 0.14);
    setTimeout(() => this.playTone(620, 920, 0.09, 'sine', 0.12), 65);
  }

  public playFishSplash() {
    this.playTone(280, 620, 0.22, 'sine', 0.18);
  }

  public playBell() {
    this.playTone(880, 875, 0.65, 'sine', 0.2);
    setTimeout(() => this.playTone(1318, 1310, 0.5, 'sine', 0.12), 40);
  }

  public playCraft() {
    this.playTone(440, 660, 0.12, 'triangle', 0.18);
    setTimeout(() => this.playTone(660, 880, 0.16, 'triangle', 0.18), 90);
  }

  public playDiscover() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f * 1.01, 0.28, 'sine', 0.16), idx * 80);
    });
  }

  public destroy() {
    if (this.musicTimer !== null) clearTimeout(this.musicTimer);
    this.rainSource?.stop();
    this.ctx?.close().catch(() => {});
  }
}

export const audioEngine = new CozyAudioEngine();
