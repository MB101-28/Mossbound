import React, { useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { AudioSettings, HUDPreferences, Season, Weather } from '../game/types';

interface PauseSettingsModalProps {
  audio: AudioSettings;
  hudPrefs: HUDPreferences;
  season: Season;
  weather: Weather;
  onChangeSeason: (s: Season) => void;
  onChangeWeather: (w: Weather) => void;
  onUpdateAudio: (next: AudioSettings) => void;
  onUpdateHudPrefs: (next: HUDPreferences) => void;
  onExportSave: () => string;
  onImportSave: (raw: string) => boolean;
  onResetSave: () => void;
  onReturnToTitle: () => void;
  onResume: () => void;
}

export const PauseSettingsModal: React.FC<PauseSettingsModalProps> = ({
  audio,
  hudPrefs,
  season,
  weather,
  onChangeSeason,
  onChangeWeather,
  onUpdateAudio,
  onUpdateHudPrefs,
  onExportSave,
  onImportSave,
  onResetSave,
  onReturnToTitle,
  onResume,
}) => {
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleDownloadJson = () => {
    const raw = onExportSave();
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mossbound-valley-save.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Valley save exported!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18221a]/75 p-4">
      <div className="w-full max-w-lg bg-[#f7f1e1] border-2 border-[#b99f77] rounded-2xl shadow-xl overflow-hidden text-[#35261d]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#dfd1b8] bg-[#efe5ce]">
          <h2 className="font-display text-2xl font-bold">Valley Pause &amp; Settings</h2>
          <button
            type="button"
            onClick={onResume}
            aria-label="Resume game"
            className="p-1.5 rounded-lg hover:bg-[#e2d4b5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto cozy-scroll text-sm">
          {/* Audio */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Soundscape</h3>
              <button
                type="button"
                onClick={() => onUpdateAudio({ ...audio, muted: !audio.muted })}
                className="px-3 py-1 rounded-lg bg-[#ede3cc] hover:bg-[#e2d4b5] text-xs font-semibold cursor-pointer"
              >
                {audio.muted ? 'Unmute All' : 'Mute All'}
              </button>
            </div>
            <label className="block">
              <div className="flex justify-between text-xs mb-1">
                <span>Music Volume</span>
                <span className="font-mono-tabular">{Math.round(audio.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audio.musicVolume}
                onChange={(e) => onUpdateAudio({ ...audio, musicVolume: Number(e.target.value) })}
                className="w-full accent-[#3e6e48]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-xs mb-1">
                <span>Nature Ambience</span>
                <span className="font-mono-tabular">{Math.round(audio.ambienceVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audio.ambienceVolume}
                onChange={(e) => onUpdateAudio({ ...audio, ambienceVolume: Number(e.target.value) })}
                className="w-full accent-[#3e6e48]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-xs mb-1">
                <span>Sound Effects</span>
                <span className="font-mono-tabular">{Math.round(audio.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audio.sfxVolume}
                onChange={(e) => onUpdateAudio({ ...audio, sfxVolume: Number(e.target.value) })}
                className="w-full accent-[#3e6e48]"
              />
            </label>
          </div>

          {/* HUD */}
          <div className="border-t border-[#dfd1b8] pt-4 space-y-2">
            <h3 className="font-display font-bold text-base">Interface</h3>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Minimal HUD Details</span>
              <input
                type="checkbox"
                checked={hudPrefs.minimalHud}
                onChange={(e) => onUpdateHudPrefs({ ...hudPrefs, minimalHud: e.target.checked })}
                className="w-4 h-4 accent-[#3e6e48]"
              />
            </label>
          </div>

          {/* Valley Atmosphere: Season & Weather */}
          <div className="border-t border-[#dfd1b8] pt-4 space-y-3">
            <h3 className="font-display font-bold text-base">Season &amp; Weather Atmosphere</h3>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ['Spring', '🌸'],
                  ['Summer', '🌻'],
                  ['Autumn', '🍂'],
                  ['Winter', '❄️'],
                ] as [Season, string][]
              ).map(([s, emoji]) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeSeason(s)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    season === s
                      ? 'bg-[#3e6e48] text-white'
                      : 'bg-[#ede3cc] hover:bg-[#e2d4b5] text-[#35261d]'
                  }`}
                >
                  {emoji} {s}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['Sunny', '☀️'],
                  ['Breezy', '🍃'],
                  ['Cloudy', '☁️'],
                  ['Foggy', '🌫️'],
                  ['Rainy', '🌧️'],
                  ['Stormy', '⛈️'],
                  ['Snowy', '❄️'],
                ] as [Weather, string][]
              ).map(([w, emoji]) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => onChangeWeather(w)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    weather === w
                      ? 'bg-[#c97b3e] text-white'
                      : 'bg-[#ede3cc] hover:bg-[#e2d4b5] text-[#35261d]'
                  }`}
                >
                  {emoji} {w}
                </button>
              ))}
            </div>
          </div>

          {/* Save & Share Blueprint / Valley Export */}
          <div className="border-t border-[#dfd1b8] pt-4 space-y-2">
            <h3 className="font-display font-bold text-base">Save Data</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="px-3.5 py-2 rounded-lg bg-[#ede3cc] hover:bg-[#e2d4b5] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Export Save
              </button>
              <button
                type="button"
                onClick={() => setShowImport((v) => !v)}
                className="px-3.5 py-2 rounded-lg bg-[#ede3cc] hover:bg-[#e2d4b5] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-4 h-4" /> Import Save
              </button>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-3.5 py-2 rounded-lg bg-[#f2dbd6] hover:bg-[#e9c4bc] text-[#8c3227] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Reset Valley
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                    setStatusMsg('Valley reset to fresh arrival!');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#c44536] text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Reset
                </button>
              )}
            </div>
            {showImport && (
              <div className="space-y-2 pt-2">
                <textarea
                  rows={3}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste exported Mossbound JSON save data..."
                  className="w-full p-2 rounded-lg bg-[#fffaf0] border border-[#cbb797] text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    const ok = onImportSave(importText);
                    setStatusMsg(ok ? 'Save imported!' : 'Invalid save data.');
                    if (ok) setShowImport(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#3e6e48] text-white text-xs font-semibold cursor-pointer"
                >
                  Load Pasted Save
                </button>
              </div>
            )}
            {statusMsg && <div className="text-xs font-semibold text-[#3e6e48]">{statusMsg}</div>}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#dfd1b8] bg-[#efe5ce] flex items-center justify-between">
          <button
            type="button"
            onClick={onReturnToTitle}
            className="px-4 py-2 rounded-lg bg-[#ede3cc] hover:bg-[#e2d4b5] text-sm font-semibold cursor-pointer"
          >
            Title Screen
          </button>
          <button
            type="button"
            onClick={onResume}
            className="px-6 py-2 rounded-lg bg-[#3e6e48] hover:bg-[#497f54] text-white text-sm font-semibold cursor-pointer"
          >
            Resume
          </button>
        </div>
      </div>
    </div>
  );
};
