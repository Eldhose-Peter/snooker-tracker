'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Player, Match } from '@/types/snooker';
import { fetchPlayers, saveNewMatch, createPlayer } from '@/lib/storage';
import { 
  Play, 
  UserPlus, 
  X, 
  Shuffle, 
  ArrowLeftRight, 
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Check,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { ModalDialog } from '@/components/modals/ModalDialog';

interface MatchSetupProps {
  onStartMatch: (match: Match, players: Player[]) => void;
}

export const MatchSetup: React.FC<MatchSetupProps> = ({ onStartMatch }) => {
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);

  // Match configuration: Default match format to 'Single Frame' (1 frame)
  const [bestOf, setBestOf] = useState<number>(1);
  const [redsCount, setRedsCount] = useState<number>(15);
  const [starting, setStarting] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);

  // Quick Add Player Modal
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickNameError, setQuickNameError] = useState<string | null>(null);
  const [addingQuickPlayer, setAddingQuickPlayer] = useState(false);
  const quickInputRef = useRef<HTMLInputElement | null>(null);

  const loadPlayers = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchPlayers();
      setAllPlayers(data);
      setSelectedPlayers(prev => (prev.length > 0 ? prev : data.length >= 2 ? [data[0], data[1]] : []));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load players right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    fetchPlayers()
      .then(data => {
        if (!isMounted) return;
        setLoadError(null);
        setAllPlayers(data);
        // Default to the first two players
        if (data.length >= 2) {
          setSelectedPlayers([data[0], data[1]]);
        }
      })
      .catch(err => {
        if (!isMounted) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load players right now.');
      })
      .finally(() => {
        if (!isMounted) return;
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Only autofocus Quick Add input on desktop (pointer: fine) to avoid jumping mobile keyboards
  useEffect(() => {
    if (isQuickAddOpen && typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches) {
      const timer = setTimeout(() => quickInputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [isQuickAddOpen]);

  // Tap member: Add or remove from match
  const handleTogglePlayer = (player: Player) => {
    const isSelected = selectedPlayers.some(p => p.id === player.id);
    if (isSelected) {
      setSelectedPlayers(prev => prev.filter(p => p.id !== player.id));
    } else {
      if (selectedPlayers.length >= 6) return;
      setSelectedPlayers(prev => [...prev, player]);
    }
  };

  // Reordering: Randomise order
  const handleRandomise = () => {
    if (selectedPlayers.length < 2) return;
    setIsShuffling(true);
    setSelectedPlayers(prev => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
    setTimeout(() => setIsShuffling(false), 350);
  };

  // Reordering: Swap breaker (#1 & #2)
  const handleSwapBreaker = () => {
    if (selectedPlayers.length < 2) return;
    setSelectedPlayers(prev => {
      const copy = [...prev];
      const temp = copy[0];
      copy[0] = copy[1];
      copy[1] = temp;
      return copy;
    });
  };

  // Reordering: Shift player left/right in sequence
  const handleShiftPlayer = (index: number, direction: 'left' | 'right', e: React.MouseEvent) => {
    e.stopPropagation();
    const targetIdx = direction === 'left' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= selectedPlayers.length) return;
    setSelectedPlayers(prev => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  // Quick Add Friend
  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickName.trim();
    if (!trimmed) {
      setQuickNameError('Please enter a player name.');
      return;
    }
    setAddingQuickPlayer(true);
    try {
      const created = await createPlayer(trimmed);
      setQuickName('');
      setQuickNameError(null);
      setIsQuickAddOpen(false);
      setAllPlayers(prev => [...prev.filter(p => p.id !== created.id), created]);
      if (selectedPlayers.length < 6) {
        setSelectedPlayers(prev => [...prev.filter(p => p.id !== created.id), created]);
      }
    } catch (err) {
      setQuickNameError(err instanceof Error ? err.message : 'Unable to add player. Please try again.');
    } finally {
      setAddingQuickPlayer(false);
    }
  };

  // Start Match
  const handleStartMatch = async () => {
    if (selectedPlayers.length < 2) return;
    setStarting(true);
    setStartError(null);
    try {
      const playerIds = selectedPlayers.map(p => p.id);
      const newMatch = await saveNewMatch(playerIds, bestOf, redsCount);
      onStartMatch(newMatch, selectedPlayers);
    } catch (err) {
      setStartError(err instanceof Error ? err.message : 'Could not start match. Check your connection and retry.');
    } finally {
      setStarting(false);
    }
  };

  // Apple Segmented Control options
  const formatOptions = [
    { value: 1, label: 'Single Frame', shortLabel: '1 Frame' },
    { value: 3, label: 'Best of 3', shortLabel: 'Bo3' },
    { value: 5, label: 'Best of 5', shortLabel: 'Bo5' },
    { value: 7, label: 'Best of 7', shortLabel: 'Bo7' },
  ];

  const redsOptions = [
    { value: 15, label: '15 Reds' },
    { value: 10, label: '10 Reds' },
    { value: 6, label: '6 Reds' },
  ];

  const isValidMatch = selectedPlayers.length >= 2;
  const isAtMaxPlayers = selectedPlayers.length >= 6;

  return (
    <div className="w-full max-w-lg mx-auto px-3 sm:px-4 py-2 sm:py-3 flex-1 flex flex-col justify-between gap-4 animate-fade-in">
      <h1 className="visually-hidden">Start New Match</h1>

      {/* ------------------------------------------------------------- */}
      {/* UNIFIED PLAYER SELECTION (APPLE GROUPED LIST STYLING)         */}
      {/* ------------------------------------------------------------- */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1 gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Players
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-400 font-medium tabular-nums">
              {selectedPlayers.length} selected{isAtMaxPlayers ? ' (Max 6)' : ''}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsQuickAddOpen(true)}
            className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:opacity-80 flex items-center gap-1 transition-[opacity,transform] cursor-pointer min-h-[44px] px-2 active:scale-[0.97] flex-shrink-0"
            title="Add a new player"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>New Player</span>
          </button>
        </div>

        {loading ? (
          <div className="py-8 text-center text-zinc-500 dark:text-zinc-400 text-sm font-medium animate-pulse">
            Loading roster…
          </div>
        ) : loadError ? (
          <div role="alert" className="text-center py-10 px-4 rounded-2xl border border-rose-500/25 bg-rose-500/[0.04] dark:bg-rose-500/[0.06] space-y-3">
            <AlertCircle className="w-7 h-7 text-rose-600 dark:text-rose-400 mx-auto" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-[#f5f5f7]">Could Not Load Players</h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-xs mx-auto">{loadError}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadPlayers()}
              className="min-h-[44px] px-5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold inline-flex items-center gap-2 transition-[transform,opacity] active:scale-[0.97] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : (
          <ul className="bg-white dark:bg-[#1c1c1e] rounded-2xl border border-black/[0.08] dark:border-white/[0.08] overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.06] shadow-xs">
            {allPlayers.map((player) => {
              const selectedIndex = selectedPlayers.findIndex(sp => sp.id === player.id);
              const isSelected = selectedIndex !== -1;
              const isBreaker = selectedIndex === 0;
              const isSelectionBlocked = !isSelected && isAtMaxPlayers;

              return (
                <li
                  key={player.id}
                  className={`flex items-center justify-between px-3 py-1 min-h-[48px] transition-colors ${
                    isSelectionBlocked
                      ? 'opacity-45'
                      : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
                  }`}
                >
                  {/* Leading: Native button toggle for player selection */}
                  <button
                    type="button"
                    disabled={isSelectionBlocked}
                    aria-pressed={isSelected}
                    onClick={() => handleTogglePlayer(player)}
                    className={`flex-1 flex items-center gap-3 min-w-0 min-h-[44px] py-1 text-left select-none ${
                      isSelectionBlocked ? 'cursor-not-allowed' : 'cursor-pointer active:opacity-80'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                        isSelected 
                          ? 'bg-emerald-600 text-white' 
                          : 'border-2 border-zinc-400 dark:border-zinc-500'
                      }`}
                      aria-hidden="true"
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                    </div>

                    <div
                      className="w-7 h-7 rounded-full bg-zinc-100 dark:bg-[#2c2c2e] text-zinc-700 dark:text-zinc-200 font-semibold text-xs flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      {player.name.charAt(0).toUpperCase()}
                    </div>

                    <span className="text-[15px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {player.name}
                    </span>
                  </button>

                  {/* Trailing: Order badge & sibling sequence shift controls */}
                  {isSelected && (
                    <div className="flex items-center gap-1 shrink-0 pl-1.5">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        isBreaker 
                          ? 'bg-emerald-600 text-white shadow-xs' 
                          : 'bg-zinc-100 dark:bg-[#2c2c2e] text-zinc-700 dark:text-zinc-200'
                      }`}>
                        {isBreaker ? (
                          <>
                            <span className="sm:hidden">#1</span>
                            <span className="hidden sm:inline">#1 BREAK</span>
                          </>
                        ) : (
                          `#${selectedIndex + 1}`
                        )}
                      </span>

                      {selectedPlayers.length > 2 && (
                        <div className="flex items-center">
                          <button
                            type="button"
                            disabled={selectedIndex === 0}
                            onClick={(e) => handleShiftPlayer(selectedIndex, 'left', e)}
                            className="w-11 h-11 flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 disabled:opacity-20 cursor-pointer rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
                            title="Shift earlier in sequence"
                            aria-label={`Shift ${player.name} earlier`}
                          >
                            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={selectedIndex === selectedPlayers.length - 1}
                            onClick={(e) => handleShiftPlayer(selectedIndex, 'right', e)}
                            className="w-11 h-11 -mr-1.5 flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 disabled:opacity-20 cursor-pointer rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
                            title="Shift later in sequence"
                            aria-label={`Shift ${player.name} later`}
                          >
                            <ChevronRight className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* PLAYING SEQUENCE REORDER CONTROLS (SHUFFLE & BREAKER SWAP)    */}
      {/* ------------------------------------------------------------- */}
      {selectedPlayers.length >= 2 && (
        <div className="bg-white dark:bg-[#1c1c1e] rounded-2xl p-3 border border-black/[0.08] dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs">
          <div className="flex items-start gap-1.5 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="text-xs text-zinc-600 dark:text-zinc-300 font-medium leading-snug break-words">
              Turn Order: {selectedPlayers.map(p => p.name).join(' → ')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {selectedPlayers.length === 2 && (
              <button
                type="button"
                onClick={handleSwapBreaker}
                className="flex-1 sm:flex-initial px-3.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.1] text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center justify-center gap-1.5 transition-[transform,background-color] active:scale-[0.97] min-h-[44px] cursor-pointer"
                title="Swap Breaker"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Swap</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRandomise}
              className="flex-1 sm:flex-initial px-3.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.1] text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center justify-center gap-1.5 transition-[transform,background-color] active:scale-[0.97] min-h-[44px] cursor-pointer"
              title="Shuffle Order"
            >
              <Shuffle className={`w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 ${isShuffling ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Shuffle</span>
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MATCH SETTINGS: FORMAT & REDS (APPLE SEGMENTED CONTROLS)     */}
      {/* ------------------------------------------------------------- */}
      <div className="space-y-3">
        {/* Match Format Segmented Control */}
        <fieldset className="space-y-1.5">
          <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 px-1 block">
            Match Format
          </legend>
          <div className="p-1 rounded-xl bg-black/[0.06] dark:bg-[#2c2c2e] border border-black/[0.04] dark:border-white/[0.06] grid grid-cols-4 gap-1">
            {formatOptions.map(opt => {
              const isActive = bestOf === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isActive}
                  aria-label={opt.label}
                  onClick={() => setBestOf(opt.value)}
                  className={`py-2 px-1 rounded-[9px] text-xs font-medium text-center transition-[transform,background-color,color,box-shadow] cursor-pointer min-h-[44px] flex items-center justify-center select-none active:scale-[0.97] ${
                    isActive
                      ? 'bg-white dark:bg-[#48484a] text-zinc-900 dark:text-white shadow-xs font-semibold'
                      : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white active:opacity-60'
                  }`}
                >
                  <span className="sm:hidden">{opt.shortLabel}</span>
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Red Balls Count Segmented Control */}
        <fieldset className="space-y-1.5">
          <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 px-1 block">
            Red Balls Count
          </legend>
          <div className="p-1 rounded-xl bg-black/[0.06] dark:bg-[#2c2c2e] border border-black/[0.04] dark:border-white/[0.06] grid grid-cols-3 gap-1">
            {redsOptions.map(opt => {
              const isActive = redsCount === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setRedsCount(opt.value)}
                  className={`py-2 px-1 rounded-[9px] text-xs font-medium text-center transition-[transform,background-color,color,box-shadow] cursor-pointer min-h-[44px] flex items-center justify-center select-none active:scale-[0.97] ${
                    isActive
                      ? 'bg-white dark:bg-[#48484a] text-zinc-900 dark:text-white shadow-xs font-semibold'
                      : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white active:opacity-60'
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* PROMINENT CTA: APPLE CAPSULE FILLED BUTTON (.btn-filled)      */}
      {/* ------------------------------------------------------------- */}
      <div className="pt-2 pb-4 space-y-2">
        {startError && (
          <div role="alert" className="px-3.5 py-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span>{startError}</span>
          </div>
        )}

        <button
          type="button"
          disabled={starting || !isValidMatch}
          onClick={() => void handleStartMatch()}
          className={`btn-filled w-full min-h-[50px] py-3.5 px-6 rounded-full flex items-center justify-center gap-2 text-[17px] font-semibold transition-[transform,opacity,background-color] duration-200 cursor-pointer select-none active:scale-[0.97] ${
            isValidMatch
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/25 active:opacity-90'
              : 'bg-zinc-200 dark:bg-[#2c2c2e] text-zinc-500 dark:text-zinc-400 cursor-not-allowed border border-black/5 dark:border-white/5 opacity-60'
          }`}
          title={isValidMatch ? 'Start Snooker Match' : 'Select at least 2 players'}
        >
          <Play className="w-5 h-5 fill-current" aria-hidden="true" />
          <span>{starting ? 'Starting Match…' : 'Start Match'}</span>
        </button>

        <div className="text-center">
          {isValidMatch ? (
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                {selectedPlayers.length === 2
                  ? `${selectedPlayers[0].name} vs ${selectedPlayers[1].name}`
                  : selectedPlayers.map(p => p.name).join(' → ')}
              </span>
              {' • '}
              <span>{bestOf === 1 ? 'Single Frame' : `Best of ${bestOf}`} ({redsCount} Reds)</span>
            </p>
          ) : (
            <p className="text-[13px] text-amber-600 dark:text-amber-400 font-medium">
              Select at least 2 players to start a match
            </p>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* QUICK ADD PLAYER MODAL (NATIVE <dialog>)                      */}
      {/* ------------------------------------------------------------- */}
      <ModalDialog
        isOpen={isQuickAddOpen}
        onClose={() => {
          setIsQuickAddOpen(false);
          setQuickNameError(null);
        }}
        ariaLabelledBy="quick-add-player-title"
        lightDismiss={!addingQuickPlayer}
        disableDismiss={addingQuickPlayer}
        placement="center"
        panelClassName="bg-white dark:bg-[#1c1c1e] rounded-3xl w-[min(24rem,calc(100vw-2rem))] p-5 shadow-2xl border border-black/[0.08] dark:border-white/[0.1] space-y-4 text-zinc-900 dark:text-white"
      >
        <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-3">
          <h1
            id="quick-add-player-title"
            className="text-[17px] font-semibold text-zinc-900 dark:text-white flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Add New Player</span>
          </h1>
          <button 
            type="button"
            onClick={() => {
              setIsQuickAddOpen(false);
              setQuickNameError(null);
            }}
            className="text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 p-1.5 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleQuickAdd} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="quick-player-name"
              className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 block"
            >
              Player Name <span aria-hidden="true">*</span>
            </label>
            <input
              ref={quickInputRef}
              id="quick-player-name"
              name="playerName"
              type="text"
              required
              enterKeyHint="done"
              placeholder="e.g. Stephen"
              value={quickName}
              aria-invalid={Boolean(quickNameError)}
              aria-describedby={quickNameError ? 'quick-player-error' : undefined}
              onChange={(e) => {
                setQuickName(e.target.value);
                if (quickNameError && e.target.value.trim()) {
                  setQuickNameError(null);
                }
              }}
              onBlur={() => {
                if (quickName.length > 0 && !quickName.trim()) {
                  setQuickNameError('Please enter a player name.');
                }
              }}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-[#2c2c2e] border border-transparent aria-[invalid=true]:border-rose-500 user-invalid:border-rose-500 text-zinc-900 dark:text-white text-[16px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition placeholder:text-zinc-500 dark:placeholder:text-zinc-400"
            />
            {quickNameError && (
              <p id="quick-player-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                {quickNameError}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={addingQuickPlayer}
              onClick={() => {
                setIsQuickAddOpen(false);
                setQuickNameError(null);
              }}
              className="flex-1 min-h-[44px] py-2.5 rounded-full border border-black/[0.1] dark:border-white/[0.1] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-[15px] font-medium transition cursor-pointer active:scale-[0.97]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addingQuickPlayer}
              className="flex-1 min-h-[44px] py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[15px] font-semibold disabled:opacity-40 transition cursor-pointer active:scale-[0.97] shadow-sm"
            >
              {addingQuickPlayer ? 'Adding…' : 'Add & Select'}
            </button>
          </div>
        </form>
      </ModalDialog>

    </div>
  );
};
