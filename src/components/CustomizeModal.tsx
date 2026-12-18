import React from 'react';
import { X } from 'lucide-react';
import { PlayerAppearance } from '../game/types';

interface CustomizeModalProps {
  appearance: PlayerAppearance;
  onChange: (next: PlayerAppearance) => void;
  onClose: () => void;
}

const SKIN_TONES = ['#f9dfd0', '#f3cfb6', '#dca988', '#b87d56', '#7d4f33'];
const HAIR_COLORS = ['#6e4736', '#2c2220', '#d8a657', '#b5563c', '#7b8a99', '#8a597a'];
const OUTFIT_COLORS = ['#3a6249', '#b85c4f', '#52739e', '#8e6b4d', '#7b5f8c'];

export const CustomizeModal: React.FC<CustomizeModalProps> = ({
  appearance,
  onChange,
  onClose,
}) => {
  const update = <K extends keyof PlayerAppearance>(key: K, val: PlayerAppearance[K]) => {
    onChange({ ...appearance, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18221a]/70 p-4">
      <div className="w-full max-w-2xl bg-[#f7f1e1] border-2 border-[#b99f77] rounded-2xl shadow-xl overflow-hidden text-[#35261d]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#dfd1b8] bg-[#efe5ce]">
          <h2 className="font-display text-2xl font-bold">Customize Traveler</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close character customization"
            className="p-2 rounded-lg hover:bg-[#e2d4b5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 max-h-[75vh] overflow-y-auto cozy-scroll">
          {/* Live SVG Character Preview */}
          <div className="flex flex-col items-center justify-center bg-[#e9dec4] border border-[#cfbe9f] rounded-xl p-5">
            <svg viewBox="-40 -60 80 100" className="w-36 h-44">
              <ellipse cx="0" cy="28" rx="20" ry="7" fill="rgba(40,30,20,0.2)" />
              {appearance.backpack !== 'none' && (
                <rect
                  x="-18"
                  y="-6"
                  width="36"
                  height="26"
                  rx="4"
                  fill={appearance.backpack === 'wicker' ? '#b5844c' : '#58825b'}
                />
              )}
              <rect x="-12" y="16" width="9" height="11" fill={appearance.shoes === 'slippers' ? '#d98a7c' : '#4a3228'} />
              <rect x="3" y="16" width="9" height="11" fill={appearance.shoes === 'slippers' ? '#d98a7c' : '#4a3228'} />
              <rect x="-15" y="-6" width="30" height="24" rx="3" fill={appearance.outfitColor} />
              {appearance.accessory === 'scarf' && (
                <rect x="-13" y="-8" width="26" height="6" rx="2" fill="#e06c53" />
              )}
              <circle cx="0" cy="-20" r="15" fill={appearance.skinTone} />
              <path
                d="M -15 -22 A 15 15 0 0 1 15 -22 Z"
                fill={appearance.hairColor}
              />
              {(appearance.hairStyle === 'long' || appearance.hairStyle === 'braids') && (
                <>
                  <rect x="-16" y="-20" width="7" height="18" fill={appearance.hairColor} />
                  <rect x="9" y="-20" width="7" height="18" fill={appearance.hairColor} />
                </>
              )}
              {appearance.hairStyle === 'bun' && (
                <circle cx="0" cy="-37" r="6" fill={appearance.hairColor} />
              )}
              <circle cx="-5" cy="-19" r="2" fill="#2c201b" />
              <circle cx="5" cy="-19" r="2" fill="#2c201b" />
              {appearance.glasses !== 'none' && (
                <g fill="none" stroke={appearance.glasses === 'sun_amber' ? '#d98c36' : '#5e4934'} strokeWidth="1.6">
                  <rect x="-10" y="-23" width="7" height="6" rx="1" />
                  <rect x="3" y="-23" width="7" height="6" rx="1" />
                </g>
              )}
              {appearance.hat === 'witch_moss' && (
                <g>
                  <ellipse cx="0" cy="-30" rx="26" ry="6" fill="#2e453b" />
                  <polygon points="-13,-31 0,-54 13,-31" fill="#2e453b" />
                  <rect x="-10" y="-34" width="20" height="3" fill="#c49d56" />
                </g>
              )}
              {appearance.hat === 'straw_sun' && (
                <g>
                  <ellipse cx="0" cy="-30" rx="24" ry="6" fill="#e5c675" />
                  <rect x="-11" y="-40" width="22" height="10" fill="#e5c675" />
                </g>
              )}
              {appearance.hat === 'mushroom_cap' && (
                <g>
                  <path d="M -20 -31 A 20 18 0 0 1 20 -31 Z" fill="#d95750" />
                  <circle cx="-7" cy="-39" r="2.5" fill="#faf4e6" />
                  <circle cx="6" cy="-37" r="2.5" fill="#faf4e6" />
                </g>
              )}
              {appearance.hat === 'knit_beanie' && (
                <path d="M -16 -29 A 16 14 0 0 1 16 -29 Z" fill="#d98a4c" />
              )}
              {appearance.hat === 'flower_crown' && (
                <g>
                  <circle cx="-9" cy="-31" r="3" fill="#f28da8" />
                  <circle cx="0" cy="-32" r="3" fill="#f5d25d" />
                  <circle cx="9" cy="-31" r="3" fill="#98d98e" />
                </g>
              )}
            </svg>
            <div className="mt-2 font-display font-bold text-lg">{appearance.name || 'Rowan'}</div>
          </div>

          {/* Options */}
          <div className="space-y-4 text-sm">
            <div>
              <label className="block font-semibold mb-1" htmlFor="player-name-input">
                Traveler Name
              </label>
              <input
                id="player-name-input"
                type="text"
                maxLength={16}
                value={appearance.name}
                onChange={(e) => update('name', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#fffaf0] border border-[#cbb797] text-[#35261d]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="font-semibold mb-1.5">Skin Tone</div>
                <div className="flex gap-2">
                  {SKIN_TONES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Skin tone ${c}`}
                      onClick={() => update('skinTone', c)}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        appearance.skinTone === c ? 'border-[#2f5e39] scale-110' : 'border-[#b99f77]'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="font-semibold mb-1.5">Hair Color</div>
                <div className="flex gap-2 flex-wrap">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Hair color ${c}`}
                      onClick={() => update('hairColor', c)}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        appearance.hairColor === c ? 'border-[#2f5e39] scale-110' : 'border-[#b99f77]'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1" htmlFor="hair-style-select">
                  Hairstyle
                </label>
                <select
                  id="hair-style-select"
                  value={appearance.hairStyle}
                  onChange={(e) => update('hairStyle', e.target.value as PlayerAppearance['hairStyle'])}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#fffaf0] border border-[#cbb797]"
                >
                  <option value="long">Long Flowing</option>
                  <option value="bob">Cozy Bob</option>
                  <option value="curly">Woodland Curls</option>
                  <option value="bun">Top Bun</option>
                  <option value="short">Short Crop</option>
                  <option value="braids">Twin Braids</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1" htmlFor="hat-select">
                  Hat
                </label>
                <select
                  id="hat-select"
                  value={appearance.hat}
                  onChange={(e) => update('hat', e.target.value as PlayerAppearance['hat'])}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#fffaf0] border border-[#cbb797]"
                >
                  <option value="witch_moss">Moss Witch Hat</option>
                  <option value="straw_sun">Sunpetal Straw Hat</option>
                  <option value="mushroom_cap">Glowcap Beret</option>
                  <option value="knit_beanie">Autumn Knit Beanie</option>
                  <option value="flower_crown">Meadow Flower Crown</option>
                  <option value="none">No Hat</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1" htmlFor="outfit-select">
                  Outfit
                </label>
                <select
                  id="outfit-select"
                  value={appearance.outfit}
                  onChange={(e) => update('outfit', e.target.value as PlayerAppearance['outfit'])}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#fffaf0] border border-[#cbb797]"
                >
                  <option value="forest_cloak">Forest Cloak</option>
                  <option value="meadow_dress">Meadow Dress</option>
                  <option value="overalls">Gardener Overalls</option>
                  <option value="baker_apron">Village Baker Apron</option>
                  <option value="knit_sweater">Cozy Knit Sweater</option>
                </select>
              </div>
              <div>
                <div className="font-semibold mb-1.5">Outfit Tint</div>
                <div className="flex gap-2">
                  {OUTFIT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Outfit color ${c}`}
                      onClick={() => update('outfitColor', c)}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        appearance.outfitColor === c ? 'border-[#2f5e39] scale-110' : 'border-[#b99f77]'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1" htmlFor="glasses-select">
                  Glasses
                </label>
                <select
                  id="glasses-select"
                  value={appearance.glasses}
                  onChange={(e) => update('glasses', e.target.value as PlayerAppearance['glasses'])}
                  className="w-full px-2 py-1.5 rounded-lg bg-[#fffaf0] border border-[#cbb797]"
                >
                  <option value="none">None</option>
                  <option value="round_brass">Round Brass</option>
                  <option value="square_wood">Square Wood</option>
                  <option value="sun_amber">Amber Tint</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1" htmlFor="backpack-select">
                  Backpack
                </label>
                <select
                  id="backpack-select"
                  value={appearance.backpack}
                  onChange={(e) => update('backpack', e.target.value as PlayerAppearance['backpack'])}
                  className="w-full px-2 py-1.5 rounded-lg bg-[#fffaf0] border border-[#cbb797]"
                >
                  <option value="wicker">Wicker Basket</option>
                  <option value="leaf_pack">Leaf Pack</option>
                  <option value="canvas">Canvas Pack</option>
                  <option value="none">None</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1" htmlFor="accessory-select">
                  Accessory
                </label>
                <select
                  id="accessory-select"
                  value={appearance.accessory}
                  onChange={(e) => update('accessory', e.target.value as PlayerAppearance['accessory'])}
                  className="w-full px-2 py-1.5 rounded-lg bg-[#fffaf0] border border-[#cbb797]"
                >
                  <option value="none">None</option>
                  <option value="scarf">Warm Scarf</option>
                  <option value="satchel">Field Satchel</option>
                  <option value="bell_ribbon">Bell Ribbon</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#dfd1b8] bg-[#efe5ce] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg bg-[#3e6e48] hover:bg-[#497f54] text-white font-semibold text-sm cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
