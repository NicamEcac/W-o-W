/**
 * WHISPERS OF WAR — PROFESSIONAL DOUBLE ELIMINATION BRACKET (Part 5)
 * Features:
 * - Upper Bracket, Lower Bracket, and Grand Final
 * - Clean horizontal spacing, consistent card dimensions, clear round columns
 * - Aligned SVG connector paths
 * - Winner progression & Loser drop-downs into lower bracket
 * - Visual elimination with 35-45% opacity fade on losing squads
 * - Live update on score change with responsive horizontal scroll canvas
 * - Referee score simulation controls for instant testing (2-0, 2-1, walkover)
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy,
  Swords,
  ShieldAlert,
  Flame,
  RotateCcw,
  Sparkles,
  Layers,
  Award,
  ChevronRight,
  Info,
  Sliders,
  CheckCircle2,
  Crown,
  Clock,
} from 'lucide-react';
import { BracketMatch } from '@/types/bracket';
import { useDoubleEliminationBracket } from '@/lib/tournament/bracketStore';
import { useAdminStore } from '@/lib/admin/adminStore';
import { BracketMatchCard } from './BracketMatchCard';
import { GrandFinalCard } from './GrandFinalCard';
import { BracketScoreModal } from './BracketScoreModal';
import { ForkBridge, StraightBridge, DropDownBridge } from './BracketConnectorBridge';
import { cn } from '@/lib/utils';

export interface DoubleEliminationBracketProps {
  className?: string;
}

export const DoubleEliminationBracket: React.FC<DoubleEliminationBracketProps> = ({
  className,
}) => {
  const {
    bracket,
    seedMode,
    setSeedMode,
    updateMatchScore,
    updateMatchSchedule,
    resetBracket,
    loadScenario,
  } = useDoubleEliminationBracket();

  const { role, saveMatchResult, publishMatch } = useAdminStore();
  const isAdmin = Boolean(role === 'SUPER_ADMIN' || role === 'MATCH_ADMIN');

  const [selectedMatch, setSelectedMatch] = useState<BracketMatch | null>(null);
  const [isScoreModalOpen, setIsScoreModalOpen] = useState<boolean>(false);
  const [showSimControls, setShowSimControls] = useState<boolean>(true);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState<boolean>(false);
  const [resetConfirmStep, setResetConfirmStep] = useState<1 | 2>(1);

  const handlePublishBracketMatch = async (matchId: string) => {
    if (!isAdmin) return;
    await publishMatch(matchId);
  };

  const onPublishMatch = isAdmin ? handlePublishBracketMatch : undefined;

  const handleSaveResultWithNotification = (
    matchId: string,
    scoreA: number,
    scoreB: number,
    status: any,
    isWalkover?: boolean,
    walkoverWinnerId?: string
  ) => {
    updateMatchScore(matchId, scoreA, scoreB, status, isWalkover, walkoverWinnerId);
    const winA = isWalkover ? walkoverWinnerId === selectedMatch?.teamA.teamId : scoreA > scoreB;
    const winnerId = walkoverWinnerId || (winA ? selectedMatch?.teamA.teamId : selectedMatch?.teamB.teamId);
    saveMatchResult(matchId, scoreA, scoreB, isWalkover, winnerId);
  };

  const m1 = bracket.allMatches['UB-M1'];
  const m2 = bracket.allMatches['UB-M2'];
  const m3 = bracket.allMatches['UB-M3'];
  const m4 = bracket.allMatches['LB-M4'];
  const m5 = bracket.allMatches['LB-M5'];
  const m6 = bracket.allMatches['GF-M6'];

  const handleOpenScoreModal = (match: BracketMatch) => {
    if (!isAdmin) return;
    setSelectedMatch(match);
    setIsScoreModalOpen(true);
  };

  const openScoreModal = isAdmin ? handleOpenScoreModal : undefined;

  const handleCloseScoreModal = () => {
    setIsScoreModalOpen(false);
    setSelectedMatch(null);
  };

  // Progression connector active state calculations
  const isM1Complete = m1?.status === 'COMPLETED' || m1?.status === 'WALKOVER';
  const isM2Complete = m2?.status === 'COMPLETED' || m2?.status === 'WALKOVER';
  const isM3Complete = m3?.status === 'COMPLETED' || m3?.status === 'WALKOVER';
  const isM4Complete = m4?.status === 'COMPLETED' || m4?.status === 'WALKOVER';
  const isM5Complete = m5?.status === 'COMPLETED' || m5?.status === 'WALKOVER';
  const isM6Complete = m6?.status === 'COMPLETED' || m6?.status === 'WALKOVER';

  // Check if at least one Double Elimination playoff match is published
  const hasPublishedDoubleElim = Object.values(bracket.allMatches).some(
    (m) => m && m.id !== 'GF-M6' && m.isPublished === true
  );

  return (
    <div className={cn('w-full flex flex-col gap-6', className)}>
      {/* Quick Test & Referee Actions (Restricted to Admins Only) */}
      {isAdmin && (
        <div className="w-full p-3 bg-black/70 border border-white/[0.08] border-l-2 border-l-[#E11D2E] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#A1A1AA]">
            <Swords className="w-4 h-4 text-[#E63946]" />
            <span className="uppercase tracking-wider">Playoff Admin Controls:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Test-scenario and showcase-seed buttons removed: they wrote fake results into the live shared bracket. */}

            <button
              type="button"
              onClick={() => {
                setResetConfirmStep(1);
                setShowResetConfirmModal(true);
              }}
              className="p-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[#A1A1AA] hover:text-white transition-all cursor-pointer"
              title="Reset bracket back to unplayed state"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Tournament Rule Visual Notice */}
      <div className="w-full p-4 bg-gradient-to-r from-[#2A0609] via-[#0E0E0E] to-[#0A0A0A] border border-[#E11D2E]/40 border-l-2 border-l-[#E11D2E]">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#C1121F]/20 border border-[#E63946]/40 flex items-center justify-center text-[#E63946] shrink-0">
            <Crown className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono font-black text-[#E63946] uppercase tracking-wider">
                TOURNAMENT RULE
              </span>
              <span className="px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] text-[10px] font-bold">
                TOP SEED ADVANTAGE
              </span>
            </div>
            <p className="text-xs sm:text-sm text-white font-bold mt-0.5">
              The Top Seed chooses which opponent they will face before UB-01 begins.
            </p>
            <p className="text-[11px] text-[#A1A1AA] mt-0.5">
              Highest Overall Points Team chooses their Upper Bracket opponent before the Double Elimination begins.
            </p>
          </div>
        </div>
      </div>

      {/* Main Bracket Canvas with Horizontal Scroll Container */}
      {!isAdmin && !hasPublishedDoubleElim ? (
        <div className="w-full p-12 rounded-2xl bg-[#090909] border border-white/[0.08] text-center flex flex-col items-center justify-center gap-3">
          <Clock className="w-10 h-10 text-amber-400/80 mb-1" />
          <h3 className="font-impact text-3xl uppercase tracking-wide text-white">
            Double Elimination Playoff Bracket Awaiting Publication
          </h3>
          <p className="text-xs text-[#A1A1AA] max-w-lg leading-relaxed">
            Double elimination fixtures (UB-01 to UB Final, LB-01 to Lower Final) have not been published yet. Pairings and official broadcast schedule will appear here once the Top Seed Choice is completed and tournament officials publish the matches.
          </p>
        </div>
      ) : (
      <div className="relative w-full bg-[#060606] bg-tech-grid border border-white/[0.08] p-4 sm:p-7 overflow-x-auto">
        {/* Enforce min-width so bracket cards remain perfectly proportioned and never cramp */}
        <div className="min-w-[1080px] flex flex-col gap-10">

          {/* ======================================================== */}
          {/* 1. UPPER BRACKET SECTION                                */}
          {/* ======================================================== */}
          <div className="flex flex-col gap-4">
            {/* Section Header & Round Labels */}
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-7 bg-[#E11D2E] skew-x-[-14deg]" />
                <h3 className="font-impact text-3xl sm:text-4xl tracking-wide text-white uppercase leading-none">
                  UPPER BRACKET
                </h3>
              </div>
              <span className="text-xs text-[#A1A1AA] font-semibold">
                Winners advance to Grand Final • Losers drop to Lower Bracket
              </span>
            </div>

            {/* Upper Bracket Columns Flow */}
            <div className="flex items-center gap-4 py-2">
              {/* Column 1: Upper Bracket Opening (UB-01 & UB-02) */}
              <div className="flex flex-col gap-8 w-[285px] shrink-0">
                {/* Round Label */}
                <div className="text-left pb-2 border-b border-white/[0.08]">
                  <span className="font-tech text-[11px] font-bold tracking-[0.24em] uppercase text-[#E63946] block">
                    UPPER BRACKET (UB-01 & UB-02)
                  </span>
                  <span className="text-[10px] text-[#71717A]">
                    OCT 01, 2026 • BO3
                  </span>
                </div>

                {/* Match 01 */}
                <BracketMatchCard
                  match={m1}
                  onOpenScoreModal={openScoreModal}
                  onPublishMatch={onPublishMatch}
                />

                {/* Match 02 */}
                <BracketMatchCard
                  match={m2}
                  onOpenScoreModal={openScoreModal}
                  onPublishMatch={onPublishMatch}
                />
              </div>

              {/* Fork Connector Bridge between Upper Opening and Upper Final */}
              <ForkBridge
                isTopActive={isM1Complete}
                isBottomActive={isM2Complete}
                isOutputActive={isM1Complete && isM2Complete}
                height={370}
              />

              {/* Column 2: Upper Final */}
              <div className="flex flex-col gap-4 w-[285px] shrink-0 my-auto">
                <div className="text-left pb-2 border-b border-white/[0.08]">
                  <span className="font-tech text-[11px] font-bold tracking-[0.24em] uppercase text-[#E63946] block">
                    UB FINAL
                  </span>
                  <span className="text-[10px] text-[#71717A]">
                    OCT 02, 2026 • BO3
                  </span>
                </div>

                <BracketMatchCard
                  match={m3}
                  onOpenScoreModal={openScoreModal}
                  onPublishMatch={onPublishMatch}
                />

                <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04] text-center">
                  <span className="text-[10px] text-[#A1A1AA] block leading-tight">
                    Winner advances to <strong className="text-white">Grand Final</strong>
                  </span>
                  <span className="text-[10px] text-[#E63946] block pt-0.5 leading-tight">
                    Loser drops to Lower Final
                  </span>
                </div>
              </div>

              {/* Straight Connector into Grand Final */}
              <StraightBridge
                isActive={isM3Complete}
                width={56}
              />

              {/* Column 3: Grand Final Teaser / Indicator */}
              <div className="flex-1 pl-4 flex flex-col justify-center">
                <div className="p-4 rounded-xl bg-[#12080A] border border-[#C1121F]/30 max-w-sm">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-400 mb-1 uppercase">
                    <Trophy className="w-4 h-4" />
                    <span>Grand Final Qualifier</span>
                  </div>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    {m3.winner?.isDetermined ? (
                      <>
                        <strong className="text-white font-bold">{m3.winner.name}</strong> secured the Upper Bracket Championship slot in the Grand Final!
                      </>
                    ) : (
                      'The winner of Upper Final will advance directly to the Grand Final championship duel.'
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* SECTION DIVIDER (Rule 10: Subtle section divider)        */}
          {/* ======================================================== */}
          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/[0.08]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-[#060606] px-4 font-tech text-[11px] font-bold uppercase tracking-[0.28em] text-[#A1A1AA] flex items-center gap-2">
                <DropDownBridge isActive={isM1Complete || isM2Complete} />
              </span>
            </div>
          </div>

          {/* ======================================================== */}
          {/* 2. LOWER BRACKET SECTION                                */}
          {/* ======================================================== */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-7 bg-amber-400 skew-x-[-14deg]" />
                <h3 className="font-impact text-3xl sm:text-4xl tracking-wide text-white uppercase leading-none">
                  LOWER BRACKET
                </h3>
              </div>
              <span className="text-xs text-[#A1A1AA] font-semibold">
                Single match elimination • Losers are permanently knocked out
              </span>
            </div>

            {/* Lower Bracket Columns Flow */}
            <div className="flex items-center gap-4 py-2">
              {/* Column 1: Lower Bracket Opening (LB-01) */}
              <div className="flex flex-col gap-4 w-[285px] shrink-0">
                <div className="text-left pb-2 border-b border-white/[0.08]">
                  <span className="font-tech text-[11px] font-bold tracking-[0.24em] uppercase text-[#E63946] block">
                    LOWER BRACKET • LB-01
                  </span>
                  <span className="text-[10px] text-[#71717A]">
                    OCT 02, 2026 • BO3 • LOSER 4TH PLACE
                  </span>
                </div>

                <BracketMatchCard
                  match={m4}
                  onOpenScoreModal={openScoreModal}
                  onPublishMatch={onPublishMatch}
                />

                <div className="p-2 rounded bg-black/40 border border-white/[0.04] text-center text-[10px] text-[#71717A]">
                  Loser of UB-01 vs Loser of UB-02
                </div>
              </div>

              {/* Straight Bridge to Lower Final */}
              <StraightBridge
                isActive={isM4Complete}
                width={48}
              />

              {/* Column 2: Lower Final */}
              <div className="flex flex-col gap-4 w-[285px] shrink-0">
                <div className="text-left pb-2 border-b border-white/[0.08]">
                  <span className="font-tech text-[11px] font-bold tracking-[0.24em] uppercase text-[#E63946] block">
                    LB FINAL
                  </span>
                  <span className="text-[10px] text-[#71717A]">
                    OCT 03, 2026 • BO3 • LOSER 3RD PLACE
                  </span>
                </div>

                <BracketMatchCard
                  match={m5}
                  onOpenScoreModal={openScoreModal}
                  onPublishMatch={onPublishMatch}
                />

                <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04] text-center">
                  <span className="text-[10px] text-[#A1A1AA] block leading-tight">
                    Winner advances to <strong className="text-white">Grand Final</strong>
                  </span>
                  <span className="text-[10px] text-amber-400 block pt-0.5 leading-tight">
                    Loser finishes 3rd Place (Bronze)
                  </span>
                </div>
              </div>

              {/* Straight Bridge to Grand Final */}
              <StraightBridge
                isActive={isM5Complete}
                width={56}
              />

              {/* Column 3: Lower Bracket Finalist Note */}
              <div className="flex-1 pl-4 flex flex-col justify-center">
                <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06] max-w-sm">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#E4E4E7] mb-1 uppercase">
                    <Award className="w-4 h-4 text-amber-400" />
                    <span>Lower Bracket Survivor</span>
                  </div>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    {m5.winner?.isDetermined ? (
                      <>
                        <strong className="text-white font-bold">{m5.winner.name}</strong> fought through the elimination bracket and advances to the Grand Final!
                      </>
                    ) : (
                      'The team surviving the Lower Final enters the Grand Final for the championship.'
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* 3. GRAND FINAL SECTION (Rule 11: Visually emphasized)     */}
          {/* ======================================================== */}
          <div className="pt-6 border-t border-white/[0.08]">
            <div className="text-center mb-2">
              <span className="text-[11px] font-black tracking-[0.25em] text-[#E63946] uppercase block">
                THE PINNACLE OF COMPETITION
              </span>
              <h2 className="text-xl sm:text-2xl font-black font-display text-white tracking-wider uppercase">
                CHAMPIONSHIP MATCH
              </h2>
            </div>

            <GrandFinalCard
              match={m6}
              champion={bracket.champion}
              onOpenScoreModal={openScoreModal}
              onPublishMatch={onPublishMatch}
            />
          </div>

          {/* Final Tournament Standings Summary Podium */}
          {(isM6Complete || isM5Complete || isM4Complete) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-5 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] flex flex-col gap-3"
            >
              <div className="flex items-center gap-2 pb-2 border-b border-white/[0.06]">
                <Award className="w-4 h-4 text-amber-400" />
                <span className="font-display font-bold text-xs uppercase tracking-wider text-white">
                  Playoff Tournament Placements
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                {/* 1st Place */}
                <div className="p-3 rounded-xl bg-gradient-to-b from-amber-500/15 to-transparent border border-amber-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold text-amber-400 uppercase block">
                      1st Place (Champion)
                    </span>
                    <span className="font-display font-bold text-white text-sm">
                      {bracket.champion?.name || 'TBD'}
                    </span>
                  </div>
                  <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                </div>

                {/* 2nd Place */}
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold text-zinc-300 uppercase block">
                      2nd Place (Runner-up)
                    </span>
                    <span className="font-display font-bold text-white text-sm">
                      {bracket.runnerUp?.name || 'TBD'}
                    </span>
                  </div>
                  <Award className="w-5 h-5 text-zinc-400 shrink-0" />
                </div>

                {/* 3rd Place */}
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold text-amber-600 uppercase block">
                      3rd Place (Bronze)
                    </span>
                    <span className="font-display font-bold text-white text-sm">
                      {bracket.thirdPlace?.name || 'TBD'}
                    </span>
                  </div>
                  <Award className="w-5 h-5 text-amber-600 shrink-0" />
                </div>

                {/* 4th Place */}
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold text-[#71717A] uppercase block">
                      4th Place
                    </span>
                    <span className="font-display font-bold text-white text-sm">
                      {bracket.fourthPlace?.name || 'TBD'}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#71717A]">4TH</span>
                </div>
              </div>
            </motion.div>
          )}

        </div>
      </div>
      )}

      {/* Official Referee Modal - Only accessible to administrators */}
      {isAdmin && selectedMatch && (
        <BracketScoreModal
          match={selectedMatch}
          isOpen={isScoreModalOpen}
          onClose={handleCloseScoreModal}
          onSaveResult={handleSaveResultWithNotification}
          onSaveSchedule={updateMatchSchedule}
        />
      )}

      {/* =========================================================================
          RESET BRACKET CONFIRMATION MODAL (Asks Twice)
          ========================================================================= */}
      {isAdmin && showResetConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-red-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3">
              <div className="w-9 h-9 rounded-xl bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center">
                <RotateCcw className="w-4 h-4 text-red-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display">
                  {resetConfirmStep === 1 ? 'Reset Double Elimination Bracket?' : 'Final Confirmation: Reset Bracket'}
                </h3>
                <span className="text-[10px] text-[#A1A1AA]">
                  Step {resetConfirmStep} of 2 confirmation
                </span>
              </div>
            </div>

            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              {resetConfirmStep === 1
                ? 'Are you sure you want to reset the entire Double Elimination playoff bracket? All match results from UB-01 through Grand Final will be cleared back to unplayed defaults.'
                : 'FINAL WARNING: Are you ABSOLUTELY sure? All playoff match scores and champion crowning will be erased. Click Yes, Reset Bracket to proceed.'}
            </p>

            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowResetConfirmModal(false);
                  setResetConfirmStep(1);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>

              {resetConfirmStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setResetConfirmStep(2)}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  Continue to Step 2
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    resetBracket();
                    setShowResetConfirmModal(false);
                    setResetConfirmStep(1);
                  }}
                  className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-black uppercase tracking-wider shadow-[0_0_15px_rgba(220,38,38,0.7)] transition-all animate-pulse cursor-pointer"
                >
                  Yes, Reset Bracket Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
