import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Play } from 'lucide-react';
import { ArrowButton } from '@/components/ui/ArrowButton';
import { CornerBrackets } from '@/components/ui/CornerBrackets';
import { NavigationItemKey } from '@/types';
import { cn } from '@/lib/utils';

/**
 * Optional character art. Drop a transparent PNG at public/heroes/hero-1.png
 * (e.g. an MLBB hero render you have the rights to use) and it replaces the
 * W emblem in the hero automatically. If the file is missing the emblem shows.
 */
const HERO_ART_URL = '/heroes/hero-1.png';

export interface HomeHeroProps {
  title: string;
  kicker: string;
  description: string;
  announcement?: string;
  isRegOpen: boolean;
  teamLimit: number;
  approvedCount: number;
  totalMatches: number;
  currentStage: number; // 1..4
  onNavigate: (tab: NavigationItemKey) => void;
  onViewTournament: () => void;
  /** Text for the secondary hero link */
  exploreLabel?: string;
  /** Whether any match has been published (changes the closed-registration CTA) */
  hasStarted?: boolean;
  onTriggerSplash?: () => void;
}

const STAGES = ['REGISTRATION', 'GROUP STAGE', 'KNOCKOUTS', 'FINAL FOUR'];

// Floating debris around the emblem: [left%, top%, size px, rotation, colour, duration s, delay s]
const SHARDS: Array<[number, number, number, number, string, number, number]> = [
  [18, 14, 46, 18, '#E11D2E', 7, 0],
  [22, 40, 22, -30, '#0A0A0A', 6, 1.2],
  [30, 78, 34, 40, '#111111', 8, 0.4],
  [72, 10, 18, 60, '#FF3B4A', 6.5, 0.8],
  [88, 38, 30, -12, '#0B0B0B', 7.5, 0.2],
  [80, 74, 52, 25, '#141414', 9, 1.6],
  [56, 88, 20, -45, '#E11D2E', 6, 2.1],
  [44, 6, 14, 10, '#FFFFFF', 5.5, 1],
  [94, 60, 16, 70, '#E11D2E', 6.8, 0.5],
  [26, 62, 12, 15, '#FF3B4A', 5.8, 1.9],
];

const Shard: React.FC<{ s: (typeof SHARDS)[number] }> = ({ s }) => {
  const [left, top, size, rot, color, dur, delay] = s;
  return (
    <span
      aria-hidden="true"
      className="absolute animate-wow-float"
      style={
        {
          left: `${left}%`,
          top: `${top}%`,
          width: size,
          height: size * 0.8,
          background: color,
          clipPath: 'polygon(50% 0, 100% 70%, 20% 100%)',
          '--r': `${rot}deg`,
          '--d': `${dur}s`,
          '--delay': `${delay}s`,
          boxShadow: '0 0 20px rgba(0,0,0,0.6)',
        } as React.CSSProperties
      }
    />
  );
};

/** Small "+" crosshair marks like a HUD frame */
const Cross: React.FC<{ className?: string }> = ({ className }) => (
  <span aria-hidden="true" className={cn('absolute w-3 h-3 pointer-events-none', className)}>
    <span className="absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-white/25" />
    <span className="absolute top-1/2 left-0 right-0 h-px -translate-y-1/2 bg-white/25" />
  </span>
);

export const HomeHero: React.FC<HomeHeroProps> = ({
  title,
  kicker,
  description,
  announcement,
  isRegOpen,
  teamLimit,
  approvedCount,
  totalMatches,
  currentStage,
  onNavigate,
  onViewTournament,
  exploreLabel = 'EXPLORE THE FORMAT',
  hasStarted = false,
  onTriggerSplash,
}) => {
  const [hasHeroArt, setHasHeroArt] = useState(true);

  const [line1, line2] = useMemo(() => {
    const words = (title || 'WHISPERS OF WAR').trim().split(/\s+/);
    if (words.length === 1) return [words[0], ''];
    return [words[0], words.slice(1).join(' ')];
  }, [title]);

  return (
    <section id="hero-section" className="relative overflow-hidden bg-[#050505] bg-grain isolate">
      {/* ========== Visual layer (red slab + emblem / character) ========== */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-[440px] sm:h-[520px] lg:h-auto lg:inset-y-0 lg:left-auto lg:right-0 lg:w-[60%] -z-10"
      >
        {/* Main red slab */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#F0283A] via-[#C1121F] to-[#5E0A12]"
          style={{ clipPath: 'polygon(46% 0, 100% 0, 100% 100%, 8% 100%)' }}
        />
        {/* Darker inner stripes for depth */}
        <div
          className="absolute inset-0 bg-black/30"
          style={{ clipPath: 'polygon(78% 0, 88% 0, 52% 100%, 42% 100%)' }}
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#7F0E18] to-[#2A0306] opacity-80"
          style={{ clipPath: 'polygon(100% 18%, 100% 100%, 62% 100%)' }}
        />
        {/* Thin bright edge line */}
        <div
          className="absolute inset-0 bg-[#FF4D5A]/70"
          style={{ clipPath: 'polygon(46% 0, 46.6% 0, 8.6% 100%, 8% 100%)' }}
        />

        {/* Dark halo so the emblem / hero separates from the red */}
        <div className="absolute left-[30%] top-[12%] w-[60%] h-[76%] rounded-full bg-black/55 blur-[70px]" />

        {/* Floating debris */}
        <div className="absolute inset-0">
          {SHARDS.map((s, i) => (
            <Shard key={i} s={s} />
          ))}
        </div>

        {/* Character art if provided, otherwise the W emblem */}
        <div className="absolute inset-0 flex items-start lg:items-center justify-end lg:justify-center pr-6 sm:pr-12 lg:pr-0 lg:pl-[18%] pt-6 sm:pt-8 lg:pt-0">
          {hasHeroArt ? (
            <img
              src={HERO_ART_URL}
              alt=""
              onError={() => setHasHeroArt(false)}
              className="relative h-[92%] w-auto max-w-none object-contain drop-shadow-[0_30px_60px_rgba(0,0,0,0.85)]"
            />
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
              className="relative h-[58%] sm:h-[66%] lg:h-[74%]"
            >
              <img
                src="/assets/brand/wow-mark.png"
                alt=""
                className="h-full w-auto animate-wow-mark [filter:drop-shadow(0_35px_45px_rgba(0,0,0,0.9))_drop-shadow(0_0_40px_rgba(255,59,74,0.35))_saturate(1.15)_brightness(1.08)]"
              />
            </motion.div>
          )}
        </div>

        {/* Fades: into the page bottom, and into the black text side */}
        <div className="absolute inset-x-0 bottom-0 h-48 lg:h-56 bg-gradient-to-t from-[#050505] via-[#050505]/70 to-transparent" />
        <div className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-[#050505] to-transparent lg:hidden" />
      </div>

      {/* Tech frame marks */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 hidden lg:block">
        <Cross className="left-10 top-10" />
        <Cross className="left-[38%] top-10" />
        <Cross className="left-10 bottom-[230px]" />
        <div className="absolute left-10 top-[2.9rem] w-[34%] h-px bg-gradient-to-r from-white/15 to-transparent" />
      </div>

      {/* ========== Content ========== */}
      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="relative flex flex-col justify-center min-h-0 lg:min-h-[600px] xl:min-h-[640px] pt-[300px] sm:pt-[360px] lg:pt-10 pb-10 lg:pb-12">
          {/* Stage indicator (right edge, desktop) */}
          <div className="hidden lg:flex absolute right-0 top-1/2 -translate-y-1/2 flex-col items-end gap-3 z-10">
            <span className="w-px h-14 bg-gradient-to-b from-transparent to-white/40 mr-[11px]" />
            {STAGES.map((label, i) => {
              const n = i + 1;
              const active = n === currentStage;
              return (
                <div key={label} className="group flex items-center gap-3">
                  <span
                    className={cn(
                      'font-tech text-[10px] font-semibold tracking-[0.25em] uppercase transition-opacity',
                      active ? 'text-white opacity-100' : 'text-white/50 opacity-0 group-hover:opacity-100'
                    )}
                  >
                    {label}
                  </span>
                  <span
                    className={cn(
                      'font-impact text-2xl leading-none tabular-nums',
                      active ? 'text-white' : n < currentStage ? 'text-white/45' : 'text-black/45'
                    )}
                  >
                    {String(n).padStart(2, '0')}
                  </span>
                </div>
              );
            })}
            <span className="w-px h-14 bg-gradient-to-t from-transparent to-white/40 mr-[11px]" />
          </div>

          <div className="relative z-10 max-w-[760px]">
            {/* Status line */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-6"
            >
              <span className="inline-flex items-center gap-2 bg-black/60 border border-white/10 px-3 py-1.5 font-tech text-[10px] sm:text-[11px] font-bold tracking-[0.22em] uppercase text-white">
                <span className={cn('w-1.5 h-1.5 rounded-full', isRegOpen ? 'bg-[#22C55E] animate-pulse' : 'bg-[#E63946]')} />
                {isRegOpen ? 'REGISTRATION OPEN' : 'REGISTRATION CLOSED'}
              </span>
              {announcement && (
                <span className="font-tech text-[10px] sm:text-[11px] font-semibold tracking-[0.2em] uppercase text-[#8A8A93] max-w-md">
                  {announcement}
                </span>
              )}
            </motion.div>

            {/* Kicker */}
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="flex items-center gap-4 mb-3 sm:mb-4"
            >
              <span className="font-tech text-sm sm:text-lg xl:text-xl font-bold tracking-[0.2em] uppercase text-[#E63946]">
                {kicker}
              </span>
              <span className="hidden sm:block h-[2px] w-20 bg-[#E63946]" />
            </motion.div>

            {/* Headline */}
            <h1 className="font-impact uppercase text-[#F4F4F5] leading-[0.86] text-[4.4rem] sm:text-[7rem] lg:text-[8.25rem] xl:text-[9.5rem] drop-shadow-[0_10px_40px_rgba(0,0,0,0.6)]">
              <motion.span
                className="block"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
              >
                {line1}
              </motion.span>
              {line2 && (
                <motion.span
                  className="relative inline-block"
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                >
                  {line2}
                  {/* Shatter fragments trailing off the last letter */}
                  <span aria-hidden="true" className="absolute left-full top-[18%] w-[0.9em] h-[0.7em] pointer-events-none">
                    {[
                      [6, 10, 0.16, 20],
                      [30, 0, 0.1, -25],
                      [48, 34, 0.12, 40],
                      [18, 52, 0.08, 10],
                      [64, 14, 0.07, 65],
                      [80, 46, 0.06, -15],
                      [40, 70, 0.09, 30],
                    ].map(([l, t, s, r], i) => (
                      <span
                        key={i}
                        className="absolute bg-[#F4F4F5] animate-wow-float"
                        style={
                          {
                            left: `${l}%`,
                            top: `${t}%`,
                            width: `${s}em`,
                            height: `${s * 0.8}em`,
                            clipPath: 'polygon(50% 0, 100% 75%, 10% 100%)',
                            '--r': `${r}deg`,
                            '--d': `${5 + i * 0.6}s`,
                            '--delay': `${i * 0.3}s`,
                            opacity: 1 - i * 0.1,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </span>
                </motion.span>
              )}
            </h1>

            {/* Description */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="mt-5 sm:mt-7 max-w-md font-tech text-[13px] sm:text-[15px] font-medium uppercase tracking-[0.12em] leading-[1.7] text-[#B4B4BC]"
            >
              {description}
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.45 }}
              className="mt-7 sm:mt-9 flex flex-wrap items-center gap-x-6 gap-y-4"
            >
              {isRegOpen ? (
                <ArrowButton size="lg" onClick={() => onNavigate('REGISTER')}>
                  REGISTER YOUR TEAM
                </ArrowButton>
              ) : (
                <ArrowButton size="lg" onClick={() => onNavigate(hasStarted ? 'MATCHES' : 'TEAMS')}>
                  {hasStarted ? 'VIEW MATCHES' : 'VIEW TEAMS'}
                </ArrowButton>
              )}
              <button
                type="button"
                onClick={onViewTournament}
                className="group inline-flex items-center gap-2 font-tech text-xs font-bold tracking-[0.22em] uppercase text-white/80 hover:text-white transition-colors"
              >
                <span className="border-b border-white/30 group-hover:border-[#E63946] pb-1 transition-colors">
                  {exploreLabel}
                </span>
              </button>
              {onTriggerSplash && (
                <button
                  type="button"
                  onClick={onTriggerSplash}
                  className="inline-flex items-center gap-1.5 font-tech text-[10px] font-semibold tracking-[0.22em] uppercase text-[#5F5F68] hover:text-white transition-colors"
                >
                  <Play className="w-3 h-3" /> REPLAY INTRO
                </button>
              )}
            </motion.div>
          </div>
        </div>

        {/* ========== Bottom info strip ========== */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.55 }}
          className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.15fr_1fr_1.25fr_1.15fr] border border-white/[0.09] bg-[#070707]/85 backdrop-blur-md mb-6 lg:mb-10"
        >
          {/* 1. Brand visual tile */}
          <div className="relative min-h-[150px] overflow-hidden border-b sm:border-r lg:border-b-0 border-white/[0.09] bg-[radial-gradient(ellipse_at_70%_30%,rgba(225,29,46,0.45),transparent_60%),linear-gradient(135deg,#1A0306,#060606)]">
            <div className="absolute inset-0 bg-tech-grid opacity-60" />
            <img
              src="/assets/brand/wow-mark.png"
              alt=""
              aria-hidden="true"
              className="absolute -right-4 -bottom-6 h-[140%] w-auto opacity-25 rotate-[8deg]"
            />
            <img
              src="/assets/brand/wow-wordmark.png"
              alt="Whispers of War"
              className="relative h-full max-h-[150px] w-auto mx-auto p-5 object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]"
            />
          </div>

          {/* 2. Mission */}
          <div className="relative p-6 sm:p-7 border-b lg:border-b-0 lg:border-r border-white/[0.09]">
            <CornerBrackets inset={12} size={12} colorClass="border-[#E63946]/80" />
            <p className="font-tech text-[10px] font-bold tracking-[0.25em] uppercase text-[#E63946]">THE MISSION</p>
            <p className="mt-3 font-tech text-xl sm:text-[22px] font-bold uppercase leading-tight text-white tracking-wide">
              COMPETE. CONQUER.
              <br />
              CLAIM THE CROWN.
            </p>
          </div>

          {/* 3. Stats */}
          <div className="relative p-6 sm:p-7 grid grid-cols-2 border-b sm:border-b-0 sm:border-r border-white/[0.09]">
            <div className="pr-4 border-r border-white/[0.09]">
              <p className="font-tech text-[10px] font-bold tracking-[0.25em] uppercase text-[#E63946]">SQUADS</p>
              <p className="mt-2 font-impact text-5xl leading-none text-white tabular-nums">
                {approvedCount}
                <span className="text-2xl text-white/40">/{teamLimit}</span>
              </p>
              <p className="mt-2 font-tech text-[11px] text-[#8A8A93] tracking-wide">Approved teams</p>
            </div>
            <div className="pl-5">
              <p className="font-tech text-[10px] font-bold tracking-[0.25em] uppercase text-[#E63946]">MATCHES</p>
              <p className="mt-2 font-impact text-5xl leading-none text-white tabular-nums">
                {totalMatches}
              </p>
              <p className="mt-2 font-tech text-[11px] text-[#8A8A93] tracking-wide">To the Grand Final</p>
            </div>
          </div>

          {/* 4. CTA tile */}
          <button
            type="button"
            onClick={() => onNavigate(isRegOpen ? 'REGISTER' : hasStarted ? 'MATCHES' : 'TEAMS')}
            className="group relative p-6 sm:p-7 text-left hover:bg-[#E11D2E]/[0.08] transition-colors"
          >
            <CornerBrackets inset={12} size={12} corners={['tl', 'br']} colorClass="border-white/30" />
            <p className="font-tech text-[10px] font-bold tracking-[0.25em] uppercase text-[#E63946]">
              {isRegOpen ? 'REGISTRATION' : 'TOURNAMENT'}
            </p>
            <p className="mt-3 pr-14 font-tech text-xl sm:text-[22px] font-bold uppercase leading-tight text-white tracking-wide">
              {isRegOpen ? 'JOIN THE BATTLE FOR GLORY' : hasStarted ? 'FOLLOW EVERY MATCH LIVE' : 'MEET THE COMPETING SQUADS'}
            </p>
            <span className="absolute right-6 bottom-6 w-11 h-11 border border-white/40 flex items-center justify-center group-hover:border-[#E63946] group-hover:bg-[#E63946] transition-all">
              <ArrowUpRight className="w-5 h-5 text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </button>
        </motion.div>
      </div>
    </section>
  );
};
