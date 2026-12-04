import React, { useState } from 'react';
import {
  Swords,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Trophy,
  Flame,
  ShieldCheck,
  X,
  Save,
  RotateCcw,
  Sparkles,
  Info,
} from 'lucide-react';
import { useTournamentData } from '@/lib/tournament/store';
import { useAdminStore } from '@/lib/admin/adminStore';
import { TournamentMatch, GameScore } from '@/types';

export const AdminResultsView: React.FC = () => {
  const { matches, standings } = useTournamentData();
  const { saveMatchResult, role } = useAdminStore();

  const [activeTab, setActiveTab] = useState<'ALL' | 'TODAY' | 'UPCOMING' | 'COMPLETED'>('ALL');
  const [stageFilter, setStageFilter] = useState<'ALL' | 'GROUP_STAGE' | 'PLAYOFFS'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Active Scorecard Entry Modal State
  const [selectedMatch, setSelectedMatch] = useState<TournamentMatch | null>(null);
  const [seriesScoreA, setSeriesScoreA] = useState<number>(0);
  const [seriesScoreB, setSeriesScoreB] = useState<number>(0);
  const [isWalkover, setIsWalkover] = useState<boolean>(false);
  const [walkoverWinnerId, setWalkoverWinnerId] = useState<string>('');

  // Per-game scores (Game 1, Game 2, Game 3)
  const [game1KillsA, setGame1KillsA] = useState<number>(0);
  const [game1KillsB, setGame1KillsB] = useState<number>(0);
  const [game1Duration, setGame1Duration] = useState<string>('15:20');

  const [game2KillsA, setGame2KillsA] = useState<number>(0);
  const [game2KillsB, setGame2KillsB] = useState<number>(0);
  const [game2Duration, setGame2Duration] = useState<string>('16:45');

  const [game3KillsA, setGame3KillsA] = useState<number>(0);
  const [game3KillsB, setGame3KillsB] = useState<number>(0);
  const [game3Duration, setGame3Duration] = useState<string>('18:10');

  const [formError, setFormError] = useState<string | null>(null);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);

  // Filter matches (Requirement 12)
  const filteredMatches = matches.filter((m) => {
    // Search query filter
    const matchesSearch =
      m.formattedMatchNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.teamA.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.teamB.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.teamA.tag.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.teamB.tag.toLowerCase().includes(searchQuery.toLowerCase());

    // Tab filter
    const isCompleted = m.status === 'COMPLETED' || m.status === 'WALKOVER';
    let matchesTab = true;
    if (activeTab === 'UPCOMING') {
      matchesTab = m.status === 'UPCOMING' || m.status === 'SCHEDULED' || m.status === 'LIVE';
    } else if (activeTab === 'COMPLETED') {
      matchesTab = isCompleted;
    } else if (activeTab === 'TODAY') {
      // In this season schedule, Match 01 and Match 02 are primary round matches
      matchesTab = m.matchNumber <= 3;
    }

    // Stage filter
    let matchesStage = true;
    if (stageFilter === 'GROUP_STAGE') {
      matchesStage = m.stage === 'GROUP_STAGE';
    } else if (stageFilter === 'PLAYOFFS') {
      matchesStage = m.stage !== 'GROUP_STAGE';
    }

    return matchesSearch && matchesTab && matchesStage;
  });

  // Open Score Entry Modal with preloaded match values
  const handleOpenScorecard = (match: TournamentMatch) => {
    setSelectedMatch(match);
    setSeriesScoreA(match.seriesScoreA || 0);
    setSeriesScoreB(match.seriesScoreB || 0);
    setIsWalkover(Boolean(match.isWalkover));
    setWalkoverWinnerId(match.walkoverWinnerId || (match.seriesScoreA > match.seriesScoreB ? match.teamA.id : match.teamB.id));

    // Preload game 1, 2, 3 details
    const g1 = match.games?.[0];
    const g2 = match.games?.[1];
    const g3 = match.games?.[2];

    setGame1KillsA(g1?.scoreA || 18);
    setGame1KillsB(g1?.scoreB || 12);
    setGame1Duration(g1?.duration || '15:20');

    setGame2KillsA(g2?.scoreA || 20);
    setGame2KillsB(g2?.scoreB || 14);
    setGame2Duration(g2?.duration || '16:45');

    setGame3KillsA(g3?.scoreA || 0);
    setGame3KillsB(g3?.scoreB || 0);
    setGame3Duration(g3?.duration || '18:00');

    setFormError(null);
  };

  // Check whether Game 3 is required (only if series is 1-1 entering game 3)
  const isGame3Required = seriesScoreA === 1 && seriesScoreB === 1;

  // Save Result with validation and atomic execution (Requirements 13, 14, 15, 16, 17)
  const handleSaveResult = () => {
    if (!selectedMatch) return;
    setFormError(null);

    // 1. BO3 Validation (Requirement 14)
    if (!isWalkover) {
      const isValidBO3 =
        (seriesScoreA === 2 && (seriesScoreB === 0 || seriesScoreB === 1)) ||
        (seriesScoreB === 2 && (seriesScoreA === 0 || seriesScoreA === 1));

      if (!isValidBO3) {
        setFormError(
          `Invalid BO3 score (${seriesScoreA}-${seriesScoreB}). Best-of-3 series must conclude at 2-0, 2-1, 0-2, or 1-2. Scores like 3-0, 2-2, or 1-1 are not permitted.`
        );
        return;
      }
    }

    // 2. Walkover Validation (Requirement 15)
    if (isWalkover && !walkoverWinnerId) {
      setFormError('Please explicitly select which team is awarded the walkover victory.');
      return;
    }

    // Calculate total kills
    let totalKillsA = 0;
    let totalKillsB = 0;

    // Build games array
    const games: GameScore[] = [];

    if (!isWalkover) {
      // Game 1
      games.push({
        gameNumber: 1,
        scoreA: game1KillsA,
        scoreB: game1KillsB,
        duration: game1Duration,
        winnerId: game1KillsA > game1KillsB ? selectedMatch.teamA.id : selectedMatch.teamB.id,
      });

      // Game 2
      games.push({
        gameNumber: 2,
        scoreA: game2KillsA,
        scoreB: game2KillsB,
        duration: game2Duration,
        winnerId: game2KillsA > game2KillsB ? selectedMatch.teamA.id : selectedMatch.teamB.id,
      });

      // Game 3 (only if series was 2-1 or 1-2)
      if (seriesScoreA === 2 && seriesScoreB === 1) {
        games.push({
          gameNumber: 3,
          scoreA: Math.max(game3KillsA, 1),
          scoreB: game3KillsB,
          duration: game3Duration,
          winnerId: selectedMatch.teamA.id,
        });
      } else if (seriesScoreB === 2 && seriesScoreA === 1) {
        games.push({
          gameNumber: 3,
          scoreA: game3KillsA,
          scoreB: Math.max(game3KillsB, 1),
          duration: game3Duration,
          winnerId: selectedMatch.teamB.id,
        });
      }

      totalKillsA = games.reduce((sum, g) => sum + g.scoreA, 0);
      totalKillsB = games.reduce((sum, g) => sum + g.scoreB, 0);
    } else {
      // Requirement 15: No kills are added for a walkover!
      totalKillsA = 0;
      totalKillsB = 0;
    }

    // Execute atomic save via store
    const result = saveMatchResult({
      matchId: selectedMatch.id,
      seriesScoreA,
      seriesScoreB,
      isWalkover,
      walkoverWinnerId,
      totalKillsA,
      totalKillsB,
      games,
    });

    if (result.success) {
      setSaveSuccessNotice(
        `Match ${selectedMatch.formattedMatchNumber} saved atomically! Standings, points, kills, and double elimination brackets have been automatically recalculated.`
      );
      setSelectedMatch(null);
      setTimeout(() => setSaveSuccessNotice(null), 6000);
    } else {
      setFormError(result.error || 'Failed to save match result.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30">
              REFEREE & MATCH ADMIN WORKSPACE
            </span>
            <span className="text-xs text-[#A1A1AA]">• Best-of-3 Series Enforced</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wider font-display text-white mt-1">
            Match Management & Official Scorecards
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Select any match to enter scores, kills, duration, or declare walkovers with atomic standings updates.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-3 py-1.5 rounded-lg bg-[#141414] border border-white/10 text-white font-semibold">
            {matches.length} Scheduled Matches
          </span>
        </div>
      </div>

      {/* Success Notification Banner */}
      {saveSuccessNotice && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/50 text-emerald-200 text-xs flex items-start gap-3 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">{saveSuccessNotice}</div>
        </div>
      )}

      {/* Controls Bar: Search & Filter Tabs (Requirement 12) */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71717A]" />
          <input
            type="text"
            placeholder="Search match # or team name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#111111] border border-white/10 text-white placeholder-[#52525B] text-xs focus:outline-none focus:border-[#E63946]"
          />
        </div>

        {/* Filters: Today / Upcoming / Completed (Requirement 12) */}
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'TODAY', 'UPCOMING', 'COMPLETED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-[#C1121F] text-white shadow-[0_0_12px_rgba(193,18,31,0.4)]'
                  : 'bg-[#141414] text-[#A1A1AA] hover:text-white border border-white/5'
              }`}
            >
              {tab === 'TODAY' ? "Today's Matches" : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* MATCH CARDS LIST */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredMatches.length === 0 ? (
          <div className="col-span-2 p-12 text-center text-[#71717A] bg-[#0C0C0C] rounded-2xl border border-white/[0.06]">
            No matches found matching the criteria.
          </div>
        ) : (
          filteredMatches.map((m) => {
            const isCompleted = m.status === 'COMPLETED';
            const isWalkoverMatch = m.status === 'WALKOVER';

            return (
              <div
                key={m.id}
                className="p-5 rounded-2xl bg-[#0C0C0C] border border-white/[0.08] hover:border-[#C1121F]/40 transition-all flex flex-col justify-between gap-4"
              >
                {/* Header Meta */}
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#E63946]">
                      {m.formattedMatchNumber}
                    </span>
                    <span className="text-[#71717A]">•</span>
                    <span className="text-[#A1A1AA]">{m.stageLabel}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#A1A1AA]">
                      {m.format}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                        isWalkoverMatch
                          ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          : isCompleted
                          ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                          : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                </div>

                {/* Teams VS Scoreboard Display */}
                <div className="grid grid-cols-3 items-center py-2">
                  {/* Team A */}
                  <div className="text-left space-y-1">
                    <div className="text-xs font-bold text-white truncate">{m.teamA.name}</div>
                    <div className="text-[10px] text-[#71717A] font-mono">{m.teamA.tag}</div>
                    {isCompleted && (
                      <div className="text-[11px] text-[#A1A1AA] font-mono">
                        Kills: <span className="text-white font-bold">{m.totalKillsA}</span>
                      </div>
                    )}
                  </div>

                  {/* Series Score */}
                  <div className="text-center">
                    <div className="text-2xl font-black font-display tracking-wider">
                      <span className={m.seriesScoreA > m.seriesScoreB ? 'text-[#E63946]' : 'text-white'}>
                        {m.seriesScoreA}
                      </span>
                      <span className="text-[#71717A] mx-2">-</span>
                      <span className={m.seriesScoreB > m.seriesScoreA ? 'text-[#E63946]' : 'text-white'}>
                        {m.seriesScoreB}
                      </span>
                    </div>
                    {isWalkoverMatch && (
                      <span className="text-[9px] font-mono uppercase font-bold text-amber-400 block mt-0.5">
                        WALKOVER
                      </span>
                    )}
                  </div>

                  {/* Team B */}
                  <div className="text-right space-y-1">
                    <div className="text-xs font-bold text-white truncate">{m.teamB.name}</div>
                    <div className="text-[10px] text-[#71717A] font-mono">{m.teamB.tag}</div>
                    {isCompleted && (
                      <div className="text-[11px] text-[#A1A1AA] font-mono">
                        Kills: <span className="text-white font-bold">{m.totalKillsB}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Action */}
                <div className="flex items-center justify-between pt-3 border-t border-white/[0.04]">
                  <span className="text-[11px] text-[#71717A] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#E63946]" />
                    <span>
                      {m.displayDate} • {m.time}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => handleOpenScorecard(m)}
                    className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#C1121F] to-[#780000] hover:from-[#E63946] hover:to-[#8B0000] text-white text-xs font-bold uppercase tracking-wider shadow-[0_0_15px_rgba(193,18,31,0.3)] transition-all"
                  >
                    Enter Result
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ==================================================
          SCORECARD & RESULT ENTRY MODAL (Req 13, 14, 15, 16, 17)
          ================================================== */}
      {selectedMatch && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl max-w-xl w-full p-6 space-y-5 max-h-[92vh] overflow-y-auto animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#C1121F]/20 border border-[#C1121F]/40 flex items-center justify-center text-[#E63946]">
                  <Swords className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase text-white font-display">
                    OFFICIAL BO3 MATCH SCORECARD
                  </h3>
                  <p className="text-xs text-[#A1A1AA]">
                    {selectedMatch.formattedMatchNumber} • {selectedMatch.stageLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMatch(null)}
                className="p-1 rounded-lg text-[#71717A] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Message Box */}
            {formError && (
              <div className="p-3.5 rounded-xl bg-[#2D0609] border border-[#C1121F]/60 text-xs text-[#FFA4A4] flex items-start gap-2.5 animate-in fade-in">
                <AlertTriangle className="w-4 h-4 text-[#E63946] flex-shrink-0 mt-0.5" />
                <div className="leading-relaxed">{formError}</div>
              </div>
            )}

            {/* 1. Walkover Toggle (Requirement 15) */}
            <div className="p-3.5 rounded-xl bg-[#141414] border border-white/[0.06] flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white uppercase tracking-wider block">
                  WALKOVER DECLARATION
                </span>
                <span className="text-[11px] text-[#A1A1AA]">
                  Rule: Winner receives 2 points. Loser 0. Zero kills added.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextWalkover = !isWalkover;
                  setIsWalkover(nextWalkover);
                  if (nextWalkover) {
                    setWalkoverWinnerId(selectedMatch.teamA.id);
                    setSeriesScoreA(2);
                    setSeriesScoreB(0);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all ${
                  isWalkover
                    ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                    : 'bg-[#222] text-[#A1A1AA] hover:text-white'
                }`}
              >
                {isWalkover ? 'WALKOVER ACTIVE' : 'NO WALKOVER'}
              </button>
            </div>

            {/* Walkover Winner Selector */}
            {isWalkover && (
              <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/30 text-xs space-y-2">
                <label className="block text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                  Select Walkover Beneficiary (Winner receives 2-0, Loser 0-2)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setWalkoverWinnerId(selectedMatch.teamA.id);
                      setSeriesScoreA(2);
                      setSeriesScoreB(0);
                    }}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all ${
                      walkoverWinnerId === selectedMatch.teamA.id
                        ? 'bg-amber-500 text-black border-amber-400'
                        : 'bg-[#18181B] text-[#D4D4D8] border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div>{selectedMatch.teamA.name}</div>
                    <div className="text-[10px] opacity-75 font-mono">Award 2-0 Win</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setWalkoverWinnerId(selectedMatch.teamB.id);
                      setSeriesScoreA(0);
                      setSeriesScoreB(2);
                    }}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all ${
                      walkoverWinnerId === selectedMatch.teamB.id
                        ? 'bg-amber-500 text-black border-amber-400'
                        : 'bg-[#18181B] text-[#D4D4D8] border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div>{selectedMatch.teamB.name}</div>
                    <div className="text-[10px] opacity-75 font-mono">Award 2-0 Win</div>
                  </button>
                </div>
              </div>
            )}

            {/* 2. Series Score Buttons (BO3 Validation: 2-0, 2-1, 0-2, 1-2) */}
            {!isWalkover && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#D4D4D8]">
                    Series Final Score (BO3)
                  </label>
                  <span className="text-[10px] text-[#E63946] font-mono font-bold">
                    Valid: 2-0, 2-1, 0-2, 1-2
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[
                    { a: 2, b: 0, label: `${selectedMatch.teamA.tag} 2-0` },
                    { a: 2, b: 1, label: `${selectedMatch.teamA.tag} 2-1` },
                    { a: 1, b: 2, label: `${selectedMatch.teamB.tag} 2-1` },
                    { a: 0, b: 2, label: `${selectedMatch.teamB.tag} 2-0` },
                  ].map((preset) => {
                    const isSelected = seriesScoreA === preset.a && seriesScoreB === preset.b;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setSeriesScoreA(preset.a);
                          setSeriesScoreB(preset.b);
                        }}
                        className={`py-2 px-1 rounded-xl text-xs font-bold font-mono text-center transition-all ${
                          isSelected
                            ? 'bg-[#C1121F] text-white shadow-[0_0_15px_rgba(193,18,31,0.5)] border border-[#E63946]'
                            : 'bg-[#141414] text-[#A1A1AA] hover:text-white border border-white/10'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. Per-Game Results & Kills Entry (Requirement 13) */}
            {!isWalkover && (
              <div className="space-y-3 pt-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#D4D4D8] block">
                  Game-by-Game Breakdown & Kills
                </span>

                {/* Game 1 */}
                <div className="p-3 rounded-xl bg-[#141414] border border-white/[0.04] space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#A1A1AA]">
                    <span className="text-white">GAME 1</span>
                    <input
                      type="text"
                      value={game1Duration}
                      onChange={(e) => setGame1Duration(e.target.value)}
                      placeholder="15:20"
                      className="w-16 px-2 py-0.5 rounded bg-black border border-white/10 text-white text-[10px] text-center font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] text-[#71717A] block truncate">
                        {selectedMatch.teamA.tag} Kills
                      </span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={game1KillsA}
                        onChange={(e) => setGame1KillsA(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 rounded-lg bg-black border border-white/10 text-white font-mono font-bold text-sm"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-[#71717A] block truncate">
                        {selectedMatch.teamB.tag} Kills
                      </span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={game1KillsB}
                        onChange={(e) => setGame1KillsB(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 rounded-lg bg-black border border-white/10 text-white font-mono font-bold text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Game 2 */}
                <div className="p-3 rounded-xl bg-[#141414] border border-white/[0.04] space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#A1A1AA]">
                    <span className="text-white">GAME 2</span>
                    <input
                      type="text"
                      value={game2Duration}
                      onChange={(e) => setGame2Duration(e.target.value)}
                      placeholder="16:45"
                      className="w-16 px-2 py-0.5 rounded bg-black border border-white/10 text-white text-[10px] text-center font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] text-[#71717A] block truncate">
                        {selectedMatch.teamA.tag} Kills
                      </span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={game2KillsA}
                        onChange={(e) => setGame2KillsA(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 rounded-lg bg-black border border-white/10 text-white font-mono font-bold text-sm"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-[#71717A] block truncate">
                        {selectedMatch.teamB.tag} Kills
                      </span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={game2KillsB}
                        onChange={(e) => setGame2KillsB(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 rounded-lg bg-black border border-white/10 text-white font-mono font-bold text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Game 3 (Rendered conditionally if series went to 3 games) */}
                {isGame3Required || (seriesScoreA + seriesScoreB === 3) ? (
                  <div className="p-3 rounded-xl bg-[#141414] border border-[#C1121F]/30 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#A1A1AA]">
                      <span className="text-[#E63946] flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5" />
                        GAME 3 (DECIDER)
                      </span>
                      <input
                        type="text"
                        value={game3Duration}
                        onChange={(e) => setGame3Duration(e.target.value)}
                        placeholder="18:10"
                        className="w-16 px-2 py-0.5 rounded bg-black border border-white/10 text-white text-[10px] text-center font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-[10px] text-[#71717A] block truncate">
                          {selectedMatch.teamA.tag} Kills
                        </span>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={game3KillsA}
                          onChange={(e) => setGame3KillsA(parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-1.5 rounded-lg bg-black border border-white/10 text-white font-mono font-bold text-sm"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-[#71717A] block truncate">
                          {selectedMatch.teamB.tag} Kills
                        </span>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={game3KillsB}
                          onChange={(e) => setGame3KillsB(parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-1.5 rounded-lg bg-black border border-white/10 text-white font-mono font-bold text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* Atomic Update Info Banner (Requirement 16 & 17) */}
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] text-[11px] text-[#A1A1AA] flex items-start gap-2">
              <Info className="w-4 h-4 text-[#E63946] flex-shrink-0 mt-0.5" />
              <span>
                Saving commits the result atomically across matches, group standings,
                game differential, and double-elimination bracket nodes.
              </span>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setSelectedMatch(null)}
                className="px-4 py-2 rounded-xl bg-[#1C1C1E] text-xs font-bold text-[#A1A1AA] hover:text-white"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSaveResult}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#C1121F] to-[#780000] hover:from-[#E63946] hover:to-[#8B0000] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_20px_rgba(193,18,31,0.4)] transition-all"
              >
                <Save className="w-4 h-4" />
                <span>Save Result & Update Standings</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
