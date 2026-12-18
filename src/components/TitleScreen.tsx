import React from 'react';

interface TitleScreenProps {
  hasSave: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenCustomize: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  onStartNew,
  onContinue,
  onOpenCustomize,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between p-8 md:p-14 pointer-events-none"
      style={{
        background:
          'linear-gradient(105deg, rgba(24, 38, 28, 0.84) 0%, rgba(24, 38, 28, 0.54) 44%, rgba(24, 38, 28, 0.08) 100%)',
      }}
    >
      {/* Calm upper-left title & primary actions over negative space */}
      <div className="max-w-lg pt-4 md:pt-8 pointer-events-auto">
        <div className="mb-5">
          {/* Bespoke inline SVG botanical title crest */}
          <svg
            viewBox="0 0 420 120"
            className="w-full max-w-[390px] h-auto drop-shadow-[0_4px_12px_rgba(12,20,14,0.45)]"
            role="img"
            aria-label="MOSSBOUND"
          >
            <g fill="none" stroke="#9ec98a" strokeWidth="2.5" strokeLinecap="round">
              <path d="M22 86 C 36 52, 68 30, 118 26" />
              <path d="M36 58 C 24 44, 24 32, 34 26 C 44 34, 42 46, 36 58 Z" fill="#6ca864" stroke="#cfe8b8" strokeWidth="1.5" />
              <path d="M70 38 C 60 22, 66 12, 78 14 C 82 24, 78 34, 70 38 Z" fill="#85bf78" stroke="#cfe8b8" strokeWidth="1.5" />
              <circle cx="104" cy="24" r="4" fill="#f5d26b" stroke="none" />
              <circle cx="388" cy="36" r="3" fill="#9de6d1" stroke="none" />
            </g>
            <text
              x="22"
              y="88"
              fill="#f8f2e0"
              stroke="#2a3d2b"
              strokeWidth="6"
              paintOrder="stroke fill"
              fontFamily="Fraunces, Georgia, serif"
              fontSize="54"
              fontWeight="700"
              letterSpacing="3"
            >
              MOSSBOUND
            </text>
            <text
              x="26"
              y="111"
              fill="#d5e6c5"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="14"
              fontWeight="500"
              letterSpacing="2.2"
            >
              A LIVING COZY VALLEY
            </text>
          </svg>
        </div>

        <p className="text-[#e7eedd] text-base md:text-lg leading-relaxed max-w-md mb-8">
          Restore forgotten clearings, grow seasonal gardens, befriend woodland creatures, and shape your cottage at your own gentle pace.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {hasSave ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onContinue}
                className="px-6 py-3 rounded-lg bg-[#e8ba54] hover:bg-[#f0c769] active:translate-y-px text-[#2e2016] font-semibold text-base shadow-[0_3px_0_#a87f2b] transition-transform cursor-pointer whitespace-nowrap"
              >
                Continue Valley
              </button>
              <button
                type="button"
                onClick={onStartNew}
                className="px-5 py-3 rounded-lg bg-[#f6efe0] hover:bg-[#fffaf0] text-[#35261d] font-semibold text-sm border border-[#cbb797] transition-colors cursor-pointer whitespace-nowrap"
              >
                New Journey
              </button>
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onStartNew}
              className="px-7 py-3.5 rounded-lg bg-[#e8ba54] hover:bg-[#f0c769] active:translate-y-px text-[#2e2016] font-semibold text-base shadow-[0_3px_0_#a87f2b] transition-transform cursor-pointer whitespace-nowrap"
            >
              Enter the Valley
            </button>
          )}
          <button
            type="button"
            onClick={onOpenCustomize}
            className="px-5 py-3 rounded-lg bg-[#2e4736] hover:bg-[#3a5944] text-[#eef5e6] font-medium text-sm border border-[#567a60] transition-colors cursor-pointer whitespace-nowrap"
          >
            Customize Look
          </button>
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="text-[#d2dec7] text-xs md:text-sm tracking-wide">
        WASD / Arrows Move · Shift Run · Space / E Interact · 1-9 Hotbar · Esc Pause
      </div>
    </div>
  );
};
