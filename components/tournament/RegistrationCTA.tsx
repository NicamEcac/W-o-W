import React from 'react';
import { Swords, ChevronRight, ShieldCheck, Flame, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { SecondaryButton } from '@/components/ui/SecondaryButton';

export interface RegistrationCTAProps {
  onRegisterTeam: () => void;
  onViewRules?: () => void;
  className?: string;
}

export const RegistrationCTA: React.FC<RegistrationCTAProps> = ({
  onRegisterTeam,
  onViewRules,
  className,
}) => {
  return (
    <section
      id="registration-cta-section"
      className={cn(
        'w-full relative rounded-2xl overflow-hidden bg-gradient-to-b from-[#130507] via-[#0E0608] to-[#050505] border border-[#C1121F]/40 p-8 sm:p-12 md:p-16 text-center shadow-[0_10px_45px_rgba(193,18,31,0.25)]',
        className
      )}
    >
      {/* Ambient Crimson Radial Glow */}
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-[#C1121F]/20 rounded-full blur-[120px] pointer-events-none"
      />

      <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center">
        {/* Top badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C1121F]/20 border border-[#E63946]/40 text-[#E63946] text-xs font-bold uppercase tracking-[0.2em] mb-4">
          <Flame className="w-3.5 h-3.5 text-[#E63946]" />
          <span>REGISTRATION NOW OPEN • 16 SQUAD SLOTS</span>
        </div>

        {/* Big Headline */}
        <h2 className="text-3xl sm:text-5xl md:text-6xl font-black font-display uppercase tracking-tight text-white leading-none">
          READY FOR <span className="text-[#E63946] drop-shadow-[0_0_30px_rgba(230,57,70,0.4)]">WAR?</span>
        </h2>

        {/* Subtitle */}
        <p className="mt-4 text-sm sm:text-base md:text-lg text-[#A1A1AA] max-w-xl leading-relaxed">
          Assemble your 5 starting warriors and 2 substitutes. Submit your squad details, verify your MLBB Server IDs, and seize the championship crown.
        </p>

        {/* Dual Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <PrimaryButton
            size="lg"
            onClick={onRegisterTeam}
            rightIcon={<ChevronRight className="w-4 h-4" />}
            className="shadow-[0_0_25px_rgba(230,57,70,0.4)]"
          >
            REGISTER YOUR TEAM
          </PrimaryButton>

          {onViewRules && (
            <SecondaryButton
              size="lg"
              onClick={onViewRules}
              leftIcon={<BookOpen className="w-4 h-4 text-[#A1A1AA]" />}
            >
              VIEW OFFICIAL RULES
            </SecondaryButton>
          )}
        </div>

        {/* Micro guarantees */}
        <div className="mt-8 pt-6 border-t border-white/[0.08] w-full flex flex-wrap items-center justify-center gap-6 text-xs text-[#A1A1AA]">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#E63946]" />
            <span>Anti-Cheat Protected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5 text-[#E63946]" />
            <span>Official MLBB Draft Mode</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E63946]" />
            <span>Organized by Infinity LK Esports</span>
          </div>
        </div>
      </div>
    </section>
  );
};
