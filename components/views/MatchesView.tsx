/**
 * WHISPERS OF WAR — MATCHES PAGE
 * Route: /matches
 * Professional match schedule grouped by date.
 * Features: Live data, filters by Group & Status, responsive grid, and detailed match scorecard modal.
 */

import React, { useState, useMemo } from 'react';
import { PageContainer, SectionTitle, GlassCard } from '@/components/ui';
import { TournamentMatch, MatchStatus } from '@/types';
import { MatchCard } from '@/components/tournament/MatchCard';
import { MatchDetailsModal } from '@/components/tournament/MatchDetailsModal';
import { useTournamentData } from '@/lib/tournament/store';
import {
  Calendar,
  Clock,
  Swords,
  Search,
  Filter,
  RotateCcw,
  Radio,
  CheckCircle2,
  ShieldAlert,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export const MatchesView: React.FC = () => {
  const { matches, updateMatchResult, resetMatches, isLoading } = useTournamentData();
  const [selectedMatch, setSelectedMatch] = useState<TournamentMatch | null>(null);
  const [activeGroupFilter, setActiveGroupFilter] = useState<'ALL' | 'A' | 'B' | 'C' | 'D' | 'KNOCKOUT'>('ALL');
  const [activeStatusFilter, setActiveStatusFilter] = useState<'ALL' | MatchStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter matches
  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      // Group filter
      if (activeGroupFilter !== 'ALL') {
        if (activeGroupFilter === 'KNOCKOUT') {
          if (m.stage === 'GROUP_STAGE') return false;
        } else {
          if (m.group !== activeGroupFilter) return false;
        }
      }

      // Status filter
      if (activeStatusFilter !== 'ALL') {
        if (activeStatusFilter === 'WALKOVER') {
          if (m.status !== 'WALKOVER' && !m.isWalkover) return false;
        } else if (m.status !== activeStatusFilter) {
          return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesTeamA =
          m.teamA.name.toLowerCase().includes(query) || m.teamA.tag.toLowerCase().includes(query);
        const matchesTeamB =
          m.teamB.name.toLowerCase().includes(query) || m.teamB.tag.toLowerCase().includes(query);
        const matchesMatchNum =
          m.formattedMatchNumber?.toLowerCase().includes(query) ||
          `match ${m.matchNumber}`.toLowerCase().includes(query);
        if (!matchesTeamA && !matchesTeamB && !matchesMatchNum) return false;
      }

      return true;
    });
  }, [matches, activeGroupFilter, activeStatusFilter, searchQuery]);

  // Group matches chronologically by date
  const matchesByDate = useMemo(() => {
    const map = new Map<string, TournamentMatch[]>();
    filteredMatches.forEach((match) => {
      const dateKey = match.displayDate || match.date;
      if (!map.has(dateKey)) {
        map.set(dateKey, []);
      }
      map.get(dateKey)!.push(match);
    });
    return Array.from(map.entries());
  }, [filteredMatches]);

  const liveMatchesCount = matches.filter((m) => m.status === 'LIVE').length;
  const completedMatchesCount = matches.filter((m) => m.status === 'COMPLETED' || m.status === 'WALKOVER').length;

  return (
    <div className="w-full py-10 min-h-screen">
      <PageContainer>
        <SectionTitle
          badge="OFFICIAL FIXTURES"
          title="TOURNAMENT MATCH SCHEDULE"
          subtitle="Group Stage and Playoff Best-of-3 fixtures organized by match day. Verified scores and kill tallies sync live."
        />

        {/* Live Status Header Banner */}
        <div className="mb-8 p-4 rounded-xl bg-[#0E0E0E] border border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E63946] animate-ping" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                {liveMatchesCount} LIVE NOW
              </span>
            </div>
            <span className="text-white/20">•</span>
            <span className="text-xs text-[#A1A1AA]">
              {completedMatchesCount} / {matches.length} Matches Concluded
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetMatches}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-[#A1A1AA] hover:text-white transition-colors"
              title="Reset matches back to default schedule"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Schedule</span>
            </button>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="mb-8 flex flex-col gap-4">
          {/* Top Row: Group Tabs & Search */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            {/* Group Filter Tabs */}
            <div className="flex items-center overflow-x-auto pb-1 md:pb-0 gap-1.5 p-1 rounded-xl bg-[#0B0B0B] border border-white/[0.08]">
              {(
                [
                  { id: 'ALL', label: 'All Fixtures' },
                  { id: 'A', label: 'Group A' },
                  { id: 'B', label: 'Group B' },
                  { id: 'C', label: 'Group C' },
                  { id: 'D', label: 'Group D' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveGroupFilter(tab.id)}
                  className={cn(
                    'px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap',
                    activeGroupFilter === tab.id
                      ? 'bg-[#C1121F] text-white shadow-[0_0_15px_rgba(193,18,31,0.5)]'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search Box */}
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search squad or match #..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0B0B0B] border border-white/[0.08] text-xs text-white placeholder:text-[#52525B] focus:border-[#C1121F] focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* Bottom Row: Status Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <span className="text-[11px] font-bold text-[#71717A] uppercase tracking-wider flex items-center gap-1 shrink-0 mr-1">
              <Filter className="w-3 h-3" /> Status:
            </span>
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'LIVE', label: 'Live' },
                { id: 'UPCOMING', label: 'Upcoming' },
                { id: 'COMPLETED', label: 'Completed' },
                { id: 'WALKOVER', label: 'Walkovers' },
                { id: 'POSTPONED', label: 'Postponed' },
              ] as const
            ).map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveStatusFilter(filter.id)}
                className={cn(
                  'px-3 py-1 rounded-full border text-[11px] font-semibold tracking-wide transition-colors whitespace-nowrap',
                  activeStatusFilter === filter.id
                    ? 'bg-white/10 border-white/30 text-white font-bold'
                    : 'bg-transparent border-white/[0.06] text-[#71717A] hover:text-[#A1A1AA] hover:border-white/[0.1]'
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Matches Grouped By Date (Specification Section 1: Group matches by date) */}
        {isLoading ? (
          <div className="p-16 text-center rounded-2xl bg-[#0B0B0B] border border-white/[0.08] my-8 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 rounded-full border-2 border-[#E63946] border-t-transparent animate-spin" />
            <p className="text-xs uppercase tracking-widest text-[#A1A1AA] font-bold">
              Loading Tournament Schedule...
            </p>
          </div>
        ) : matchesByDate.length > 0 ? (
          <div className="flex flex-col gap-10">
            {matchesByDate.map(([dateString, dateMatches]) => (
              <div key={dateString} className="flex flex-col gap-4">
                {/* Date Header Anchor */}
                <div className="flex items-center gap-3 pb-2 border-b border-white/[0.08]">
                  <div className="w-8 h-8 rounded-lg bg-[#C1121F]/15 border border-[#C1121F]/30 flex items-center justify-center text-[#E63946]">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-base sm:text-lg font-black uppercase tracking-wider text-white">
                      {dateString}
                    </h3>
                    <span className="text-xs text-[#71717A]">
                      {dateMatches.length} {dateMatches.length === 1 ? 'Match' : 'Matches'} Scheduled
                    </span>
                  </div>
                </div>

                {/* Match Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                  {dateMatches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      onClick={(m) => setSelectedMatch(m)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center rounded-2xl bg-[#0B0B0B] border border-white/[0.08] my-8">
            <Swords className="w-10 h-10 text-[#71717A] mx-auto mb-3" />
            <h3 className="font-display text-base font-bold text-white uppercase mb-1">
              No Matches Found
            </h3>
            <p className="text-xs text-[#A1A1AA] max-w-md mx-auto">
              No matches match your current group or status filters. Try clearing your search query or resetting filters.
            </p>
          </div>
        )}

        {/* Match Details Modal */}
        <MatchDetailsModal
          match={selectedMatch}
          isOpen={!!selectedMatch}
          onClose={() => setSelectedMatch(null)}
          onUpdateMatch={(updated) => {
            updateMatchResult(updated);
            setSelectedMatch(updated);
          }}
        />
      </PageContainer>
    </div>
  );
};
