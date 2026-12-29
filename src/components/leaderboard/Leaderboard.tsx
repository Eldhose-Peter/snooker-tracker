'use client';

import React, { useState, useEffect, useRef } from 'react';
import { LeaderboardEntry, Player, HeadToHeadStats } from '@/types/snooker';
import { fetchLeaderboard, fetchPlayers, createPlayer, fetchHeadToHead } from '@/lib/storage';
import { 
  Trophy, 
  Flame, 
  UserPlus, 
  Search, 
  Swords, 
  X,
  Medal,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { ModalDialog } from '@/components/modals/ModalDialog';

export const Leaderboard: React.FC = () => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'matches_won' | 'win_rate' | 'highest_break'>('matches_won');

  // Add Player Modal State
  const [isAddPlayerOpen, setIsAddPlayerOpen] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerError, setNewPlayerError] = useState<string | null>(null);
  const [savingPlayer, setSavingPlayer] = useState(false);
  const newPlayerInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isAddPlayerOpen && typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches) {
      const timer = setTimeout(() => newPlayerInputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [isAddPlayerOpen]);

  // Head-to-Head Modal State
  const [isH2HOpen, setIsH2HOpen] = useState(false);
  const [h2hPlayer1Id, setH2HPlayer1Id] = useState('');
  const [h2hPlayer2Id, setH2HPlayer2Id] = useState('');
  const [h2hResult, setH2HResult] = useState<{ key: string; stats: HeadToHeadStats | null } | null>(null);
  const h2hPairKey = isH2HOpen && h2hPlayer1Id && h2hPlayer2Id && h2hPlayer1Id !== h2hPlayer2Id
    ? `${h2hPlayer1Id}:${h2hPlayer2Id}`
    : null;
  const h2hStats = h2hPairKey && h2hResult?.key === h2hPairKey ? h2hResult.stats : null;
  const loadingH2H = Boolean(h2hPairKey && h2hResult?.key !== h2hPairKey);

  // Load data
  const loadData = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [lb, pl] = await Promise.all([fetchLeaderboard(), fetchPlayers()]);
      setEntries(lb);
      setPlayers(pl);
      if (pl.length >= 2) {
        setH2HPlayer1Id(pl[0].id);
        setH2HPlayer2Id(pl[1].id);
      }
    } catch (err) {
      console.error('Failed to load leaderboard:', err);
      setLoadError(
        err instanceof Error ? err.message : 'Unable to reach the database right now.'
      );
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    Promise.all([fetchLeaderboard(), fetchPlayers()])
      .then(([lb, pl]) => {
        if (!isMounted) return;
        setLoadError(null);
        setEntries(lb);
        setPlayers(pl);
        if (pl.length >= 2) {
          setH2HPlayer1Id(pl[0].id);
          setH2HPlayer2Id(pl[1].id);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('Failed to load leaderboard:', err);
        setLoadError(
          err instanceof Error ? err.message : 'Unable to reach the database right now.'
        );
        setEntries([]);
      })
      .finally(() => {
        if (!isMounted) return;
        setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Handle H2H query
  useEffect(() => {
    if (!h2hPairKey) return;
    let isMounted = true;
    fetchHeadToHead(h2hPlayer1Id, h2hPlayer2Id)
      .then((res) => {
        if (!isMounted) return;
        setH2HResult({ key: h2hPairKey, stats: res });
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('Failed to load head-to-head stats:', err);
        setH2HResult({ key: h2hPairKey, stats: null });
      });
    return () => {
      isMounted = false;
    };
  }, [h2hPairKey, h2hPlayer1Id, h2hPlayer2Id]);

  // Handle Add Player
  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!trimmed) {
      setNewPlayerError('Please enter a player name.');
      return;
    }

    setSavingPlayer(true);
    try {
      await createPlayer(trimmed);
      setNewPlayerName('');
      setNewPlayerError(null);
      setIsAddPlayerOpen(false);
      await loadData();
    } finally {
      setSavingPlayer(false);
    }
  };

  // Filter and sort entries
  const filteredEntries = entries
    .filter((e) => {
      const q = searchQuery.toLowerCase();
      return e.name.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'win_rate') return b.win_rate - a.win_rate || b.matches_won - a.matches_won;
      if (sortBy === 'highest_break') return b.highest_break - a.highest_break || b.matches_won - a.matches_won;
      return b.matches_won - a.matches_won || b.win_rate - a.win_rate;
    });

  // Top 3 for Podium
  const top1 = filteredEntries[0];
  const top2 = filteredEntries[1];
  const top3 = filteredEntries[2];

  const getMetricDisplay = (player: LeaderboardEntry) => {
    if (sortBy === 'win_rate') {
      return { value: `${player.win_rate}%`, label: 'Win Rate' };
    }
    if (sortBy === 'highest_break') {
      return { value: `${player.highest_break}`, label: 'High Break' };
    }
    return { value: `${player.matches_won}W`, label: `${player.matches_won}/${player.matches_played} Won` };
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-4 sm:py-6 space-y-6 flex-1 flex flex-col font-sans">
      
      {/* Apple Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/25 flex items-center justify-center shadow-xs">
              <Trophy className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-[#f5f5f7]">
              Leaderboard
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Official group rankings, win percentages, and high break telemetry
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          {/* Head to Head Button */}
          <button
            type="button"
            onClick={() => setIsH2HOpen(true)}
            className="min-h-[44px] px-4 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-zinc-900 dark:text-[#f5f5f7] text-xs sm:text-sm font-semibold flex items-center space-x-2 transition active:scale-[0.97] active:opacity-80 border border-black/[0.06] dark:border-white/[0.08] cursor-pointer"
          >
            <Swords className="w-4 h-4 text-emerald-600 dark:text-[#30d158]" aria-hidden="true" />
            <span>Head-to-Head</span>
          </button>

          {/* Add Friend Button */}
          <button
            type="button"
            onClick={() => setIsAddPlayerOpen(true)}
            className="min-h-[44px] px-4 rounded-full bg-[#248a3d] hover:bg-[#1e7433] dark:bg-[#30d158] dark:hover:bg-[#28b84c] text-white text-xs sm:text-sm font-semibold flex items-center space-x-2 shadow-xs transition active:scale-[0.97] active:opacity-80 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>Add Player</span>
          </button>
        </div>
      </div>

      {/* Filter / Sort Segmented Slider & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Segmented Control for Sorting */}
        <fieldset className="inline-flex p-1 bg-black/[0.06] dark:bg-white/[0.08] rounded-full self-start sm:self-auto border border-black/[0.04] dark:border-white/[0.04]">
          <legend className="visually-hidden">Sort leaderboard by</legend>
          <button
            type="button"
            aria-pressed={sortBy === 'matches_won'}
            onClick={() => setSortBy('matches_won')}
            className={`min-h-[44px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-[transform,background-color,color,box-shadow] active:scale-[0.97] cursor-pointer ${
              sortBy === 'matches_won'
                ? 'bg-white dark:bg-[#2c2c2e] text-zinc-900 dark:text-[#f5f5f7] shadow-sm'
                : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            Total Wins
          </button>
          <button
            type="button"
            aria-pressed={sortBy === 'win_rate'}
            onClick={() => setSortBy('win_rate')}
            className={`min-h-[44px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-[transform,background-color,color,box-shadow] active:scale-[0.97] cursor-pointer ${
              sortBy === 'win_rate'
                ? 'bg-white dark:bg-[#2c2c2e] text-zinc-900 dark:text-[#f5f5f7] shadow-sm'
                : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            Win Rate
          </button>
          <button
            type="button"
            aria-pressed={sortBy === 'highest_break'}
            onClick={() => setSortBy('highest_break')}
            className={`min-h-[44px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-[transform,background-color,color,box-shadow] active:scale-[0.97] cursor-pointer ${
              sortBy === 'highest_break'
                ? 'bg-white dark:bg-[#2c2c2e] text-zinc-900 dark:text-[#f5f5f7] shadow-sm'
                : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            High Break
          </button>
        </fieldset>

        {/* Search Field */}
        <search className="relative flex-1 sm:max-w-xs">
          <label htmlFor="leaderboard-player-search" className="visually-hidden">
            Search players
          </label>
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400 pointer-events-none" aria-hidden="true" />
          <input
            id="leaderboard-player-search"
            name="q"
            type="search"
            placeholder="Search players…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="w-full min-h-[44px] pl-10 pr-12 py-2 rounded-full bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] text-zinc-900 dark:text-[#f5f5f7] text-base sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0091ff]/60 transition placeholder:text-zinc-500 dark:placeholder:text-zinc-400"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear player search"
              onClick={() => setSearchQuery('')}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </search>
      </div>

      {loading ? (
        <div className="text-center py-16 text-emerald-600 dark:text-[#30d158] font-semibold text-sm animate-pulse">
          Loading rankings…
        </div>
      ) : loadError ? (
        <div role="alert" className="text-center py-14 px-4 rounded-2xl border border-rose-500/25 bg-rose-500/[0.04] dark:bg-rose-500/[0.06] text-zinc-700 dark:text-zinc-300 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center mx-auto text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-zinc-900 dark:text-[#f5f5f7]">Could Not Load Leaderboard</h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
              {loadError}
            </p>
          </div>
          <div className="flex items-center justify-center pt-1">
            <button
              type="button"
              onClick={() => void loadData()}
              className="min-h-[44px] px-5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs sm:text-sm font-bold transition active:scale-[0.97] active:opacity-80 flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1c1c1e] text-zinc-500 dark:text-zinc-400">
          <p className="text-sm font-medium">No players found matching your criteria.</p>
        </div>
      ) : (
        <>
          {/* Apple Fitness / Health Style Podium for Top 3 */}
          {top1 && !searchQuery && (
            <div className="space-y-2">
              <div className="text-[11px] sm:text-xs uppercase font-semibold text-zinc-500 dark:text-zinc-400 tracking-wider px-1">
                Top Performers
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end pt-2 pb-1">
                
                {/* 2nd Place Podium Card */}
                {top2 ? (
                  <div className="rounded-2xl p-2.5 sm:p-4 bg-white dark:bg-[#1c1c1e] border border-black/[0.06] dark:border-white/[0.08] shadow-sm flex flex-col items-center text-center transition-colors hover:border-black/20 dark:hover:border-white/20 min-w-0">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-slate-400/15 border border-slate-400/30 flex items-center justify-center text-slate-500 dark:text-slate-300 shadow-xs mb-1.5 sm:mb-2">
                      <Medal className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={top2.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${top2.name}`}
                      alt={top2.name}
                      width={56}
                      height={56}
                      className="w-11 h-11 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-slate-300 dark:border-slate-600 shadow-xs mb-1.5 sm:mb-2"
                    />
                    <h3 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-[#f5f5f7] truncate max-w-full">
                      {top2.name}
                    </h3>
                    <div className="text-base sm:text-xl font-bold font-mono tabular-nums text-zinc-900 dark:text-white mt-0.5 sm:mt-1">
                      {getMetricDisplay(top2).value}
                    </div>
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400 uppercase tracking-tight">
                      {getMetricDisplay(top2).label}
                    </span>
                    <div className="mt-1.5 sm:mt-2 text-[10px] sm:text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                      <span>Hi: {top2.highest_break}</span>
                      <span className="hidden sm:inline"> • {top2.matches_won}W</span>
                    </div>
                  </div>
                ) : <div />}

                {/* 1st Place Podium Hero Card (Taller, Prominent) */}
                <div className="rounded-2xl p-3 sm:p-5 bg-gradient-to-b from-amber-400/10 via-white to-white dark:from-amber-400/10 dark:via-[#1c1c1e] dark:to-[#1c1c1e] border-2 border-amber-400/40 dark:border-amber-400/30 shadow-md flex flex-col items-center text-center relative -translate-y-1 sm:-translate-y-2 min-w-0">
                  <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-500 dark:text-amber-400 shadow-xs mb-1.5 sm:mb-2">
                    <Trophy className="w-4 h-4 sm:w-5 sm:h-5 fill-amber-400" aria-hidden="true" />
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={top1.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${top1.name}`}
                    alt={top1.name}
                    width={64}
                    height={64}
                    fetchPriority="high"
                    className="w-12 h-12 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-amber-400 shadow-sm ring-4 ring-amber-400/20 mb-1.5 sm:mb-2"
                  />
                  <span className="inline-block px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-700 dark:text-amber-300 font-bold text-[10px] uppercase tracking-wider mb-1">
                    #1
                  </span>
                  <h3 className="text-xs sm:text-base font-bold text-zinc-900 dark:text-[#f5f5f7] truncate max-w-full">
                    {top1.name}
                  </h3>
                  <div className="text-lg sm:text-2xl font-black font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-1">
                    {getMetricDisplay(top1).value}
                  </div>
                  <span className="text-[10px] sm:text-xs text-zinc-500 dark:text-zinc-400 uppercase tracking-tight font-medium">
                    {getMetricDisplay(top1).label}
                  </span>
                  <div className="mt-1.5 sm:mt-2 text-[10px] sm:text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                    <span>Hi: {top1.highest_break}</span>
                    <span className="hidden sm:inline"> • {top1.matches_won}W - {top1.matches_lost}L</span>
                  </div>
                </div>

                {/* 3rd Place Podium Card */}
                {top3 ? (
                  <div className="rounded-2xl p-2.5 sm:p-4 bg-white dark:bg-[#1c1c1e] border border-black/[0.06] dark:border-white/[0.08] shadow-sm flex flex-col items-center text-center transition-colors hover:border-black/20 dark:hover:border-white/20 min-w-0">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-amber-700/15 border border-amber-700/30 flex items-center justify-center text-amber-700 dark:text-amber-500 shadow-xs mb-1.5 sm:mb-2">
                      <Medal className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={top3.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${top3.name}`}
                      alt={top3.name}
                      width={56}
                      height={56}
                      className="w-11 h-11 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-amber-700/40 dark:border-amber-700/60 shadow-xs mb-1.5 sm:mb-2"
                    />
                    <h3 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-[#f5f5f7] truncate max-w-full">
                      {top3.name}
                    </h3>
                    <div className="text-base sm:text-xl font-bold font-mono tabular-nums text-zinc-900 dark:text-white mt-0.5 sm:mt-1">
                      {getMetricDisplay(top3).value}
                    </div>
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400 uppercase tracking-tight">
                      {getMetricDisplay(top3).label}
                    </span>
                    <div className="mt-1.5 sm:mt-2 text-[10px] sm:text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                      <span>Hi: {top3.highest_break}</span>
                      <span className="hidden sm:inline"> • {top3.matches_won}W</span>
                    </div>
                  </div>
                ) : <div />}

              </div>
            </div>
          )}

          {/* Semantic Responsive Table (Settings-Style) for all members */}
          <div className="space-y-2">
            <h2
              id="leaderboard-members-heading"
              className="text-[11px] sm:text-xs uppercase font-semibold text-zinc-600 dark:text-zinc-400 tracking-wider px-1"
            >
              All Members ({filteredEntries.length})
            </h2>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="leaderboard-members-heading"
              className="responsive-table-wrapper bg-white dark:bg-[#1c1c1e] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] shadow-sm"
            >
              <table className="responsive-leaderboard-table w-full border-collapse text-left">
                <caption className="visually-hidden">
                  Club leaderboard standings for {filteredEntries.length} members
                </caption>
                <thead>
                  <tr className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 border-b border-black/[0.06] dark:border-white/[0.06] bg-black/[0.02] dark:bg-white/[0.02]">
                    <th scope="col" className="py-2.5 px-4 text-center w-16">Rank</th>
                    <th scope="col" className="py-2.5 px-3">Player</th>
                    <th scope="col" className="py-2.5 px-4 text-right">Matches</th>
                    <th scope="col" className="py-2.5 px-4 text-right">Win Rate</th>
                    <th scope="col" className="py-2.5 px-4 text-right">Frames</th>
                    <th scope="col" className="py-2.5 px-4 text-right">High Break</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                  {filteredEntries.map((player, index) => {
                    const rank = index + 1;
                    const isGold = rank === 1;
                    const isSilver = rank === 2;
                    const isBronze = rank === 3;

                    return (
                      <tr
                        key={player.id}
                        className="deferred-list-item hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition"
                      >
                        <td data-label="Rank" className="py-3 sm:px-4 sm:text-center align-middle">
                          {isGold ? (
                            <span className="w-6 h-6 rounded-full bg-amber-400/20 text-amber-700 dark:text-amber-300 font-bold text-xs inline-flex items-center justify-center border border-amber-400/30">
                              1
                            </span>
                          ) : isSilver ? (
                            <span className="w-6 h-6 rounded-full bg-slate-400/20 text-slate-700 dark:text-slate-200 font-bold text-xs inline-flex items-center justify-center border border-slate-400/30">
                              2
                            </span>
                          ) : isBronze ? (
                            <span className="w-6 h-6 rounded-full bg-amber-700/20 text-amber-800 dark:text-amber-400 font-bold text-xs inline-flex items-center justify-center border border-amber-700/30">
                              3
                            </span>
                          ) : (
                            <span className="text-zinc-600 dark:text-zinc-400 font-mono font-semibold text-xs sm:text-sm">
                              #{rank}
                            </span>
                          )}
                        </td>

                        <th scope="row" className="py-2 sm:py-3 sm:px-3 font-normal align-middle">
                          <div className="flex items-center space-x-3 min-w-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={player.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${player.name}`}
                              alt={player.name}
                              width={36}
                              height={36}
                              loading="lazy"
                              className="w-9 h-9 rounded-full object-cover flex-shrink-0 border border-black/10 dark:border-white/10"
                            />
                            <span className="text-sm font-semibold text-zinc-900 dark:text-[#f5f5f7] truncate">
                              {player.name}
                            </span>
                          </div>
                        </th>

                        <td data-label="Matches" className="py-3 sm:px-4 sm:text-right font-mono tabular-nums text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 align-middle">
                          {player.matches_won}W - {player.matches_lost}L
                        </td>

                        <td data-label="Win Rate" className="py-3 sm:px-4 sm:text-right font-mono tabular-nums text-xs sm:text-sm font-bold text-emerald-700 dark:text-[#30d158] align-middle">
                          {player.win_rate}%
                        </td>

                        <td data-label="Frames" className="py-3 sm:px-4 sm:text-right font-mono tabular-nums text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 align-middle">
                          {player.frames_won}-{player.frames_lost}
                        </td>

                        <td data-label="High Break" className="py-3 sm:px-4 sm:text-right align-middle">
                          <div className="inline-flex items-center space-x-1 font-mono tabular-nums text-xs sm:text-sm font-bold text-amber-700 dark:text-amber-400">
                            <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500 dark:fill-amber-400" aria-hidden="true" />
                            <span>{player.highest_break}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ------------------------------------------------------------- */}
      {/* APPLE BOTTOM SHEET: ADD PLAYER MODAL (NATIVE <dialog>)        */}
      {/* ------------------------------------------------------------- */}
      <ModalDialog
        isOpen={isAddPlayerOpen}
        onClose={() => {
          setIsAddPlayerOpen(false);
          setNewPlayerError(null);
        }}
        ariaLabelledBy="add-player-modal-title"
        lightDismiss={!savingPlayer}
        disableDismiss={savingPlayer}
        placement="bottom-sheet"
        panelClassName="w-full sm:w-[28rem] max-w-md bg-white dark:bg-[#1c1c1e] rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl border border-black/[0.08] dark:border-white/[0.08] text-zinc-900 dark:text-white space-y-4 pb-safe"
      >
        {/* Grabber Pill */}
        <div className="w-9 h-1 rounded-full bg-zinc-300 dark:bg-zinc-600 mx-auto" />

        {/* Navigation Bar */}
        <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.06] pb-3">
          <button
            type="button"
            disabled={savingPlayer}
            onClick={() => {
              setIsAddPlayerOpen(false);
              setNewPlayerError(null);
            }}
            className="min-h-[44px] px-1 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white text-sm font-medium transition cursor-pointer"
          >
            Cancel
          </button>
          <h1 id="add-player-modal-title" className="text-base font-bold text-zinc-900 dark:text-[#f5f5f7]">
            New Player
          </h1>
          <button
            type="submit"
            form="add-player-form"
            disabled={savingPlayer}
            className="min-h-[44px] px-1 text-emerald-700 dark:text-[#30d158] font-bold text-sm hover:opacity-80 disabled:opacity-40 transition cursor-pointer"
          >
            {savingPlayer ? 'Saving…' : 'Done'}
          </button>
        </div>

        <form id="add-player-form" onSubmit={handleAddPlayer} noValidate className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label
              htmlFor="leaderboard-new-player-name"
              className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider block"
            >
              Player Name <span aria-hidden="true">*</span>
            </label>
            <input
              ref={newPlayerInputRef}
              id="leaderboard-new-player-name"
              name="playerName"
              type="text"
              required
              enterKeyHint="done"
              placeholder="e.g. John Doe"
              value={newPlayerName}
              aria-invalid={Boolean(newPlayerError)}
              aria-describedby={newPlayerError ? 'leaderboard-new-player-error' : 'leaderboard-new-player-hint'}
              onChange={(e) => {
                setNewPlayerName(e.target.value);
                if (newPlayerError && e.target.value.trim()) {
                  setNewPlayerError(null);
                }
              }}
              onBlur={() => {
                if (newPlayerName.length > 0 && !newPlayerName.trim()) {
                  setNewPlayerError('Please enter a player name.');
                }
              }}
              className="w-full min-h-[44px] px-4 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.08] aria-[invalid=true]:border-rose-500 user-invalid:border-rose-500 text-zinc-900 dark:text-white text-[16px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0091ff]/60 transition placeholder:text-zinc-500 dark:placeholder:text-zinc-400"
            />
            {newPlayerError && (
              <p id="leaderboard-new-player-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                {newPlayerError}
              </p>
            )}
          </div>

          <p id="leaderboard-new-player-hint" className="text-xs text-zinc-600 dark:text-zinc-400">
            The new player will be immediately added to the roster and ranked on the chart board.
          </p>
        </form>
      </ModalDialog>

      {/* ------------------------------------------------------------- */}
      {/* APPLE BOTTOM SHEET: HEAD TO HEAD MODAL (NATIVE <dialog>)      */}
      {/* ------------------------------------------------------------- */}
      <ModalDialog
        isOpen={isH2HOpen}
        onClose={() => setIsH2HOpen(false)}
        ariaLabelledBy="h2h-modal-title"
        lightDismiss
        placement="bottom-sheet"
        panelClassName="w-full sm:w-[32rem] max-w-lg bg-white dark:bg-[#1c1c1e] rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl border border-black/[0.08] dark:border-white/[0.08] text-zinc-900 dark:text-white space-y-4 max-h-[90dvh] overflow-y-auto pb-safe"
      >
        {/* Grabber Pill */}
        <div className="w-9 h-1 rounded-full bg-zinc-300 dark:bg-zinc-600 mx-auto" />

        {/* Navigation Header */}
        <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.06] pb-3">
          <span className="w-12" />
          <h1 id="h2h-modal-title" className="text-base font-bold text-zinc-900 dark:text-[#f5f5f7] flex items-center gap-1.5">
            <Swords className="w-4 h-4 text-emerald-600 dark:text-[#30d158]" aria-hidden="true" />
            <span>Head-to-Head</span>
          </h1>
          <button
            type="button"
            onClick={() => setIsH2HOpen(false)}
            className="min-h-[44px] px-1 text-[#007aff] dark:text-[#0a84ff] font-bold text-sm hover:opacity-80 transition cursor-pointer"
          >
            Done
          </button>
        </div>

        {/* Player Selection Dropdowns */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <label
              htmlFor="h2h-player-1"
              className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider block mb-1"
            >
              Player 1
            </label>
            <select
              id="h2h-player-1"
              name="h2hPlayer1"
              value={h2hPlayer1Id}
              onChange={(e) => setH2HPlayer1Id(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.08] text-zinc-900 dark:text-white text-base sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0091ff]/60"
            >
              {players.map((p) => (
                <option key={p.id} value={p.id} disabled={p.id === h2hPlayer2Id} className="bg-white dark:bg-[#1c1c1e] text-zinc-900 dark:text-white">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="h2h-player-2"
              className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider block mb-1"
            >
              Player 2
            </label>
            <select
              id="h2h-player-2"
              name="h2hPlayer2"
              value={h2hPlayer2Id}
              onChange={(e) => setH2HPlayer2Id(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.08] text-zinc-900 dark:text-white text-base sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0091ff]/60"
            >
              {players.map((p) => (
                <option key={p.id} value={p.id} disabled={p.id === h2hPlayer1Id} className="bg-white dark:bg-[#1c1c1e] text-zinc-900 dark:text-white">
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Comparison Stats */}
        {!h2hPairKey ? (
          <div className="py-6 text-center text-zinc-600 dark:text-zinc-400 text-xs">
            Select two different players to compare their head-to-head record.
          </div>
        ) : loadingH2H ? (
          <div className="py-8 text-center text-emerald-700 dark:text-[#30d158] text-xs font-semibold animate-pulse">
            Crunching head-to-head statistics…
          </div>
        ) : h2hStats ? (
          <div className="space-y-3 pt-1">
            {/* Visual Wins Comparison Card */}
            <div className="p-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.06] text-center space-y-2">
              <div className="text-[10px] uppercase text-zinc-600 dark:text-zinc-400 font-semibold tracking-wider">
                Total Matches Played: {h2hStats.matchesPlayed}
              </div>
              <div className="flex items-center justify-around py-1">
                <div>
                  <div className="text-sm font-bold text-zinc-900 dark:text-white truncate max-w-[120px]">
                    {h2hStats.player1.name}
                  </div>
                  <div className="text-3xl font-black text-emerald-600 dark:text-[#30d158] font-mono tabular-nums mt-0.5">
                    {h2hStats.p1MatchWins}
                  </div>
                  <div className="text-[11px] text-zinc-600 dark:text-zinc-400">Wins</div>
                </div>

                <div className="text-lg font-bold text-zinc-500 dark:text-zinc-400">vs</div>

                <div>
                  <div className="text-sm font-bold text-zinc-900 dark:text-white truncate max-w-[120px]">
                    {h2hStats.player2.name}
                  </div>
                  <div className="text-3xl font-black text-emerald-600 dark:text-[#30d158] font-mono tabular-nums mt-0.5">
                    {h2hStats.p2MatchWins}
                  </div>
                  <div className="text-[11px] text-zinc-600 dark:text-zinc-400">Wins</div>
                </div>
              </div>
            </div>

            {/* Granular Stats breakdown */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.06] text-center">
                <span className="text-zinc-600 dark:text-zinc-400 block mb-0.5 text-[11px]">Total Frames Won</span>
                <span className="font-bold text-zinc-900 dark:text-white font-mono tabular-nums text-sm">
                  {h2hStats.p1FrameWins} - {h2hStats.p2FrameWins}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.06] text-center">
                <span className="text-zinc-600 dark:text-zinc-400 block mb-0.5 text-[11px]">High Break in H2H</span>
                <span className="font-bold text-amber-700 dark:text-amber-400 font-mono tabular-nums text-sm">
                  {h2hStats.p1HighestBreak} vs {h2hStats.p2HighestBreak}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-6 text-center text-zinc-600 dark:text-zinc-400 text-xs">
            No head-to-head matches recorded between these two players yet.
          </div>
        )}
      </ModalDialog>

    </div>
  );
};
