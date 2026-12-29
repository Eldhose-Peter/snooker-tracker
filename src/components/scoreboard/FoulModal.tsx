'use client';

import React, { useState } from 'react';
import { AlertTriangle, Check, Users } from 'lucide-react';
import { Player } from '@/types/snooker';
import { ModalDialog } from '@/components/modals/ModalDialog';

interface FoulModalProps {
  isOpen: boolean;
  onClose: () => void;
  fouledPlayerIndex: number;
  players: Player[];
  redsRemaining?: number;
  onConfirmFoul: (
    points: number, 
    target: 'all_opponents' | 'next_player' | number, 
    awardFreeBall: boolean, 
    passBack: boolean,
    redsPocketed?: number
  ) => void;
}

export const FoulModal: React.FC<FoulModalProps> = ({
  isOpen,
  onClose,
  fouledPlayerIndex,
  players,
  redsRemaining = 0,
  onConfirmFoul,
}) => {
  const [selectedPoints, setSelectedPoints] = useState<number>(4);
  const [targetRecipient, setTargetRecipient] = useState<'all_opponents' | 'next_player' | number>('all_opponents');
  const [isFreeBall, setIsFreeBall] = useState<boolean>(false);
  const [passBack, setPassBack] = useState<boolean>(false);
  const [redsPocketed, setRedsPocketed] = useState<number>(0);

  const fouledPlayer = players[fouledPlayerIndex] || { name: `Player ${fouledPlayerIndex + 1}` };
  const nextPlayerIndex = (fouledPlayerIndex + 1) % players.length;
  const isMultiplayer = players.length > 2;

  const foulOptions = [
    { points: 4, label: 'General / 4 pts', shortLabel: 'General', color: 'bg-emerald-500' },
    { points: 5, label: 'Blue Ball / 5 pts', shortLabel: 'Blue', color: 'bg-blue-500' },
    { points: 6, label: 'Pink Ball / 6 pts', shortLabel: 'Pink', color: 'bg-pink-500' },
    { points: 7, label: 'Black Ball / 7 pts', shortLabel: 'Black', color: 'bg-zinc-900 border border-white/30' },
  ];

  const handleApply = () => {
    onConfirmFoul(selectedPoints, targetRecipient, isFreeBall, passBack, redsPocketed);
    setSelectedPoints(4);
    setTargetRecipient('all_opponents');
    setIsFreeBall(false);
    setPassBack(false);
    setRedsPocketed(0);
    onClose();
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="foul-modal-title"
      lightDismiss
      placement="bottom-sheet"
      panelClassName="w-full sm:w-[32rem] max-w-lg bg-[#f2f2f7] dark:bg-[#1c1c1e] text-zinc-900 dark:text-[#f5f5f7] rounded-t-[32px] sm:rounded-[32px] border-t sm:border border-black/[0.08] dark:border-white/[0.1] shadow-2xl p-4 sm:p-6 space-y-4 max-h-[92dvh] overflow-y-auto pb-safe"
    >
        {/* Apple 36x5px Grabber Pill */}
        <div className="w-9 h-[5px] rounded-full bg-black/20 dark:bg-white/20 mx-auto flex-shrink-0" />

        {/* Apple Navigation Header: Cancel leading, Title centered, Apply trailing */}
        <div className="flex items-center justify-between pb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-1 text-[17px] text-[#007aff] dark:text-[#0a84ff] font-normal hover:opacity-70 transition cursor-pointer select-none"
          >
            Cancel
          </button>
          
          <div className="text-center">
            <h1 id="foul-modal-title" className="text-[17px] font-semibold text-zinc-900 dark:text-white leading-tight">
              Foul Penalty
            </h1>
            <p className="text-[11px] text-[#d70015] dark:text-[#ff453a] font-medium">
              Committed by {fouledPlayer.name}
            </p>
          </div>

          <button
            type="button"
            onClick={handleApply}
            className="min-h-[44px] px-1 text-[17px] text-[#d70015] dark:text-[#ff453a] font-semibold hover:opacity-70 transition cursor-pointer select-none"
          >
            Apply
          </button>
        </div>

        {/* Apple Segmented Picker: Penalty Points (4-7) */}
        <fieldset className="space-y-1.5">
          <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 px-1">
            Penalty Points
          </legend>
          <div className="bg-black/[0.06] dark:bg-white/[0.08] p-1 rounded-2xl grid grid-cols-4 gap-1">
            {foulOptions.map((opt) => {
              const isSelected = selectedPoints === opt.points;
              return (
                <button
                  key={opt.points}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedPoints(opt.points)}
                  className={`min-h-[44px] py-2 px-1 rounded-xl flex flex-col items-center justify-center transition-[transform,background-color,color,box-shadow] cursor-pointer active:scale-95 select-none ${
                    isSelected
                      ? 'bg-white dark:bg-[#636366] text-zinc-950 dark:text-white shadow-sm font-bold'
                      : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${opt.color} shadow-xs flex-shrink-0`} aria-hidden="true" />
                    <span className="font-mono text-base font-extrabold">{opt.points}</span>
                  </div>
                  <span className="text-[10px] opacity-80 leading-tight truncate">
                    {opt.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Recipient Selection (Multiplayer) - Apple Segmented Picker & Inset Group */}
        {isMultiplayer && (
          <fieldset className="space-y-1.5">
            <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 px-1 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              Award Penalty Points To
            </legend>

            {/* Quick Segmented Choice */}
            <div className="bg-black/[0.06] dark:bg-white/[0.08] p-1 rounded-2xl grid grid-cols-2 gap-1 mb-2">
              <button
                type="button"
                aria-pressed={targetRecipient === 'all_opponents'}
                onClick={() => setTargetRecipient('all_opponents')}
                className={`min-h-[44px] py-2 px-2 rounded-xl text-xs font-semibold transition-[background-color,color,box-shadow] cursor-pointer text-center select-none ${
                  targetRecipient === 'all_opponents'
                    ? 'bg-white dark:bg-[#636366] text-zinc-950 dark:text-white shadow-sm font-bold'
                    : 'text-zinc-700 dark:text-zinc-300'
                }`}
              >
                All Opponents (+{selectedPoints} each)
              </button>
              <button
                type="button"
                aria-pressed={targetRecipient === 'next_player'}
                onClick={() => setTargetRecipient('next_player')}
                className={`min-h-[44px] py-2 px-2 rounded-xl text-xs font-semibold transition-[background-color,color,box-shadow] cursor-pointer text-center select-none ${
                  targetRecipient === 'next_player'
                    ? 'bg-white dark:bg-[#636366] text-zinc-950 dark:text-white shadow-sm font-bold'
                    : 'text-zinc-700 dark:text-zinc-300'
                }`}
              >
                Next Player (+{selectedPoints})
              </button>
            </div>

            {/* Inset List for Specific Player Nomination */}
            <div className="bg-white dark:bg-[#2c2c2e] rounded-2xl border border-black/[0.04] dark:border-white/[0.06] divide-y divide-black/[0.06] dark:divide-white/[0.08] max-h-36 overflow-y-auto">
              {players.map((p, idx) => {
                if (idx === fouledPlayerIndex) return null;
                const isSelected = targetRecipient === idx;
                const isNext = idx === nextPlayerIndex;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setTargetRecipient(idx)}
                    className="w-full min-h-[44px] px-3 py-2.5 flex items-center justify-between text-left transition hover:bg-black/[0.02] dark:hover:bg-white/[0.03] cursor-pointer"
                  >
                    <div>
                      <span className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-white block">
                        {p.name} {isNext && <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">(Next Turn)</span>}
                      </span>
                      <span className="text-[10px] text-zinc-600 dark:text-zinc-400">
                        Award +{selectedPoints} pts only to {p.name}
                      </span>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[#007aff] dark:text-[#0a84ff] flex-shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        {/* Tactical Options - Apple Inset Grouped Card */}
        <fieldset className="space-y-1.5">
          <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 px-1">
            Tactical Adjustments
          </legend>

          <div className="bg-white dark:bg-[#2c2c2e] rounded-2xl border border-black/[0.04] dark:border-white/[0.06] divide-y divide-black/[0.06] dark:divide-white/[0.08]">
            
            {/* Reds Pocketed on Foul (Segmented Control inside row) */}
            {redsRemaining > 0 && (
              <div className="p-3 flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-white block">
                    Reds Pocketed
                  </span>
                  <span className="text-[10px] text-zinc-600 dark:text-zinc-400 block leading-tight">
                    Foul reds are permanently removed
                  </span>
                </div>
                <div className="bg-black/[0.06] dark:bg-white/[0.08] p-0.5 rounded-xl flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Decrease pocketed reds"
                    disabled={redsPocketed <= 0}
                    onClick={() => setRedsPocketed(prev => Math.max(0, prev - 1))}
                    className="w-11 h-11 rounded-lg bg-white dark:bg-[#48484a] text-zinc-900 dark:text-white font-bold text-lg flex items-center justify-center shadow-xs disabled:opacity-30 cursor-pointer active:scale-95 transition-[transform,opacity]"
                  >
                    −
                  </button>
                  <span className="min-w-[24px] text-center font-mono text-sm font-bold tabular-nums text-zinc-900 dark:text-white">
                    {redsPocketed}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase pocketed reds"
                    disabled={redsPocketed >= redsRemaining}
                    onClick={() => setRedsPocketed(prev => Math.min(redsRemaining, prev + 1))}
                    className="w-11 h-11 rounded-lg bg-white dark:bg-[#48484a] text-zinc-900 dark:text-white font-bold text-lg flex items-center justify-center shadow-xs disabled:opacity-30 cursor-pointer active:scale-95 transition-[transform,opacity]"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Award Free Ball Toggle */}
            <label
              htmlFor="foul-free-ball"
              className="p-3 min-h-[48px] flex items-center justify-between gap-2 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition"
            >
              <div>
                <span className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-white block">
                  Award Free Ball
                </span>
                <span className="text-[10px] text-zinc-600 dark:text-zinc-400 block leading-tight">
                  Incoming player snookered on all balls on
                </span>
              </div>
              <input
                id="foul-free-ball"
                name="awardFreeBall"
                type="checkbox"
                switch=""
                checked={isFreeBall}
                onChange={(e) => setIsFreeBall(e.target.checked)}
                className="w-5 h-5 cursor-pointer"
              />
            </label>

            {/* Pass Turn Back Toggle */}
            <label
              htmlFor="foul-pass-back"
              className="p-3 min-h-[48px] flex items-center justify-between gap-2 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition"
            >
              <div>
                <span className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-white block">
                  Pass Turn Back
                </span>
                <span className="text-[10px] text-zinc-600 dark:text-zinc-400 block leading-tight">
                  Make {fouledPlayer.name} play again from current position
                </span>
              </div>
              <input
                id="foul-pass-back"
                name="passBack"
                type="checkbox"
                switch=""
                checked={passBack}
                onChange={(e) => setPassBack(e.target.checked)}
                className="w-5 h-5 cursor-pointer"
              />
            </label>

          </div>
        </fieldset>

        {/* Primary Action Button - Apple Prominent Capsule */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleApply}
            className="w-full min-h-[48px] py-3.5 px-6 rounded-full bg-[#d70015] hover:bg-[#b80012] dark:bg-[#ff453a] dark:hover:bg-[#ff3b30] text-white font-semibold text-sm sm:text-base shadow-lg shadow-rose-950/20 flex items-center justify-center space-x-2 transition active:scale-[0.98] cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            <span>Apply Foul (+{selectedPoints} pts)</span>
          </button>
        </div>
    </ModalDialog>
  );
};