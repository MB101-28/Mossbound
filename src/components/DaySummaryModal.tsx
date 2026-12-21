import React from 'react';
import { DaySummaryReport } from '../game/types';
import { getSeasonEmoji, getWeatherEmoji } from '../game/weather';

interface DaySummaryModalProps {
  summary: DaySummaryReport;
  totalCoins: number;
  onContinue: () => void;
}

export const DaySummaryModal: React.FC<DaySummaryModalProps> = ({
  summary,
  totalCoins,
  onContinue,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1512]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Morning Summary"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#f7f1e1] border-2 border-[#c7ab7e] shadow-2xl p-5 sm:p-6 text-[#35261d] space-y-4">
        <div className="text-center space-y-1">
          <div className="text-3xl">
            {getSeasonEmoji(summary.season)} {getWeatherEmoji(summary.weather)}
          </div>
          <h2 className="text-xl font-bold">
            Good Morning! Day {summary.day}
          </h2>
          <p className="text-xs text-[#695241] font-medium">
            {summary.season} · Forecast: {summary.weather}
          </p>
        </div>

        {summary.festivalName && (
          <div className="rounded-xl bg-[#fff3cc] border border-[#ddb352] px-3.5 py-2.5 text-center text-xs sm:text-sm font-bold text-[#6e4a0c]">
            {summary.festivalEmoji} Today is the {summary.festivalName}!
          </div>
        )}

        {/* Overnight Shipping Ledger */}
        <div className="rounded-xl bg-[#fffaf0] border border-[#d6c5a7] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#695241]">
            <span>📦 Overnight Shipping</span>
            <span className="font-mono-tabular">{summary.shippedCount} item(s)</span>
          </div>
          {summary.shippedBreakdown.length > 0 ? (
            <div className="space-y-1 border-t border-[#e8dbc2] pt-2">
              {summary.shippedBreakdown.map((b) => (
                <div key={b.category} className="flex justify-between text-xs sm:text-sm">
                  <span>{b.category} (×{b.count})</span>
                  <span className="font-mono-tabular font-bold text-[#8a6116]">+{b.amount} 🪙</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#7d6857]">Nothing shipped last night—rest up and enjoy today!</p>
          )}
          <div className="flex justify-between items-center border-t border-[#d6c5a7] pt-2 text-sm font-bold">
            <span>Total Earned</span>
            <span className="font-mono-tabular text-[#3f6b47]">+{summary.shippedEarnings} 🪙</span>
          </div>
        </div>

        {/* Valley Highlights */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl bg-[#e9f2e6] border border-[#b8cfb2] p-2">
            <div className="text-base">💦</div>
            <div className="font-bold font-mono-tabular">{summary.cropsWateredBySprinklers}</div>
            <div className="text-[10px] text-[#4b6948]">Auto-Watered</div>
          </div>
          <div className="rounded-xl bg-[#f5eed8] border border-[#d9c79e] p-2">
            <div className="text-base">🌾</div>
            <div className="font-bold font-mono-tabular">{summary.cropsReadyCount}</div>
            <div className="text-[10px] text-[#6d5949]">Ready Crops</div>
          </div>
          <div className="rounded-xl bg-[#f5ebdf] border border-[#d9c0a8] p-2">
            <div className="text-base">🍯</div>
            <div className="font-bold font-mono-tabular">{summary.artisanReadyCount}</div>
            <div className="text-[10px] text-[#6d5949]">Artisan Ready</div>
          </div>
        </div>

        <p className="text-center text-xs italic text-[#695241]">{summary.fortuneNote}</p>

        <button
          type="button"
          onClick={onContinue}
          className="w-full py-2.5 rounded-xl bg-[#3e6e48] hover:bg-[#497f54] text-[#f7f1e1] font-bold text-sm shadow cursor-pointer"
        >
          Step Into the Valley ({totalCoins} 🪙) 🌿
        </button>
      </div>
    </div>
  );
};
