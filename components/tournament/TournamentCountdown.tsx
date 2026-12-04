import React, { useState, useEffect } from 'react';
import { Clock, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TOURNAMENT_CONFIG } from '@/lib/tournament';
import { ArrowButton } from '@/components/ui/ArrowButton';

export interface TournamentCountdownProps {
  targetDate?: string | Date | null;
  className?: string;
  /** 'kickoff' counts down to the first match; 'registration' counts down to registration closing */
  mode?: 'kickoff' | 'registration';
  /** Registration mode: open team slots */
  slotsLeft?: number;
  /** Registration mode: total team slots */
  slotLimit?: number;
  /** Registration mode: register button action */
  onRegister?: () => void;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
  isValid: boolean;
}

const Shell: React.FC<{ id: string; children: React.ReactNode; live?: boolean; className?: string }> = ({ id, children, live, className }) => (
  <div
    id={id}
    className={cn(
      'relative w-full overflow-hidden border bg-[#080808]',
      live ? 'border-[#E63946]/40' : 'border-white/[0.09]',
      className
    )}
  >
    <div aria-hidden="true" className="absolute inset-0 bg-tech-grid opacity-50" />
    <div aria-hidden="true" className="absolute -left-10 top-0 bottom-0 w-[38%] bg-gradient-to-r from-[#E11D2E]/25 to-transparent [clip-path:polygon(0_0,100%_0,70%_100%,0_100%)]" />
    <img
      src="/assets/brand/wow-mark.png"
      alt=""
      aria-hidden="true"
      className="absolute -right-6 -top-10 h-[180%] w-auto opacity-[0.06] rotate-[10deg] pointer-events-none"
    />
    <div className="relative flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-10 p-6 sm:p-8 lg:px-10">{children}</div>
  </div>
);


export const TournamentCountdown: React.FC<TournamentCountdownProps> = ({
  targetDate = TOURNAMENT_CONFIG.dates.tournamentStart,
  className,
  mode = 'kickoff',
  slotsLeft,
  slotLimit,
  onRegister,
}) => {
  const isReg = mode === 'registration';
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

  const kickoffLabel = (() => {
    if (!targetDate) return '';
    const d = new Date(targetDate as string | Date);
    if (isNaN(d.getTime())) return '';
    const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Colombo' });
    const t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' });
    return `${date} • ${t} SLST`.toUpperCase();
  })();

  const slotsLine =
    typeof slotsLeft === 'number' && typeof slotLimit === 'number'
      ? slotsLeft > 0
        ? `${slotsLeft} of ${slotLimit} team slots left`
        : 'All team slots are filled'
      : null;

  const registerButton = isReg && onRegister && (
    <ArrowButton size="md" onClick={onRegister} className="shrink-0">
      REGISTER NOW
    </ArrowButton>
  );

  // No date configured
  if (!time.isValid) {
    return (
      <Shell id={isReg ? 'registration-countdown-placeholder' : 'tournament-countdown-placeholder'} className={className}>
        <div className="flex-1 flex items-center gap-4">
          <Calendar className="w-6 h-6 text-[#E63946] shrink-0" />
          <div>
            <p className="font-tech text-[11px] font-bold tracking-[0.28em] uppercase text-[#E63946]">
              {isReg ? 'REGISTRATION OPEN' : 'KICKOFF COUNTDOWN'}
            </p>
            <p className="font-impact text-3xl sm:text-4xl uppercase text-white mt-1">
              {isReg ? 'SECURE YOUR SLOT' : 'SCHEDULE ANNOUNCEMENT SOON'}
            </p>
            <p className="font-tech text-sm text-[#A1A1AA] mt-1 tracking-wide">
              {isReg
                ? [slotsLine, 'Closing date to be announced.'].filter(Boolean).join(' · ')
                : 'The kickoff date will be announced when registrations close.'}
            </p>
          </div>
        </div>
        {registerButton}
      </Shell>
    );
  }

  // Date has passed
  if (time.isPast) {
    if (isReg) {
      return (
        <Shell id="registration-countdown-closed" className={className}>
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
            <span className="inline-flex w-fit items-center gap-2.5 bg-white px-4 py-2 font-tech text-[11px] font-bold tracking-[0.25em] uppercase text-black clip-slant pr-7">
              REGISTRATION CLOSED
            </span>
            <div>
              <h3 className="font-impact text-3xl sm:text-5xl uppercase text-white leading-none">THE ROSTER IS LOCKED</h3>
              <p className="font-tech text-sm sm:text-[15px] text-[#A1A1AA] mt-2 tracking-wide">
                Group draw and match schedule are announced soon.
              </p>
            </div>
          </div>
        </Shell>
      );
    }
    return (
      <Shell id="tournament-countdown-live" live className={className}>
        <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
          <span className="inline-flex w-fit items-center gap-2.5 bg-[#E11D2E] px-4 py-2 font-tech text-[11px] font-bold tracking-[0.25em] uppercase text-white clip-slant pr-7">
            <span className="relative flex w-2 h-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-white opacity-75 animate-ping" />
              <span className="relative inline-flex w-2 h-2 rounded-full bg-white" />
            </span>
            LIVE NOW
          </span>
          <div>
            <h3 className="font-impact text-3xl sm:text-5xl uppercase text-white leading-none">WHISPERS OF WAR IS LIVE</h3>
            <p className="font-tech text-sm sm:text-[15px] text-[#A1A1AA] mt-2 tracking-wide">
              The battles have begun. Follow the schedule, standings and brackets below.
            </p>
          </div>
        </div>
      </Shell>
    );
  }

  const units = [
    { label: 'DAYS', value: time.days },
    { label: 'HOURS', value: time.hours },
    { label: 'MINUTES', value: time.minutes },
    { label: 'SECONDS', value: time.seconds },
  ];

  return (
    <Shell id={isReg ? 'registration-countdown' : 'tournament-countdown'} className={className}>
      <div className="lg:w-[28%] shrink-0">
        <p className="flex items-center gap-2 font-tech text-[11px] font-bold tracking-[0.28em] uppercase text-[#E63946]">
          <Clock className="w-3.5 h-3.5" /> {isReg ? 'REGISTRATION CLOSES IN' : 'KICKOFF IN'}
        </p>
        <p className="font-impact text-3xl sm:text-4xl uppercase text-white mt-2 leading-none">
          {isReg ? 'SECURE YOUR SLOT' : 'THE WAR BEGINS'}
        </p>
        {kickoffLabel && (
          <p className="font-tech text-xs text-[#A1A1AA] mt-2 tracking-[0.16em] uppercase">
            {isReg ? `Closes ${kickoffLabel}` : kickoffLabel}
          </p>
        )}
        {isReg && slotsLine && (
          <p className="font-tech text-xs text-white/80 mt-1 tracking-[0.12em] uppercase">{slotsLine}</p>
        )}
      </div>
      <div className="flex-1 grid grid-cols-4 gap-2 sm:gap-4">
        {units.map((unit, i) => (
          <div key={unit.label} className="relative flex flex-col items-center sm:items-start">
            {i > 0 && <span aria-hidden="true" className="hidden sm:block absolute -left-2 top-2 bottom-2 w-px bg-white/10" />}
            <span className="font-impact text-[2.6rem] sm:text-6xl lg:text-7xl leading-none text-white tabular-nums sm:pl-4">
              {String(unit.value).padStart(2, '0')}
            </span>
            <span className="mt-2 font-tech text-[9px] sm:text-[11px] font-bold tracking-[0.25em] text-[#8A8A93] uppercase sm:pl-4">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
      {registerButton}
    </Shell>
  );
};
