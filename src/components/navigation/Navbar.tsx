'use client';

import React, { useEffect } from 'react';
import { 
  Trophy, 
  History, 
  PlayCircle, 
  PlusCircle, 
  Sparkles, 
  Database, 
  CheckCircle2, 
  AlertCircle
} from 'lucide-react';
import { isFirebaseConfigured, initFirebaseAnalytics } from '@/lib/firebase';
import { isSupabaseConfigured } from '@/lib/supabase';
import { SnookerIcon } from './SnookerIcon';

interface NavbarProps {
  activeTab: 'live' | 'leaderboard' | 'history' | 'new-match';
  setActiveTab: (tab: 'live' | 'leaderboard' | 'history' | 'new-match') => void;
  hasActiveMatch: boolean;
  onOpenAssistant: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  hasActiveMatch,
  onOpenAssistant,
}) => {
  const showHubLink =
    Boolean(process.env.NEXT_PUBLIC_BASE_PATH) ||
    process.env.NEXT_PUBLIC_SHOW_HUB_LINK === 'true';

  const isCloudConnected = isFirebaseConfigured || isSupabaseConfigured;
  const cloudProviderTitle = isFirebaseConfigured
    ? 'Connected to Firebase Firestore'
    : isSupabaseConfigured
      ? 'Connected to Supabase Cloud'
      : 'Running in Offline mode';

  useEffect(() => {
    void initFirebaseAnalytics();
  }, []);

  return (
    <>
      {/* ----------------------------------------------------------------- */}
      {/* PINNED TOP NAVIGATION HEADER (LIQUID GLASS APP BAR)              */}
      {/* ----------------------------------------------------------------- */}
      <header className="fixed top-0 left-0 right-0 z-40 w-full bg-white/95 dark:bg-black/92 backdrop-blur-md border-b border-black/[0.08] dark:border-white/[0.1] pt-[env(safe-area-inset-top,0px)]">
        <div className="w-full max-w-4xl mx-auto px-3 sm:px-4 h-12 sm:h-14 flex items-center justify-between gap-2">
          
          {/* Brand (SnookerTrack + Live Status) */}
          <div className="flex items-center gap-2 min-w-0">
            {/* Navigate to Tecra platform hub root outside Next.js basePath */}
            {showHubLink && (
              /* eslint-disable-next-line @next/next/no-html-link-for-pages */
              <a
                href="/"
                className="hidden sm:inline-flex items-center gap-1 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.03] dark:bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-[var(--label-2)] hover:text-[var(--label)] transition-colors flex-shrink-0"
                title="Back to Tecra Hub"
              >
                &larr; Hub
              </a>
            )}
            <button
              type="button"
              onClick={() => setActiveTab(hasActiveMatch ? 'live' : 'new-match')}
              className="flex items-center space-x-2.5 cursor-pointer select-none group min-h-[44px] min-w-0 bg-transparent text-left"
              aria-label="SnookerTrack Home"
            >
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 dark:border-emerald-400/25 flex items-center justify-center shadow-sm dark:shadow-[0_0_12px_rgba(16,185,129,0.12)] flex-shrink-0 group-hover:scale-105 group-active:scale-95 transition-transform duration-200">
                <SnookerIcon className="w-5 h-5 sm:w-5.5 sm:h-5.5" />
              </div>
              <div className="min-w-0">
                <span className="text-xs sm:text-sm font-bold tracking-tight text-[var(--label)] flex items-center gap-1.5 leading-none">
                  <span className="truncate">Snooker<span className="text-emerald-600 dark:text-emerald-400">Track</span></span>
                  {hasActiveMatch && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-[9px] font-semibold flex items-center gap-1 tracking-wide flex-shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse inline-block" aria-hidden="true" /> Live
                    </span>
                  )}
                </span>
                <span className="text-[10px] text-[var(--label-3)] font-medium hidden sm:block mt-0.5 tracking-tight truncate">
                  Tournament Scorer & Club Leaderboard
                </span>
              </div>
            </button>
          </div>

            {/* Desktop Navigation Tabs */}
            <nav aria-label="Primary" className="hidden md:flex items-center space-x-1">
              {hasActiveMatch && (
                <button
                  type="button"
                  onClick={() => setActiveTab('live')}
                  aria-current={activeTab === 'live' ? 'page' : undefined}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-[transform,opacity,background-color,border-color] duration-200 flex items-center gap-1.5 cursor-pointer min-h-[36px] active:scale-[0.97] active:opacity-80 ${
                    activeTab === 'live'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-2 border-emerald-600/50 dark:border-emerald-400/50 shadow-sm'
                      : 'text-[var(--label-2)] border border-transparent hover:text-[var(--label)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" aria-hidden="true" />
                  <PlayCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Live Frame</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('new-match')}
                aria-current={activeTab === 'new-match' ? 'page' : undefined}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-[transform,opacity,background-color,border-color] duration-200 flex items-center gap-1.5 cursor-pointer min-h-[36px] active:scale-[0.97] active:opacity-80 ${
                  activeTab === 'new-match'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-2 border-emerald-600/50 dark:border-emerald-400/50 shadow-sm'
                    : 'text-[var(--label-2)] border border-transparent hover:text-[var(--label)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                }`}
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                <span>Start Match</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('leaderboard')}
                aria-current={activeTab === 'leaderboard' ? 'page' : undefined}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-[transform,opacity,background-color,border-color] duration-200 flex items-center gap-1.5 cursor-pointer min-h-[36px] active:scale-[0.97] active:opacity-80 ${
                  activeTab === 'leaderboard'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-2 border-emerald-600/50 dark:border-emerald-400/50 shadow-sm'
                    : 'text-[var(--label-2)] border border-transparent hover:text-[var(--label)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                }`}
              >
                <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                <span>Leaderboard</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('history')}
                aria-current={activeTab === 'history' ? 'page' : undefined}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-[transform,opacity,background-color,border-color] duration-200 flex items-center gap-1.5 cursor-pointer min-h-[36px] active:scale-[0.97] active:opacity-80 ${
                  activeTab === 'history'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-2 border-emerald-600/50 dark:border-emerald-400/50 shadow-sm'
                    : 'text-[var(--label-2)] border border-transparent hover:text-[var(--label)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                }`}
              >
                <History className="w-4 h-4" aria-hidden="true" />
                <span>History</span>
              </button>
            </nav>

            {/* Right Tools: Cloud Connectivity & AI Referee */}
            <div className="flex items-center space-x-1.5 flex-shrink-0">
              {/* Cloud Status */}
              <div
                role="status"
                aria-label={cloudProviderTitle}
                title={cloudProviderTitle}
                className={`flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                  isCloudConnected
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                    : 'bg-black/[0.04] dark:bg-white/[0.06] text-[var(--label-2)] border-black/[0.06] dark:border-white/[0.08]'
                }`}
              >
                <Database className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{isCloudConnected ? 'Cloud' : 'Offline'}</span>
                {isCloudConnected ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-[var(--label-3)]" aria-hidden="true" />
                )}
              </div>

              {/* AI Referee Assistant Modal Trigger (44x44pt hit target) */}
              <button
                type="button"
                onClick={onOpenAssistant}
                className="relative w-11 h-11 flex items-center justify-center text-[var(--label-2)] hover:text-[var(--label)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] rounded-full transition-transform duration-200 active:scale-95 cursor-pointer flex-shrink-0"
                title="AI Referee Assistant"
                aria-label="AI Referee Assistant"
              >
                <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                {hasActiveMatch && (
                  <span
                    className="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-black"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

        </div>
      </header>

      {/* ----------------------------------------------------------------- */}
      {/* FLOATING BOTTOM LIQUID GLASS TAB BAR (APPLE CAPSULE ISLAND)       */}
      {/* ----------------------------------------------------------------- */}
      <nav 
        aria-label="Mobile"
        className={`fixed left-1/2 -translate-x-1/2 bottom-[max(12px,env(safe-area-inset-bottom,12px))] z-40 w-[calc(100%-24px)] max-w-sm grid ${
          hasActiveMatch ? 'grid-cols-4' : 'grid-cols-3'
        } gap-1 p-1 rounded-full bg-white/92 dark:bg-[#1c1c1e]/92 backdrop-blur-lg border border-black/[0.08] dark:border-white/[0.12] shadow-[0_8px_28px_rgba(0,0,0,0.12)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.65)] select-none pointer-events-auto md:hidden`}
      >
        {/* TAB 1: LIVE MATCH (only shown when a match is active, matching desktop nav) */}
        {hasActiveMatch && (
          <button
            type="button"
            onClick={() => setActiveTab('live')}
            aria-label="Live Frame"
            aria-current={activeTab === 'live' ? 'page' : undefined}
            className={`w-full min-h-[48px] px-1 flex flex-col items-center justify-center rounded-full transition-[transform,opacity,background-color,border-color] duration-200 cursor-pointer active:scale-[0.96] active:opacity-80 ${
              activeTab === 'live'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-semibold shadow-sm border border-emerald-600/40 dark:border-emerald-400/40'
                : 'text-[var(--label-2)] border border-transparent hover:text-[var(--label)]'
            }`}
          >
            <div className="relative">
              <PlayCircle className={`w-5 h-5 transition-transform duration-200 ${activeTab === 'live' ? 'scale-105 text-emerald-600 dark:text-emerald-400' : 'text-[var(--label-2)]'}`} aria-hidden="true" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-rose-500 animate-pulse" aria-hidden="true" />
            </div>
            <span className="text-[11px] leading-tight tracking-tight font-medium mt-0.5 truncate max-w-full px-0.5">
              Live
            </span>
          </button>
        )}

        {/* TAB 2: START MATCH */}
        <button
          type="button"
          onClick={() => setActiveTab('new-match')}
          aria-label="Start Match"
          aria-current={activeTab === 'new-match' ? 'page' : undefined}
          className={`w-full min-h-[48px] px-1 flex flex-col items-center justify-center rounded-full transition-[transform,opacity,background-color,border-color] duration-200 cursor-pointer active:scale-[0.96] active:opacity-80 ${
            activeTab === 'new-match'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-semibold shadow-sm border border-emerald-600/40 dark:border-emerald-400/40'
              : 'text-[var(--label-2)] border border-transparent hover:text-[var(--label)]'
          }`}
        >
          <PlusCircle className={`w-5 h-5 transition-transform duration-200 ${activeTab === 'new-match' ? 'scale-105 text-emerald-600 dark:text-emerald-400' : 'text-[var(--label-2)]'}`} aria-hidden="true" />
          <span className="text-[11px] leading-tight tracking-tight font-medium mt-0.5 truncate max-w-full px-0.5">Start</span>
        </button>

        {/* TAB 3: LEADERBOARD */}
        <button
          type="button"
          onClick={() => setActiveTab('leaderboard')}
          aria-label="Leaderboard"
          aria-current={activeTab === 'leaderboard' ? 'page' : undefined}
          className={`w-full min-h-[48px] px-1 flex flex-col items-center justify-center rounded-full transition-[transform,opacity,background-color,border-color] duration-200 cursor-pointer active:scale-[0.96] active:opacity-80 ${
            activeTab === 'leaderboard'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-semibold shadow-sm border border-emerald-600/40 dark:border-emerald-400/40'
              : 'text-[var(--label-2)] border border-transparent hover:text-[var(--label)]'
          }`}
        >
          <Trophy className={`w-5 h-5 transition-transform duration-200 ${activeTab === 'leaderboard' ? 'scale-105 text-amber-500 dark:text-amber-400' : 'text-[var(--label-2)]'}`} aria-hidden="true" />
          <span className="text-[11px] leading-tight tracking-tight font-medium mt-0.5 truncate max-w-full px-0.5">Rankings</span>
        </button>

        {/* TAB 4: HISTORY */}
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          aria-label="Match History"
          aria-current={activeTab === 'history' ? 'page' : undefined}
          className={`w-full min-h-[48px] px-1 flex flex-col items-center justify-center rounded-full transition-[transform,opacity,background-color,border-color] duration-200 cursor-pointer active:scale-[0.96] active:opacity-80 ${
            activeTab === 'history'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-semibold shadow-sm border border-emerald-600/40 dark:border-emerald-400/40'
              : 'text-[var(--label-2)] border border-transparent hover:text-[var(--label)]'
          }`}
        >
          <History className={`w-5 h-5 transition-transform duration-200 ${activeTab === 'history' ? 'scale-105 text-emerald-600 dark:text-emerald-400' : 'text-[var(--label-2)]'}`} aria-hidden="true" />
          <span className="text-[11px] leading-tight tracking-tight font-medium mt-0.5 truncate max-w-full px-0.5">History</span>
        </button>
      </nav>
    </>
  );
};
