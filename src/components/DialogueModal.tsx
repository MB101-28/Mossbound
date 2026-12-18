import React from 'react';
import { Gift, Heart, Sparkles, X } from 'lucide-react';
import { ITEMS, QUESTS } from '../game/data';
import { countItemInInventory } from '../game/simulation';
import { GameSaveData, NPCDef, NPCState } from '../game/types';

interface DialogueModalProps {
  npcDef: NPCDef;
  npcState: NPCState;
  save: GameSaveData;
  dialogueText: string;
  onChatMore: () => void;
  onGiftSelectedItem: () => void;
  onAcceptOrCompleteQuest: (questId: string) => void;
  onClose: () => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  npcDef,
  npcState,
  save,
  dialogueText,
  onChatMore,
  onGiftSelectedItem,
  onAcceptOrCompleteQuest,
  onClose,
}) => {
  const selectedSlot = save.inventory[save.selectedHotbarIndex];
  const selectedItem = selectedSlot ? ITEMS[selectedSlot.itemId] : null;
  const canGift = !!selectedItem && selectedItem.category !== 'tool' && !npcState.giftedToday;

  const npcQuests = QUESTS.filter((q) => q.giverId === npcDef.id);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-[#18221a]/35 p-4 md:p-8">
      <div className="w-full max-w-2xl bg-[#f7f1e1] border-2 border-[#b99f77] rounded-2xl shadow-xl p-5 text-[#35261d]">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#e9dec4] border border-[#cbb797] flex items-center justify-center text-2xl">
              {npcDef.emoji}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xl font-bold">{npcDef.name}</h3>
                <span className="text-xs text-[#6d5949]">· {npcDef.role}</span>
              </div>
              <div className="flex items-center gap-1 mt-0.5 text-xs text-[#b85858]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < npcState.hearts ? 'fill-[#d95f6a] text-[#d95f6a]' : 'text-[#cbb797]'
                    }`}
                  />
                ))}
                <span className="ml-1 text-[#6d5949] font-mono-tabular">
                  {npcState.friendship}/100
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialogue"
            className="p-1.5 rounded-lg hover:bg-[#e5d8bc] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-base leading-relaxed bg-[#fffaf0] border border-[#dfd1b8] rounded-xl p-4 mb-4">
          “{dialogueText}”
        </p>

        {/* Villager quests */}
        {npcQuests.map((q) => {
          const qp = save.quests.find((x) => x.questId === q.id);
          if (!qp || qp.status === 'completed') return null;

          let ready = false;
          let progressText = '';
          if (q.type === 'deliver') {
            const have = countItemInInventory(save.inventory, q.targetId);
            ready = have >= q.targetCount;
            progressText = `${Math.min(have, q.targetCount)}/${q.targetCount} ${ITEMS[q.targetId]?.name ?? ''}`;
          } else if (q.type === 'photo') {
            ready = save.photos.some((p) => p.subjects.length > 0);
            progressText = ready ? 'Photo captured!' : '0/1 wildlife photo';
          } else if (q.type === 'restore') {
            const count = Object.values(save.restorations).filter(Boolean).length;
            ready = count >= q.targetCount;
            progressText = `${count}/${q.targetCount} restored`;
          }

          return (
            <div
              key={q.id}
              className="flex flex-wrap items-center justify-between gap-3 bg-[#efe5ce] border border-[#cbb797] rounded-xl px-4 py-2.5 mb-3"
            >
              <div>
                <div className="font-semibold text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#b37c24]" /> {q.title}
                </div>
                <div className="text-xs text-[#695241]">
                  {q.description} · <span className="font-mono-tabular font-semibold">{progressText}</span>
                </div>
              </div>
              <button
                type="button"
                disabled={qp.status === 'active' && !ready}
                onClick={() => onAcceptOrCompleteQuest(q.id)}
                className="px-3.5 py-1.5 rounded-lg bg-[#3e6e48] disabled:bg-[#a6a095] hover:bg-[#497f54] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {qp.status === 'available' ? 'Offer Help' : ready ? 'Complete & Receive Gift' : 'In Progress'}
              </button>
            </div>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onChatMore}
              className="px-4 py-2 rounded-lg bg-[#ede3cc] hover:bg-[#e2d4b5] text-sm font-semibold cursor-pointer"
            >
              Chat More
            </button>
            <button
              type="button"
              disabled={!canGift}
              onClick={onGiftSelectedItem}
              className="px-4 py-2 rounded-lg bg-[#e8ba54] disabled:bg-[#dfd5be] disabled:text-[#8c7b6b] hover:bg-[#f0c769] text-[#2e2016] text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Gift className="w-4 h-4" />
              {npcState.giftedToday
                ? 'Gifted Today'
                : selectedItem && selectedItem.category !== 'tool'
                ? `Gift ${selectedItem.name}`
                : 'Select Item in Hotbar to Gift'}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#35261d] text-[#f7f1e1] text-sm font-semibold cursor-pointer"
          >
            Say Goodbye
          </button>
        </div>
      </div>
    </div>
  );
};
