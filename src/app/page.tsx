'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';
import { Match, Player } from '@/types/snooker';
import { Navbar } from '@/components/navigation/Navbar';
import { LiveScoreboard } from '@/components/scoreboard/LiveScoreboard';
import { Leaderboard } from '@/components/leaderboard/Leaderboard';
import { MatchSetup } from '@/components/match/MatchSetup';
import { MatchHistory } from '@/components/history/MatchHistory';
import { AIAssistantModal } from '@/components/modals/AIAssistantModal';
import { ModalDialog } from '@/components/modals/ModalDialog';
import { getLiveSession, clearLiveSession, abandonMatch } from '@/lib/storage';
import { Play, Trash2 } from 'lucide-react';

export default function Home() {
  const [currentMatch, setCurrentMatch] = useState<Match | null>(null);
  const [matchPlayers, setMatchPlayers] = useState<Player[]>([]);
  const [activeTab, setActiveTab] = useState<'live' | 'leaderboard' | 'history' | 'new-match'>('new-match');
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  const mainRef = useRef<HTMLElement | null>(null);

  const runViewTransition = useCallback((update: () => void) => {
    if (
      typeof document !== 'undefined' &&
      'startViewTransition' in document &&
      typeof document.startViewTransition === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const transition = document.startViewTransition(() => {
        flushSync(update);
      });
      void transition.finished.finally(() => {
        mainRef.current?.focus({ preventScroll: true });
      });
    } else {
      update();
      mainRef.current?.focus({ preventScroll: true });
    }
  }, []);

  // Update document title dynamically per SPA view
  useEffect(() => {
    const titleMap: Record<typeof activeTab, string> = {
      live: 'Live Frame • SnookerTrack',
      'new-match': 'Start Match • SnookerTrack',
      leaderboard: 'Leaderboard • SnookerTrack',
      history: 'Match History • SnookerTrack',
    };
    document.title = titleMap[activeTab];
  }, [activeTab]);

  // Restore active tab from URL/history or active live session on client mount (safe from SSR hydration mismatches)
  useEffect(() => {
    const timer = setTimeout(() => {
      const session = getLiveSession();
      const hasSession = Boolean(session && session.match && session.players && session.players.length >= 2);
      if (hasSession && session) {
        setCurrentMatch(session.match);
        setMatchPlayers(session.players);
      }

      const urlTab = typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('tab')
        : null;
      const validTabs = ['live', 'leaderboard', 'history', 'new-match'] as const;
      const requestedTab = validTabs.includes(urlTab as (typeof validTabs)[number])
        ? (urlTab as (typeof validTabs)[number])
        : null;

      if (requestedTab === 'history' || requestedTab === 'leaderboard' || requestedTab === 'new-match') {
        setActiveTab(requestedTab);
        if (typeof window !== 'undefined') {
          window.history.replaceState({ tab: requestedTab }, '', `/?tab=${requestedTab}`);
        }
      } else if (hasSession) {
        setActiveTab('live');
        if (typeof window !== 'undefined') {
          window.history.replaceState({ tab: 'live' }, '', '/?tab=live');
        }
      } else {
        setActiveTab('new-match');
        if (typeof window !== 'undefined' && window.history.state?.tab === undefined) {
          window.history.replaceState({ tab: 'new-match' }, '', window.location.pathname);
        }
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const handleTabChange = useCallback((tab: 'live' | 'leaderboard' | 'history' | 'new-match') => {
    // If user clicks live but there is no match in state, check localStorage first
    let nextTab = tab;
    if (tab === 'live') {
      const session = getLiveSession();
      if (session && session.match && session.players && session.players.length >= 2) {
        runViewTransition(() => {
          setCurrentMatch(session.match);
          setMatchPlayers(session.players);
          setActiveTab('live');
        });
      } else {
        // No match in progress -> route to new match
        nextTab = 'new-match';
        runViewTransition(() => setActiveTab('new-match'));
      }
    } else {
      runViewTransition(() => setActiveTab(tab));
    }

    if (typeof window !== 'undefined') {
      const nextUrl = nextTab === 'new-match' ? '/' : `/?tab=${nextTab}`;
      window.history.pushState({ tab: nextTab }, '', nextUrl);
    }
  }, [runViewTransition]);

  // Handle browser back / forward navigation smoothly without losing match tracking
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const urlTab = new URLSearchParams(window.location.search).get('tab');
      const targetTab = event.state?.tab || urlTab;
      const session = getLiveSession();

      if (targetTab === 'live') {
        if (session && session.match && session.players && session.players.length >= 2) {
          setCurrentMatch(session.match);
          setMatchPlayers(session.players);
          setActiveTab('live');
        } else {
          setActiveTab('new-match');
        }
      } else if (targetTab) {
        setActiveTab(targetTab);
      } else {
        // Fallback if state is missing
        if (session && session.match && session.players && session.players.length >= 2) {
          setCurrentMatch(session.match);
          setMatchPlayers(session.players);
          setActiveTab('live');
        } else {
          setActiveTab('new-match');
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Protect against accidental browser tab/window closure during an active match
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (currentMatch && matchPlayers.length >= 2) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [currentMatch, matchPlayers]);

  const handleStartMatch = (match: Match, players: Player[]) => {
    setCurrentMatch(match);
    setMatchPlayers(players);
    setActiveTab('live');
    if (typeof window !== 'undefined') {
      window.history.pushState({ tab: 'live' }, '', '/?tab=live');
    }
  };

  const handleMatchComplete = () => {
    clearLiveSession();
    setCurrentMatch(null);
    setMatchPlayers([]);
    handleTabChange('history');
  };

  const handleConfirmDiscard = async () => {
    if (!currentMatch || discarding) return;
    setDiscarding(true);
    try {
      await abandonMatch(currentMatch.id);
      clearLiveSession();
      setCurrentMatch(null);
      setMatchPlayers([]);
      setIsDiscardModalOpen(false);
    } finally {
      setDiscarding(false);
    }
  };

  const hasActiveMatch = Boolean(currentMatch && matchPlayers.length >= 2);

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--label)] flex flex-col font-sans selection:bg-emerald-600 selection:text-white antialiased relative">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {/* Navigation: Pinned Top Header & Floating Bottom Tab Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        hasActiveMatch={hasActiveMatch}
        onOpenAssistant={() => setIsAssistantOpen(true)}
      />

      {/* Content Wrapper offset exactly once for the fixed top header + safe area */}
      <div className="flex-1 flex flex-col w-full pt-[calc(3rem+env(safe-area-inset-top,0px))] sm:pt-[calc(3.5rem+env(safe-area-inset-top,0px))]">
        {/* Persistent Live Match Return Banner (single global banner when browsing other tabs) */}
        {hasActiveMatch && activeTab !== 'live' && (
          <aside
            aria-label="Active match notice"
            className="sticky top-[calc(3rem+env(safe-area-inset-top,0px))] sm:top-[calc(3.5rem+env(safe-area-inset-top,0px))] z-30 max-w-4xl mx-auto w-full px-3 sm:px-4 pt-2.5"
          >
            <div className="bg-white/95 dark:bg-[#1c1c1e]/95 p-3 sm:p-3.5 flex items-center justify-between gap-2 shadow-lg border border-emerald-500/35 dark:border-emerald-400/30 rounded-2xl">
              <div className="flex items-center space-x-2.5 min-w-0 pr-1">
                <span className="relative flex h-2.5 w-2.5 flex-shrink-0" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                </span>
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-semibold text-[var(--label)] truncate block tracking-tight">
                    Live: {matchPlayers.map(p => p.name).join(' vs ')}
                  </span>
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium block truncate">
                    Frame in progress • Resume scoring
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsDiscardModalOpen(true)}
                  aria-label="Discard active match"
                  className="min-h-[44px] min-w-[44px] px-2.5 rounded-full text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4 sm:hidden" aria-hidden="true" />
                  <span className="hidden sm:inline">Discard</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('live')}
                  className="min-h-[44px] px-4 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm active:scale-[0.97] active:opacity-85 transition-[transform,opacity,background-color] flex items-center gap-1.5 cursor-pointer flex-shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-white text-white" aria-hidden="true" />
                  <span>Resume</span>
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* Main Content Container */}
        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="flex-1 flex flex-col w-full max-w-5xl mx-auto px-2 sm:px-4 pt-3 sm:pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom,20px))] sm:pb-[calc(7rem+env(safe-area-inset-bottom,20px))] md:pb-12 focus:outline-none"
        >
          {activeTab === 'live' && hasActiveMatch && currentMatch && (
            <LiveScoreboard
              key={currentMatch.id}
              match={currentMatch}
              players={matchPlayers}
              onMatchComplete={handleMatchComplete}
            />
          )}

          {/* Fallback if on live tab but no match exists */}
          {activeTab === 'live' && !hasActiveMatch && (
            <MatchSetup onStartMatch={handleStartMatch} />
          )}

          {activeTab === 'new-match' && (
            <MatchSetup onStartMatch={handleStartMatch} />
          )}

          {activeTab === 'leaderboard' && <Leaderboard />}

          {activeTab === 'history' && <MatchHistory onNavigateTab={handleTabChange} />}
        </main>
      </div>

      {/* Discard Active Match Confirmation Dialog */}
      <ModalDialog
        isOpen={isDiscardModalOpen}
        onClose={() => {
          if (!discarding) setIsDiscardModalOpen(false);
        }}
        ariaLabelledBy="discard-active-match-title"
        lightDismiss={!discarding}
        disableDismiss={discarding}
        placement="bottom-sheet"
        panelClassName="w-full sm:w-[24rem] max-w-sm bg-white dark:bg-[#1c1c1e] text-zinc-900 dark:text-[#f5f5f7] rounded-t-[28px] sm:rounded-[28px] border-t sm:border border-black/[0.08] dark:border-white/[0.1] shadow-2xl p-5 space-y-4 pb-safe"
      >
        <div className="w-9 h-[5px] rounded-full bg-black/20 dark:bg-white/20 mx-auto" />
        <div className="space-y-1.5 text-center">
          <h2 id="discard-active-match-title" className="text-[17px] font-semibold">
            Discard Active Match?
          </h2>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            Progress for {matchPlayers.map(p => p.name).join(' vs ')} will be removed without recording wins or breaks.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={discarding}
            onClick={() => setIsDiscardModalOpen(false)}
            className="flex-1 min-h-[44px] rounded-full bg-black/[0.06] dark:bg-white/[0.08] text-zinc-800 dark:text-white text-sm font-semibold transition-[transform,opacity] active:scale-[0.97] cursor-pointer"
          >
            Keep Match
          </button>
          <button
            type="button"
            disabled={discarding}
            onClick={() => void handleConfirmDiscard()}
            className="flex-1 min-h-[44px] rounded-full bg-[#d70015] hover:bg-[#b80012] text-white text-sm font-semibold transition-[transform,opacity,background-color] active:scale-[0.97] disabled:opacity-50 cursor-pointer"
          >
            {discarding ? 'Discarding…' : 'Discard'}
          </button>
        </div>
      </ModalDialog>

      {/* Context-Aware AI Referee Assistant Modal */}
      <AIAssistantModal
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
      />

      {/* Footer */}
      <footer className="border-t border-[var(--separator)] py-4 text-center text-xs text-[var(--label-3)] hidden md:block">
        <p>SnookerTrack • Live Scorer & Club Leaderboard</p>
      </footer>
    </div>
  );
}
