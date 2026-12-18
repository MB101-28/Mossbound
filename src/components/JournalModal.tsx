import React, { useState } from 'react';
import { Award, BookHeart, Camera, CheckCircle2, Heart, Leaf, Sparkles, Users, X } from 'lucide-react';
import { ITEMS, NPCS, QUESTS, REGION_INFO, RESTORATION_SITES, SPECIES } from '../game/data';
import { canRestoreSite, countItemInInventory, getLevelFromXp } from '../game/simulation';
import { EcosystemMetrics, GameSaveData, ProgressionCategory } from '../game/types';

export type JournalTab = 'progress' | 'quests' | 'wildlife' | 'photos' | 'restoration';

interface JournalModalProps {
  save: GameSaveData;
  ecosystem: EcosystemMetrics;
  initialTab?: JournalTab;
  onSetCompanion: (speciesId: string | null) => void;
  onRestoreFromJournal?: (siteId: string) => void;
  onClose: () => void;
}

const PROGRESS_LABELS: Record<ProgressionCategory, { label: string; desc: string; icon: string }> = {
  explorer: { label: 'Explorer', desc: 'Discover regions, landmarks, and secret paths', icon: '🧭' },
  gardener: { label: 'Gardener', desc: 'Plant, water, and harvest seasonal flora', icon: '🌱' },
  naturalist: { label: 'Naturalist', desc: 'Observe, befriend, and photograph valley wildlife', icon: '🦋' },
  crafter: { label: 'Crafter', desc: 'Shape terrain, craft furniture, and bake meals', icon: '🛠️' },
  community: { label: 'Community', desc: 'Help neighbors and restore forgotten spaces', icon: '🏡' },
};

export const JournalModal: React.FC<JournalModalProps> = ({
  save,
  ecosystem,
  initialTab = 'progress',
  onSetCompanion,
  onClose,
}) => {
  const [tab, setTab] = useState<JournalTab>(initialTab);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18221a]/70 p-4">
      <div className="w-full max-w-4xl bg-[#f7f1e1] border-2 border-[#b99f77] rounded-2xl shadow-xl overflow-hidden text-[#35261d]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-[#dfd1b8] bg-[#efe5ce]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['progress', 'Valley & Levels', Award],
                ['quests', 'Neighbors & Quests', Users],
                ['wildlife', 'Field Guide', Leaf],
                ['photos', 'Album & Memories', Camera],
                ['restoration', 'Restoration', Sparkles],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-lg text-xs md:text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${
                  tab === id ? 'bg-[#3e6e48] text-white' : 'hover:bg-[#e3d5b8]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close field journal"
            className="p-1.5 rounded-lg hover:bg-[#e2d4b5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 max-h-[76vh] overflow-y-auto cozy-scroll">
          {tab === 'progress' && (
            <div className="space-y-6">
              <div className="bg-[#efe5ce] border border-[#cbb797] rounded-xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-xl font-bold">Living Ecosystem Harmony</h3>
                    <p className="text-xs text-[#695241] mt-0.5">
                      Planting flowers, shaping ponds, placing lanterns, and restoring sites brings wildlife back.
                    </p>
                  </div>
                  <div className="font-mono-tabular text-3xl font-bold text-[#3e6e48]">
                    {ecosystem.valleyHarmonyScore}%
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 text-xs">
                  <div className="bg-[#fffaf0] rounded-lg p-2.5 border border-[#dfd1b8]">
                    <div className="text-[#6d5949]">Flora</div>
                    <div className="font-mono-tabular font-bold text-base">{ecosystem.flowerDensity}</div>
                  </div>
                  <div className="bg-[#fffaf0] rounded-lg p-2.5 border border-[#dfd1b8]">
                    <div className="text-[#6d5949]">Ponds</div>
                    <div className="font-mono-tabular font-bold text-base">{ecosystem.waterPresence}</div>
                  </div>
                  <div className="bg-[#fffaf0] rounded-lg p-2.5 border border-[#dfd1b8]">
                    <div className="text-[#6d5949]">Canopy</div>
                    <div className="font-mono-tabular font-bold text-base">{ecosystem.treeCanopy}</div>
                  </div>
                  <div className="bg-[#fffaf0] rounded-lg p-2.5 border border-[#dfd1b8]">
                    <div className="text-[#6d5949]">Lanterns</div>
                    <div className="font-mono-tabular font-bold text-base">{ecosystem.lanternGlow}</div>
                  </div>
                  <div className="bg-[#fffaf0] rounded-lg p-2.5 border border-[#dfd1b8]">
                    <div className="text-[#6d5949]">Species Seen</div>
                    <div className="font-mono-tabular font-bold text-base">{ecosystem.wildlifeDiversity}/12</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(Object.keys(PROGRESS_LABELS) as ProgressionCategory[]).map((cat) => {
                  const meta = PROGRESS_LABELS[cat];
                  const lvl = getLevelFromXp(save.progression[cat]);
                  const pct = Math.min(100, Math.round((lvl.current / lvl.next) * 100));
                  return (
                    <div
                      key={cat}
                      className="bg-[#fffaf0] border border-[#d6c6aa] rounded-xl p-4"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="font-semibold text-sm">
                          {meta.icon} {meta.label}
                        </div>
                        <div className="font-mono-tabular text-xs font-bold text-[#3e6e48]">
                          Level {lvl.level}
                        </div>
                      </div>
                      <p className="text-xs text-[#6d5949] mb-2">{meta.desc}</p>
                      <div className="w-full h-2 bg-[#e8dcc2] rounded-full overflow-hidden">
                        <div className="h-full bg-[#4e8559]" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#7a6452] mt-1">
                        {lvl.current} / {lvl.next} XP
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'quests' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg font-bold mb-2">Valley Requests</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {QUESTS.map((q) => {
                    const qp = save.quests.find((x) => x.questId === q.id);
                    const giver = NPCS.find((n) => n.id === q.giverId);
                    const status = qp?.status ?? 'available';
                    return (
                      <div
                        key={q.id}
                        className={`rounded-xl p-3.5 border ${
                          status === 'completed'
                            ? 'bg-[#e6efdf] border-[#9bc296]'
                            : 'bg-[#fffaf0] border-[#d6c6aa]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-sm">{q.title}</span>
                          <span className="text-xs font-semibold text-[#5c4838] capitalize">
                            {status}
                          </span>
                        </div>
                        <div className="text-xs text-[#6d5949] mb-1">
                          From {giver?.emoji} {giver?.name}
                        </div>
                        <p className="text-xs text-[#4a372c]">{q.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold mb-2">Pebblebrook & Valley Neighbors</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {NPCS.map((npc) => {
                    const st = save.npcs.find((n) => n.id === npc.id);
                    const hearts = st?.hearts ?? 1;
                    return (
                      <div
                        key={npc.id}
                        className="bg-[#fffaf0] border border-[#d6c6aa] rounded-xl p-3.5"
                      >
                        <div className="flex items-center gap-2.5 mb-2">
                          <span className="text-2xl">{npc.emoji}</span>
                          <div>
                            <div className="font-semibold text-sm">{npc.name}</div>
                            <div className="text-xs text-[#6d5949]">
                              {npc.role} · {REGION_INFO[npc.region].name}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 mb-1.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Heart
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < hearts ? 'fill-[#d95f6a] text-[#d95f6a]' : 'text-[#d8ccb8]'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-[#594437]">{npc.personality}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'wildlife' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg font-bold mb-2">
                  Wildlife Species ({save.discoveredSpecies.length}/{Object.keys(SPECIES).length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {Object.values(SPECIES).map((sp) => {
                    const found = save.discoveredSpecies.includes(sp.id);
                    const isComp = save.companionSpeciesId === sp.id;
                    return (
                      <div
                        key={sp.id}
                        className={`rounded-xl p-3.5 border ${
                          found ? 'bg-[#fffaf0] border-[#cbb797]' : 'bg-[#ede4cf] border-[#d8ccb5] opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="font-semibold text-sm">
                            {found ? sp.emoji : '❓'} {found ? sp.name : 'Undiscovered'}
                          </div>
                          <span className="text-[11px] text-[#6d5949] capitalize">{sp.rarity}</span>
                        </div>
                        <p className="text-xs text-[#594437] mb-2">
                          {found ? sp.description : 'Explore, plant flowers, or snap photos to discover.'}
                        </p>
                        {found && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#3e6e48]">{sp.funFact}</span>
                            <button
                              type="button"
                              onClick={() => onSetCompanion(isComp ? null : sp.id)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer shrink-0 ${
                                isComp
                                  ? 'bg-[#3e6e48] text-white'
                                  : 'bg-[#efe5ce] hover:bg-[#e3d5b8] text-[#35261d]'
                              }`}
                            >
                              {isComp ? 'Companion ✓' : 'Befriend'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    title: 'Fish Caught',
                    ids: ['fish_minnow', 'fish_moss_carp', 'fish_moon_trout', 'fish_golden_koi'],
                    found: save.discoveredFish,
                  },
                  {
                    title: 'Insects Documented',
                    ids: ['bug_sun_butterfly', 'bug_lantern_moth', 'bug_jewel_beetle', 'bug_cloud_ladybug'],
                    found: save.discoveredBugs,
                  },
                  {
                    title: 'Valley Curiosities',
                    ids: ['col_shell', 'col_feather', 'col_fossil', 'col_amber_leaf'],
                    found: save.discoveredCollectibles,
                  },
                ].map((group) => (
                  <div key={group.title} className="bg-[#fffaf0] border border-[#d6c6aa] rounded-xl p-3.5">
                    <div className="font-semibold text-sm mb-2">
                      {group.title} ({group.found.length}/{group.ids.length})
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {group.ids.map((id) => {
                        const it = ITEMS[id];
                        const has = group.found.includes(id);
                        return (
                          <div key={id} className={has ? 'text-[#35261d]' : 'text-[#9e8d7c]'}>
                            {has ? `${it?.emoji} ${it?.name}` : '❔ Undiscovered'}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'photos' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg font-bold mb-2">
                  Field Photography Album ({save.photos.length})
                </h3>
                {save.photos.length === 0 ? (
                  <div className="bg-[#fffaf0] border border-[#d6c6aa] rounded-xl p-6 text-center text-sm text-[#6d5949]">
                    Equip your Pocket Field Camera 📷 and press Space / Click outdoors to capture wildlife and valley landscapes!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {save.photos.map((p) => (
                      <div
                        key={p.id}
                        className="bg-[#fffaf0] border border-[#cbb797] rounded-xl p-2.5 shadow-sm"
                      >
                        <img
                          src={p.dataUrl}
                          alt={p.title}
                          referrerPolicy="no-referrer"
                          className="w-full aspect-[4/3] object-cover rounded-lg border border-[#dfd1b8] mb-2"
                        />
                        <div className="font-semibold text-sm">{p.title}</div>
                        <div className="text-xs text-[#6d5949]">
                          {REGION_INFO[p.region].name} · {p.season} Day {p.day}
                        </div>
                        <div className="text-xs text-[#4a372c] mt-0.5">{p.caption}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-display text-lg font-bold mb-2 flex items-center gap-2">
                  <BookHeart className="w-5 h-5 text-[#3e6e48]" /> Memory Scrapbook
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {save.memories.map((m) => (
                    <div
                      key={m.id}
                      className="bg-[#fffaf0] border border-[#d6c6aa] rounded-xl p-3.5 flex items-start gap-3"
                    >
                      <span className="text-2xl">{m.emoji}</span>
                      <div>
                        <div className="font-semibold text-sm">{m.title}</div>
                        <div className="text-[11px] text-[#7a6452]">
                          {m.season} · Day {m.day}
                        </div>
                        <p className="text-xs text-[#4a372c] mt-1">{m.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'restoration' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {RESTORATION_SITES.map((site) => {
                const done = !!save.restorations[site.id];
                const ready = canRestoreSite(save, site.id);
                return (
                  <div
                    key={site.id}
                    className={`rounded-xl p-4 border ${
                      done ? 'bg-[#e6efdf] border-[#96bf90]' : 'bg-[#fffaf0] border-[#d6c6aa]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="font-display font-bold text-base">{site.name}</h4>
                      {done ? (
                        <span className="text-xs font-semibold text-[#2d6338] flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Restored
                        </span>
                      ) : (
                        <span className="text-xs text-[#6d5949]">
                          {REGION_INFO[site.region].name}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4a372c] mb-2.5">{site.description}</p>
                    {!done && (
                      <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
                        {site.requirements.map((req) => {
                          const it = ITEMS[req.itemId];
                          const have = countItemInInventory(save.inventory, req.itemId);
                          return (
                            <span
                              key={req.itemId}
                              className={have >= req.count ? 'text-[#2f633a] font-semibold' : 'text-[#9e493f]'}
                            >
                              {it?.emoji} {it?.name} {have}/{req.count}
                            </span>
                          );
                        })}
                        {ready && (
                          <span className="text-[#3e6e48] font-semibold">
                            · Ready! Visit site & press E
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
