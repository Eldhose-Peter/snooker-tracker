'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { Match, Player } from '@/types/snooker';
import { fetchMatches } from '@/lib/storage';
import { getFrameTopBreak } from '@/lib/break-utils';
import { 
  History, 
  Trophy, 
  Calendar, 
  ChevronRight, 
  Flame, 
  Play,
  AlertCircle,
  RefreshCw,
  Search,
  X
} from 'lucide-react';

interface MatchHistoryProps {
  onNavigateTab?: (tab: 'live' | 'leaderboard' | 'history' | 'new-match') => void;
}

export const MatchHistory: React.FC<MatchHistoryProps> = ({ onNavigateTab }) => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const reloadMatches = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchMatches();
      const completed = data.filter((m) => m.status === 'completed');
      setMatches(completed);
    } catch (err) {
      console.error('Failed to load match history:', err);
      setLoadError(
        err instanceof Error ? err.message : 'Unable to reach the database right now.'
      );
      setMatches([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchMatches()
      .then((data) => {
        if (!active) return;
        setLoadError(null);
        setMatches(data.filter((m) => m.status === 'completed'));
      })
      .catch((err) => {
        if (!active) return;
        console.error('Failed to load match history:', err);
        setLoadError(
          err instanceof Error ? err.message : 'Unable to reach the database right now.'
        );
        setMatches([]);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'Recently';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return 'Recently';
    }
  };

  const getSectionHeader = (dateString?: string | null) => {
    if (!dateString) return 'RECENT MATCHES';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      }).toUpperCase();
    } catch {
      return 'RECENT MATCHES';
    }
  };

  // Filter matches by player name or format
  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matches;
    return matches.filter((m) => {
      const players = m.players && m.players.length > 0
        ? m.players
        : [m.player1, m.player2].filter((p): p is Player => Boolean(p));
      const namesMatch = players.some((p) => p.name.toLowerCase().includes(q));
      const formatLabel = m.best_of === 1 ? 'single frame' : `best of ${m.best_of}`;
      return namesMatch || formatLabel.includes(q);
    });
  }, [matches, searchQuery]);

  // Group matches by month/year section
  const groupedMatches = useMemo(() => {
    const groups: { title: string; items: Match[] }[] = [];
    filteredMatches.forEach((m) => {
      const title = getSectionHeader(m.completed_at || m.started_at);
      let group = groups.find((g) => g.title === title);
      if (!group) {
        group = { title, items: [] };
        groups.push(group);
      }
      group.items.push(m);
    });
    return groups;
  }, [filteredMatches]);

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-4 py-3 sm:py-6 space-y-5 flex-1 flex flex-col font-sans">
      
      {/* Apple Header + Player Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shadow-xs">
              <History className="w-5 h-5 text-emerald-600 dark:text-[#30d158]" aria-hidden="true" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-[#f5f5f7]">
              Match History
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Archive of completed series, frame breakdowns, and shot-by-shot telemetry
          </p>
        </div>

        {matches.length > 0 && (
          <search className="relative w-full sm:w-64">
            <label htmlFor="history-search" className="visually-hidden">
              Filter matches by player or format
            </label>
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400 pointer-events-none" aria-hidden="true" />
            <input
              id="history-search"
              name="q"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by player…"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="w-full min-h-[44px] pl-10 pr-12 py-2 rounded-full bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] text-zinc-900 dark:text-[#f5f5f7] text-base sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 placeholder:text-zinc-500 dark:placeholder:text-zinc-400"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear match filter"
                onClick={() => setSearchQuery('')}
                className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </search>
        )}
      </div>

      {loading ? (
        <div className="py-16 text-center text-emerald-600 dark:text-[#30d158] font-semibold text-sm animate-pulse">
          Loading match records…
        </div>
      ) : loadError ? (
        <div role="alert" className="text-center py-14 px-4 rounded-2xl border border-rose-500/25 bg-rose-500/[0.04] dark:bg-rose-500/[0.06] text-zinc-700 dark:text-zinc-300 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center mx-auto text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-zinc-900 dark:text-[#f5f5f7]">Could Not Load Match History</h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
              {loadError}
            </p>
          </div>
          <div className="flex items-center justify-center pt-1">
            <button
              type="button"
              onClick={() => void reloadMatches()}
              className="min-h-[44px] px-5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs sm:text-sm font-bold transition active:scale-[0.97] active:opacity-80 flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      ) : matches.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1c1c1e] text-zinc-600 dark:text-zinc-400 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center mx-auto text-emerald-600 dark:text-[#30d158]">
            <History className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-zinc-900 dark:text-[#f5f5f7]">No Completed Matches Yet</h3>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Start your first snooker series to log frames, breaks, and visual analytics.
            </p>
          </div>
          <div className="flex items-center justify-center pt-2">
            <button
              type="button"
              onClick={() => {
                if (onNavigateTab) {
                  onNavigateTab('new-match');
                } else if (typeof window !== 'undefined') {
                  window.location.reload();
                }
              }}
              className="min-h-[44px] px-5 rounded-full bg-[#30d158] hover:bg-[#28b84c] text-white text-xs sm:text-sm font-bold transition active:scale-[0.97] active:opacity-80 flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Start New Match</span>
            </button>
          </div>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="text-center py-12 px-4 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1c1c1e] text-zinc-600 dark:text-zinc-400 space-y-3">
          <p className="text-sm font-medium">No matches found matching “{searchQuery.trim()}”.</p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="min-h-[44px] px-5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-zinc-800 dark:text-white text-xs font-semibold cursor-pointer"
          >
            Clear Filter
          </button>
        </div>
      ) : (
        /* Grouped Card List */
        <div className="space-y-6">
          {groupedMatches.map((group) => (
            <div key={group.title} className="space-y-2.5">
              {/* Footnote Uppercase Section Header */}
              <div className="text-[11px] sm:text-xs uppercase font-semibold text-zinc-500 dark:text-zinc-400 tracking-wider px-1">
                {group.title}
              </div>

              {/* Match Cards */}
              <div className="space-y-2.5">
                {group.items.map((m) => {
                  const rawPlayers = m.players && m.players.length > 0
                    ? m.players
                    : [m.player1, m.player2].filter((p): p is Player => Boolean(p));

                  const matchPlayers: Player[] = rawPlayers.length > 0
                    ? rawPlayers
                    : [
                        { id: m.player1_id || 'p1', name: 'Player 1', created_at: '' },
                        { id: m.player2_id || 'p2', name: 'Player 2', created_at: '' },
                      ];

                  const winner = matchPlayers.find((p) => p.id === m.winner_id);
                  const frames = m.frames || [];

                  // High break & total shots calculation
                  let matchHighBreak = 0;
                  let totalShots = 0;
                  for (const f of frames) {
                    const frameTop = getFrameTopBreak(f, matchPlayers).points;
                    if (frameTop > matchHighBreak) {
                      matchHighBreak = frameTop;
                    }
                    if (f.events) {
                      totalShots += f.events.length;
                    }
                  }

                  return (
                    <Link
                      key={m.id}
                      href={`/matches/${m.id}`}
                      className="deferred-list-item group block rounded-2xl bg-white dark:bg-[#1c1c1e] border border-black/[0.06] dark:border-white/[0.08] shadow-sm overflow-hidden transition-[transform,background-color,border-color] hover:border-emerald-500/30 dark:hover:border-emerald-400/30 hover:bg-black/[0.015] dark:hover:bg-white/[0.025] active:scale-[0.99]"
                    >
                      {/* Main Match Summary Row */}
                      <div className="min-h-[56px] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Left: Players & Match Meta */}
                        <div className="flex items-center space-x-3 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center flex-shrink-0 shadow-xs">
                            <Trophy className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {matchPlayers.map((p, idx) => {
                                const isWinner = p.id === m.winner_id;
                                return (
                                  <React.Fragment key={p.id}>
                                    <span
                                      className={`text-sm sm:text-base font-bold ${
                                        isWinner
                                          ? 'text-emerald-700 dark:text-[#30d158]'
                                          : 'text-zinc-800 dark:text-[#f5f5f7]'
                                      }`}
                                    >
                                      {p.name}
                                    </span>
                                    {idx < matchPlayers.length - 1 && (
                                      <span className="text-xs text-zinc-400 font-semibold">vs</span>
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-zinc-400" />
                                {formatDate(m.completed_at || m.started_at)}
                              </span>
                              <span>•</span>
                              <span>{m.best_of === 1 ? 'Single Frame' : `Best of ${m.best_of}`}</span>
                              {frames.length > 0 && (
                                <>
                                  <span>•</span>
                                  <span>{frames.length} {frames.length === 1 ? 'frame' : 'frames'}</span>
                                </>
                              )}
                              {totalShots > 0 && (
                                <>
                                  <span>•</span>
                                  <span className="font-mono">{totalShots} shots</span>
                                </>
                              )}
                              {winner && (
                                <>
                                  <span>•</span>
                                  <span className="text-emerald-700 dark:text-[#30d158] font-semibold">
                                    Winner: {winner.name}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Score Pills & Navigation Chevron */}
                        <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-black/[0.04] dark:border-white/[0.04] pt-2 sm:pt-0">
                          {/* Score Pills */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {m.player_frames && m.player_frames.length === matchPlayers.length ? (
                              matchPlayers.map((p, idx) => {
                                const isWinner = p.id === m.winner_id;
                                return (
                                  <span
                                    key={p.id}
                                    className={`px-2.5 py-1 rounded-full text-xs font-mono tabular-nums font-bold border ${
                                      isWinner
                                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-800 dark:text-[#30d158]'
                                        : 'bg-black/[0.04] dark:bg-white/[0.06] border-black/[0.06] dark:border-white/[0.08] text-zinc-700 dark:text-zinc-300'
                                    }`}
                                  >
                                    {p.name}: {m.player_frames?.[idx] ?? 0}
                                  </span>
                                );
                              })
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-xs font-mono tabular-nums font-bold bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] text-zinc-800 dark:text-zinc-200">
                                {m.player1_frames} - {m.player2_frames}
                              </span>
                            )}
                          </div>

                          {matchHighBreak > 0 && (
                            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-xs text-amber-600 dark:text-amber-400 font-mono font-semibold flex-shrink-0">
                              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                              <span>{matchHighBreak}</span>
                            </div>
                          )}

                          <div className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-400 group-hover:text-emerald-600 dark:group-hover:text-[#30d158] group-hover:translate-x-0.5 transition-[color,transform]">
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
