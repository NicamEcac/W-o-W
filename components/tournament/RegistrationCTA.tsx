import React from 'react';
import { Swords, ShieldCheck, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ArrowButton } from '@/components/ui/ArrowButton';
import { CornerBrackets } from '@/components/ui/CornerBrackets';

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
        'relative w-full overflow-hidden border border-white/[0.09] bg-[#070707] isolate',
        className
      )}
    >
      {/* Red slab on the right */}
      <div aria-hidden="true" className="absolute inset-y-0 right-0 w-full md:w-[48%] -z-10">
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#F0283A] via-[#C1121F] to-[#4A070D] opacity-30 md:opacity-100"
          style={{ clipPath: 'polygon(28% 0, 100% 0, 100% 100%, 0 100%)' }}
        />
        <div
          className="absolute inset-0 bg-black/30 hidden md:block"
          style={{ clipPath: 'polygon(70% 0, 80% 0, 52% 100%, 42% 100%)' }}
        />
        <div className="absolute left-[30%] top-[10%] w-[60%] h-[80%] rounded-full bg-black/50 blur-[60px] hidden md:block" />
        <img
          src="/assets/brand/wow-mark.png"
          alt=""
          className="absolute right-[6%] md:right-[12%] top-1/2 -translate-y-1/2 h-[70%] md:h-[88%] w-auto opacity-20 md:opacity-100 [filter:drop-shadow(0_25px_35px_rgba(0,0,0,0.85))_brightness(1.05)]"
        />
      </div>
      <div aria-hidden="true" className="absolute inset-0 bg-tech-grid opacity-40 -z-20" />
      <CornerBrackets inset={16} size={16} colorClass="border-white/25" />

      <div className="relative max-w-xl p-8 sm:p-12 lg:p-16">
        <div className="flex items-center gap-3 font-tech text-[11px] sm:text-xs font-bold uppercase tracking-[0.28em] text-[#E63946]">
          <span>REGISTRATION OPEN</span>
          <span className="h-px w-12 bg-[#E63946]" />
        </div>

        <h2 className="mt-4 font-impact uppercase text-white leading-[0.9] text-6xl sm:text-7xl lg:text-8xl">
          READY
          <br />
          FOR <span className="text-[#E11D2E]">WAR?</span>
        </h2>

        <p className="mt-6 font-tech text-sm sm:text-[15px] text-[#B4B4BC] leading-relaxed tracking-wide">
          Assemble your 5 starting warriors and up to 2 substitutes. Submit your squad, verify your MLBB IDs and
          fight for the championship crown.
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
          <ArrowButton size="lg" onClick={onRegisterTeam}>
            REGISTER YOUR TEAM
          </ArrowButton>
          {onViewRules && (
            <button
              type="button"
              onClick={onViewRules}
              className="group inline-flex items-center gap-2 font-tech text-xs font-bold tracking-[0.22em] uppercase text-white/80 hover:text-white transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#E63946]" />
              <span className="border-b border-white/30 group-hover:border-[#E63946] pb-1 transition-colors">
                OFFICIAL RULES
              </span>
            </button>
          )}
        </div>

        <div className="mt-10 pt-6 border-t border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-3 font-tech text-[11px] font-semibold tracking-[0.16em] uppercase text-[#8A8A93]">
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#E63946]" /> Anti-cheat protected
          </span>
          <span className="flex items-center gap-2">
            <Swords className="w-3.5 h-3.5 text-[#E63946]" /> Official draft mode
          </span>
        </div>
      </div>
    </section>
  );
};
