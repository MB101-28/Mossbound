import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { ITEMS } from '../game/data';

interface FishingMinigameProps {
  targetFishId: string;
  onSuccess: (fishId: string) => void;
  onCancel: () => void;
}

export const FishingMinigame: React.FC<FishingMinigameProps> = ({
  targetFishId,
  onSuccess,
  onCancel,
}) => {
  const [barPos, setBarPos] = useState(50);
  const [fishPos, setFishPos] = useState(55);
  const [progress, setProgress] = useState(32);
  const holdingRef = useRef(false);
  const stateRef = useRef({ bar: 50, barVel: 0, fish: 55, fishTarget: 60, progress: 32, done: false });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        holdingRef.current = true;
      } else if (e.code === 'Escape') {
        onCancel();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        holdingRef.current = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      if (st.done) return;

      // Gentle cozy physics
      st.barVel += (holdingRef.current ? 165 : -130) * dt;
      st.barVel *= 0.9;
      st.bar = Math.max(12, Math.min(88, st.bar + st.barVel * dt));

      if (Math.abs(st.fish - st.fishTarget) < 4 || Math.random() < 0.025) {
        st.fishTarget = 15 + Math.random() * 70;
      }
      st.fish += Math.sign(st.fishTarget - st.fish) * Math.min(Math.abs(st.fishTarget - st.fish), 34 * dt);

      const inZone = Math.abs(st.bar - st.fish) <= 15;
      st.progress = Math.max(0, Math.min(100, st.progress + (inZone ? 34 : -12) * dt));

      setBarPos(st.bar);
      setFishPos(st.fish);
      setProgress(st.progress);

      if (st.progress >= 100) {
        st.done = true;
        onSuccess(targetFishId);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onCancel, onSuccess, targetFishId]);

  const fishDef = ITEMS[targetFishId];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18221a]/60 p-4">
      <div className="w-full max-w-md bg-[#f7f1e1] border-2 border-[#b99f77] rounded-2xl shadow-xl p-5 text-[#35261d]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-xl font-bold">Reel In Gently!</h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Stop fishing"
            className="p-1 rounded-lg hover:bg-[#e5d8bc] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-[#6d5949] mb-4">
          Hold <strong>Space</strong> or press &amp; hold the Reel button below to keep the green bobber aligned with the fish!
        </p>

        {/* Horizontal cozy fishing bar */}
        <div className="relative h-12 bg-[#d5e8eb] border-2 border-[#8aaab0] rounded-xl overflow-hidden mb-4">
          <div
            style={{ left: `${barPos - 14}%`, width: '28%' }}
            className="absolute top-1 bottom-1 bg-[#6eb57c]/75 border-2 border-[#3e6e48] rounded-lg"
          />
          <div
            style={{ left: `${fishPos}%` }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-2xl select-none"
          >
            {fishDef?.emoji ?? '🐟'}
          </div>
        </div>

        {/* Progress */}
        <div className="w-full h-3 bg-[#e6dac0] rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-[#e8ba54] transition-[width] duration-75"
            style={{ width: `${Math.round(progress)}%` }}
          />
        </div>

        <button
          type="button"
          onMouseDown={() => (holdingRef.current = true)}
          onMouseUp={() => (holdingRef.current = false)}
          onMouseLeave={() => (holdingRef.current = false)}
          onTouchStart={() => (holdingRef.current = true)}
          onTouchEnd={() => (holdingRef.current = false)}
          className="w-full py-3 rounded-xl bg-[#3e6e48] active:bg-[#2f5737] text-white font-semibold text-sm cursor-pointer"
        >
          Hold to Reel Gently
        </button>
      </div>
    </div>
  );
};
