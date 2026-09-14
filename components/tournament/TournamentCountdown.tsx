import React, { useState, useEffect } from 'react';
import { Clock, Calendar, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TOURNAMENT_CONFIG } from '@/lib/tournament';

export interface TournamentCountdownProps {
  targetDate?: string | Date | null;
  className?: string;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
  isValid: boolean;
}

export const TournamentCountdown: React.FC<TournamentCountdownProps> = ({
  targetDate = TOURNAMENT_CONFIG.dates.tournamentStart,
  className,
}) => {
  const calculateTimeRemaining = (): TimeRemaining => {
    if (!targetDate) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false, isValid: false };
    }

    const target = new Date(targetDate as string | Date).getTime();
    if (isNaN(target)) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false, isValid: false };
    }

    const now = Date.now();
    const difference = target - now;

    if (difference <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true, isValid: true };
    }

    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((difference % (1000 * 60)) / 1000);

    return { days, hours, minutes, seconds, isPast: false, isValid: true };
  };

  const [time, setTime] = useState<TimeRemaining>(calculateTimeRemaining);

  useEffect(() => {
    // Initial check
    setTime(calculateTimeRemaining());

    const interval = setInterval(() => {
      setTime(calculateTimeRemaining());
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  // Graceful placeholder when no date is configured or date is invalid
  if (!time.isValid) {
    return (
      <div
        id="tournament-countdown-placeholder"
        className={cn(
          'w-full max-w-3xl mx-auto rounded-2xl bg-[#0B0B0B]/90 border border-white/[0.08] p-6 sm:p-8 backdrop-blur-md text-center shadow-[0_10px_30px_rgba(0,0,0,0.5)]',
          className
        )}
      >
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#121212] border border-white/10 flex items-center justify-center text-[#A1A1AA]">
            <Calendar className="w-5 h-5" />
          </div>
          <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#A1A1AA]">
            KICKOFF COUNTDOWN
          </p>
          <div className="text-xl sm:text-2xl font-bold font-display text-white tracking-wide">
            TOURNAMENT SCHEDULE ANNOUNCEMENT IMMINENT
          </div>
          <p className="text-xs text-[#A1A1AA] max-w-md">
            The official tournament kickoff date will be announced upon conclusion of squad registrations.
          </p>
        </div>
      </div>
    );
  }

  // Graceful state when tournament has already started
  if (time.isPast) {
    return (
      <div
        id="tournament-countdown-live"
        className={cn(
          'w-full max-w-3xl mx-auto rounded-2xl bg-gradient-to-r from-[#0B0B0B] via-[#120507] to-[#0B0B0B] border border-[#C1121F]/40 p-6 sm:p-8 backdrop-blur-md text-center shadow-[0_0_35px_rgba(193,18,31,0.2)]',
          className
        )}
      >
        <div className="flex flex-col items-center justify-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#C1121F]/20 border border-[#E63946]/40 text-[#E63946] text-xs font-bold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-[#E63946] animate-ping" />
            BATTLE IN PROGRESS
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold font-display uppercase tracking-wide text-white mt-1">
            WHISPERS OF WAR IS LIVE
          </h3>
          <p className="text-xs sm:text-sm text-[#A1A1AA]">
            The matches have begun. Check the live schedules and group standings below.
          </p>
        </div>
      </div>
    );
  }

  const units = [
    { label: 'DAYS', value: time.days },
    { label: 'HOURS', value: time.hours },
    { label: 'MINUTES', value: time.minutes },
    { label: 'SECONDS', value: time.seconds },
  ];

  return (
    <div
      id="tournament-countdown"
      className={cn(
        'w-full max-w-3xl mx-auto rounded-2xl bg-[#0B0B0B]/90 border border-white/[0.08] p-5 sm:p-8 backdrop-blur-md relative overflow-hidden shadow-[0_15px_40px_rgba(0,0,0,0.6)]',
        className
      )}
    >
      {/* Subtle top crimson hairline accent */}
      <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-[#E63946]/60 to-transparent" />

      {/* Header bar */}
      <div className="flex items-center justify-between pb-5 mb-5 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#E63946]" />
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-white font-display">
            TOURNAMENT COUNTDOWN
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-[#A1A1AA] uppercase font-medium">
          <Calendar className="w-3.5 h-3.5 text-[#C1121F]" />
          <span>KICKOFF: OCT 20, 2026 • 18:00 SLST</span>
        </div>
      </div>

      {/* Grid of countdown digits */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="group relative flex flex-col items-center justify-center p-4 sm:p-5 rounded-xl bg-[#121212] border border-white/[0.06] hover:border-[#C1121F]/40 transition-colors"
          >
            {/* Ambient inner soft glow */}
            <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-[#C1121F]/[0.03] to-transparent pointer-events-none" />

            {/* Numeric display */}
            <span className="relative z-10 text-3xl sm:text-4xl md:text-5xl font-black font-display text-white tracking-tight leading-none group-hover:text-[#E63946] transition-colors">
              {String(unit.value).padStart(2, '0')}
            </span>

            {/* Label */}
            <span className="relative z-10 mt-2 text-[10px] sm:text-[11px] font-bold tracking-[0.25em] text-[#A1A1AA] uppercase leading-none">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
