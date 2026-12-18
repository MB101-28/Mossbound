import React from 'react';
import { Compass, MapPin, Navigation, X } from 'lucide-react';
import { INITIAL_LANDMARKS, NPCS, REGION_INFO, WORLD_HEIGHT, WORLD_WIDTH } from '../game/data';
import { GameSaveData, RegionId } from '../game/types';

interface MapModalProps {
  save: GameSaveData;
  onFastTravel: (x: number, y: number, label: string) => void;
  onClose: () => void;
}

export const MapModal: React.FC<MapModalProps> = ({ save, onFastTravel, onClose }) => {
  const regions = Object.entries(REGION_INFO) as [
    RegionId,
    (typeof REGION_INFO)[RegionId]
  ][];

  const playerPctX = (save.playerPos.x / WORLD_WIDTH) * 100;
  const playerPctY = (save.playerPos.y / WORLD_HEIGHT) * 100;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18221a]/70 p-4">
      <div className="w-full max-w-4xl bg-[#f7f1e1] border-2 border-[#b99f77] rounded-2xl shadow-xl overflow-hidden text-[#35261d]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#dfd1b8] bg-[#efe5ce]">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#3e6e48]" />
            <h2 className="font-display text-xl font-bold">Mossbound Valley Map</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close valley map"
            className="p-1.5 rounded-lg hover:bg-[#e2d4b5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-[1fr_270px] gap-5">
          {/* Illustrated Valley Canvas Map */}
          <div className="relative w-full aspect-[5/4] bg-[#dce5cf] border-2 border-[#b8a586] rounded-xl overflow-hidden">
            {regions.map(([regId, info]) => {
              const left = (info.bounds.x1 / WORLD_WIDTH) * 100;
              const top = (info.bounds.y1 / WORLD_HEIGHT) * 100;
              const width = ((info.bounds.x2 - info.bounds.x1 + 1) / WORLD_WIDTH) * 100;
              const height = ((info.bounds.y2 - info.bounds.y1 + 1) / WORLD_HEIGHT) * 100;
              const anyLandmarkDiscovered = INITIAL_LANDMARKS.some(
                (lm) => lm.region === regId && save.landmarks[lm.id]
              );
              return (
                <div
                  key={regId}
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    width: `${width}%`,
                    height: `${height}%`,
                    backgroundColor: anyLandmarkDiscovered ? info.themeColor : '#757d72',
                    opacity: anyLandmarkDiscovered ? 0.34 : 0.65,
                  }}
                  className="absolute border border-[#5e5244]/25 flex items-center justify-center p-2 text-center"
                >
                  <span className="font-display font-bold text-xs md:text-sm text-[#241b15] bg-[#f7f1e1]/80 px-2 py-0.5 rounded">
                    {anyLandmarkDiscovered ? info.name : 'Uncharted Mist'}
                  </span>
                </div>
              );
            })}

            {/* River ribbon */}
            <svg viewBox="0 0 120 96" className="absolute inset-0 w-full h-full pointer-events-none">
              <ellipse cx="18" cy="72" rx="11" ry="8" fill="rgba(70, 145, 175, 0.55)" />
              <path
                d="M 14 51 Q 45 54, 68 49 T 108 51"
                fill="none"
                stroke="rgba(70, 145, 175, 0.6)"
                strokeWidth="2.5"
              />
            </svg>

            {/* NPCs */}
            {save.npcs.map((n) => {
              const def = NPCS.find((d) => d.id === n.id);
              return (
                <div
                  key={n.id}
                  title={`${def?.name}: ${def?.role}`}
                  style={{
                    left: `${(n.x / WORLD_WIDTH) * 100}%`,
                    top: `${(n.y / WORLD_HEIGHT) * 100}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 text-sm pointer-events-none"
                >
                  {def?.emoji}
                </div>
              );
            })}

            {/* Discovered Landmarks */}
            {INITIAL_LANDMARKS.map((lm) => {
              const found = !!save.landmarks[lm.id];
              if (!found) return null;
              return (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => onFastTravel(lm.x, lm.y + 1, lm.name)}
                  title={`Fast travel to ${lm.name}`}
                  style={{
                    left: `${(lm.x / WORLD_WIDTH) * 100}%`,
                    top: `${(lm.y / WORLD_HEIGHT) * 100}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#e8ba54] border-2 border-[#35261d] flex items-center justify-center shadow cursor-pointer hover:scale-110 transition-transform"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#35261d]" />
                </button>
              );
            })}

            {/* Player marker */}
            <div
              style={{ left: `${playerPctX}%`, top: `${playerPctY}%` }}
              title="You are here"
              className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#3e6e48] border-2 border-white shadow-md"
            />
          </div>

          {/* Landmarks & Fast Travel List */}
          <div className="space-y-2 max-h-[380px] overflow-y-auto cozy-scroll">
            <h3 className="font-display font-bold text-base">Discovered Landmarks</h3>
            <p className="text-xs text-[#6d5949] mb-2">
              Explore regions to lift the mist and unlock instant travel signposts.
            </p>
            {INITIAL_LANDMARKS.map((lm) => {
              const found = !!save.landmarks[lm.id];
              return (
                <div
                  key={lm.id}
                  className={`p-3 rounded-xl border ${
                    found ? 'bg-[#fffaf0] border-[#cbb797]' : 'bg-[#ede4cf] border-[#d8ccb5] opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-xs">
                      {found ? lm.name : `Unexplored (${REGION_INFO[lm.region].name})`}
                    </div>
                    {found && (
                      <button
                        type="button"
                        onClick={() => onFastTravel(lm.x, lm.y + 1, lm.name)}
                        className="px-2 py-1 rounded bg-[#3e6e48] hover:bg-[#497f54] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Navigation className="w-3 h-3" /> Visit
                      </button>
                    )}
                  </div>
                  {found && <p className="text-[11px] text-[#6d5949] mt-1">{lm.description}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
