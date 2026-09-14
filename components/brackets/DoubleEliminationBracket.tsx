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
} from 'lucide-react';
import { BracketMatch } from '@/types/bracket';
import { useDoubleEliminationBracket } from '@/lib/tournament/bracketStore';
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

  const [selectedMatch, setSelectedMatch] = useState<BracketMatch | null>(null);
  const [isScoreModalOpen, setIsScoreModalOpen] = useState<boolean>(false);
  const [showSimControls, setShowSimControls] = useState<boolean>(true);

  const m1 = bracket.allMatches['UB-M1'];
  const m2 = bracket.allMatches['UB-M2'];
  const m3 = bracket.allMatches['UB-M3'];
  const m4 = bracket.allMatches['LB-M4'];
  const m5 = bracket.allMatches['LB-M5'];
  const m6 = bracket.allMatches['GF-M6'];

  const handleOpenScoreModal = (match: BracketMatch) => {
    setSelectedMatch(match);
    setIsScoreModalOpen(true);
  };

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

  return (
    <div className={cn('w-full flex flex-col gap-6', className)}>
      {/* Top Controls & Simulation Test Bar */}
      <div className="w-full p-4 rounded-2xl bg-[#0C0C0C] border border-white/[0.08] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#C1121F]/20 border border-[#E63946]/30 flex items-center justify-center text-[#E63946] shrink-0">
            <Swords className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-white font-display font-bold text-sm tracking-wide uppercase">
                Whispers of War Playoff Bracket
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#C1121F]/20 border border-[#E63946]/40 text-[#E63946] text-[10px] font-extrabold uppercase">
                DOUBLE ELIMINATION
              </span>
            </div>
            <p className="text-[#A1A1AA] text-xs">
              Final Four battle for the championship. Losers from Upper Bracket receive a second chance in the Lower Bracket.
            </p>
          </div>
        </div>

        {/* Quick Test & Referee Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Seed Mode Toggle */}
          <div className="flex items-center rounded-xl bg-black/50 border border-white/[0.08] p-1 text-xs">
            <button
              type="button"
              onClick={() => setSeedMode('SHOWCASE')}
              className={cn(
                'px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all',
                seedMode === 'SHOWCASE'
                  ? 'bg-[#C1121F] text-white shadow-sm'
                  : 'text-[#A1A1AA] hover:text-white'
              )}
              title="Crimson Shogunate, Titan Vanguard, Oblivion eSports, BADASS"
            >
              Prompt Showcase
            </button>
            <button
              type="button"
              onClick={() => setSeedMode('LIVE_GROUPS')}
              className={cn(
                'px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all',
                seedMode === 'LIVE_GROUPS'
                  ? 'bg-[#C1121F] text-white shadow-sm'
                  : 'text-[#A1A1AA] hover:text-white'
              )}
              title="Auto-synchronized from Live Group Standings leaders"
            >
              Live Group Leaders
            </button>
          </div>

          {/* Test Scenario Buttons */}
          <button
            type="button"
            onClick={() => loadScenario('PROMPT_EXAMPLE')}
            className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-[#E4E4E7] hover:text-white transition-all inline-flex items-center gap-1.5"
            title="Sets Match 1: Crimson Shogunate beats BADASS 2-0 with loser drop"
          >
            <Flame className="w-3.5 h-3.5 text-[#E63946]" />
            <span>Test 2-0 Drop</span>
          </button>

          <button
            type="button"
            onClick={() => loadScenario('FULL_TOURNAMENT')}
            className="px-3 py-1.5 rounded-xl bg-[#C1121F]/20 hover:bg-[#C1121F]/30 border border-[#C1121F]/40 text-xs font-bold text-white transition-all inline-flex items-center gap-1.5"
            title="Simulates all matches through Grand Final"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Simulate All</span>
          </button>

          <button
            type="button"
            onClick={resetBracket}
            className="p-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[#A1A1AA] hover:text-white transition-all"
            title="Reset bracket back to unplayed state"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Bracket Canvas with Horizontal Scroll Container */}
      <div className="w-full rounded-2xl bg-[#070707] border border-white/[0.08] p-4 sm:p-7 overflow-x-auto shadow-[0_15px_50px_rgba(0,0,0,0.8)]">
        {/* Enforce min-width so bracket cards remain perfectly proportioned and never cramp */}
        <div className="min-w-[1080px] flex flex-col gap-10">

          {/* ======================================================== */}
          {/* 1. UPPER BRACKET SECTION                                */}
          {/* ======================================================== */}
          <div className="flex flex-col gap-4">
            {/* Section Header & Round Labels */}
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E63946] shadow-[0_0_8px_rgba(230,57,70,0.8)]" />
                <h3 className="font-display text-sm sm:text-base font-black tracking-widest text-white uppercase">
                  UPPER BRACKET
                </h3>
              </div>
              <span className="text-xs text-[#A1A1AA] font-semibold">
                Winners advance to Grand Final • Losers drop to Lower Bracket
              </span>
            </div>

            {/* Upper Bracket Columns Flow */}
            <div className="flex items-center gap-4 py-2">
              {/* Column 1: Round 1 (Semifinals) */}
              <div className="flex flex-col gap-8 w-[285px] shrink-0">
                {/* Round Label */}
                <div className="text-center pb-2 border-b border-white/[0.06]">
                  <span className="text-[11px] font-black tracking-wider uppercase text-white block">
                    ROUND 1 • SEMIFINALS
                  </span>
                  <span className="text-[10px] text-[#71717A]">
                    OCT 01, 2026 • BO3
                  </span>
                </div>

                {/* Match 01 */}
                <BracketMatchCard
                  match={m1}
                  onOpenScoreModal={handleOpenScoreModal}
                />

                {/* Match 02 */}
                <BracketMatchCard
                  match={m2}
                  onOpenScoreModal={handleOpenScoreModal}
                />
              </div>

              {/* Fork Connector Bridge between Semis and Upper Final */}
              <ForkBridge
                isTopActive={isM1Complete}
                isBottomActive={isM2Complete}
                isOutputActive={isM1Complete && isM2Complete}
                height={370}
              />

              {/* Column 2: Upper Final */}
              <div className="flex flex-col gap-4 w-[285px] shrink-0 my-auto">
                <div className="text-center pb-2 border-b border-white/[0.06]">
                  <span className="text-[11px] font-black tracking-wider uppercase text-white block">
                    UPPER FINAL
                  </span>
                  <span className="text-[10px] text-[#71717A]">
                    OCT 02, 2026 • BO3
                  </span>
                </div>

                <BracketMatchCard
                  match={m3}
                  onOpenScoreModal={handleOpenScoreModal}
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
              <span className="bg-[#070707] px-4 text-xs font-bold uppercase tracking-[0.2em] text-[#71717A] flex items-center gap-2">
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
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                <h3 className="font-display text-sm sm:text-base font-black tracking-widest text-white uppercase">
                  LOWER BRACKET
                </h3>
              </div>
              <span className="text-xs text-[#A1A1AA] font-semibold">
                Single match elimination • Losers are permanently knocked out
              </span>
            </div>

            {/* Lower Bracket Columns Flow */}
            <div className="flex items-center gap-4 py-2">
              {/* Column 1: Lower Round 1 (Lower Semifinal) */}
              <div className="flex flex-col gap-4 w-[285px] shrink-0">
                <div className="text-center pb-2 border-b border-white/[0.06]">
                  <span className="text-[11px] font-black tracking-wider uppercase text-white block">
                    LOWER ROUND 1
                  </span>
                  <span className="text-[10px] text-[#71717A]">
                    OCT 02, 2026 • BO3 • LOSER 4TH PLACE
                  </span>
                </div>

                <BracketMatchCard
                  match={m4}
                  onOpenScoreModal={handleOpenScoreModal}
                />

                <div className="p-2 rounded bg-black/40 border border-white/[0.04] text-center text-[10px] text-[#71717A]">
                  Loser of Match 01 vs Loser of Match 02
                </div>
              </div>

              {/* Straight Bridge to Lower Final */}
              <StraightBridge
                isActive={isM4Complete}
                width={48}
              />

              {/* Column 2: Lower Final */}
              <div className="flex flex-col gap-4 w-[285px] shrink-0">
                <div className="text-center pb-2 border-b border-white/[0.06]">
                  <span className="text-[11px] font-black tracking-wider uppercase text-white block">
                    LOWER FINAL
                  </span>
                  <span className="text-[10px] text-[#71717A]">
                    OCT 03, 2026 • BO3 • LOSER 3RD PLACE
                  </span>
                </div>

                <BracketMatchCard
                  match={m5}
                  onOpenScoreModal={handleOpenScoreModal}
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
              onOpenScoreModal={handleOpenScoreModal}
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

      {/* Official Referee Modal */}
      <BracketScoreModal
        match={selectedMatch}
        isOpen={isScoreModalOpen}
        onClose={handleCloseScoreModal}
        onSaveResult={updateMatchScore}
        onSaveSchedule={updateMatchSchedule}
      />
    </div>
  );
};
