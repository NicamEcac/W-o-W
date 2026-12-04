import React from 'react';
import { ArrowUpRight, ShieldCheck, Trophy, Swords } from 'lucide-react';
import { NavigationItemKey } from '@/types';

export interface FooterProps {
  onNavigate?: (tab: NavigationItemKey) => void;
}

const LINKS: Array<{ key: NavigationItemKey; label: string }> = [
  { key: 'HOME', label: 'Home' },
  { key: 'TEAMS', label: 'Teams' },
  { key: 'MATCHES', label: 'Matches' },
  { key: 'BRACKETS', label: 'Brackets' },
  { key: 'STANDINGS', label: 'Standings' },
  { key: 'RULES', label: 'Rules' },
  { key: 'REGISTER', label: 'Register' },
];

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const handleNav = (tab: NavigationItemKey) => {
    if (onNavigate) {
      onNavigate(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="relative w-full mt-28 overflow-hidden border-t border-white/[0.08] bg-[#060606] text-white isolate">
      {/* Background art */}
      <div aria-hidden="true" className="absolute inset-0 bg-tech-grid opacity-40 -z-10" />
      <div
        aria-hidden="true"
        className="absolute -right-24 top-0 bottom-0 w-[45%] bg-gradient-to-br from-[#C1121F]/25 to-transparent -z-10"
        style={{ clipPath: 'polygon(40% 0, 100% 0, 100% 100%, 0 100%)' }}
      />
      <img
        src="/assets/brand/wow-mark.png"
        alt=""
        aria-hidden="true"
        className="absolute right-[4%] -bottom-24 h-[130%] w-auto opacity-[0.08] -z-10 pointer-events-none"
      />
      <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#E63946]/60 to-transparent" />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8 pb-12 border-b border-white/[0.08]">
          {/* Brand */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <img
              src="/assets/brand/wow-wordmark-white.png"
              alt="Whispers of War"
              className="h-24 sm:h-28 w-auto self-start drop-shadow-[0_8px_24px_rgba(0,0,0,0.8)]"
            />
            <p className="font-tech text-sm text-[#A1A1AA] leading-relaxed max-w-sm tracking-wide">
              The premier competitive Mobile Legends: Bang Bang tournament in Sri Lanka, organized by Infinity LK
              Esports. Verified squads, official referees and broadcast-grade competition.
            </p>
            <div className="inline-flex items-center gap-3 self-start border border-white/10 bg-black/50 px-4 py-2.5">
              <span className="w-1.5 h-1.5 bg-[#E63946] rotate-45" />
              <span className="font-tech text-[11px] font-bold tracking-[0.22em] uppercase text-white">
                INFINITY LK ESPORTS
              </span>
              <span className="font-tech text-[10px] tracking-[0.18em] uppercase text-[#71717A]">Official organizer</span>
            </div>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-3 flex flex-col gap-5">
            <h4 className="font-tech text-[11px] font-bold uppercase tracking-[0.28em] text-[#E63946]">NAVIGATE</h4>
            <nav aria-label="Footer Navigation" className="grid grid-cols-2 lg:grid-cols-1 gap-x-6 gap-y-3">
              {LINKS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNav(item.key)}
                  className="group inline-flex items-center gap-2 text-left font-tech text-sm font-semibold uppercase tracking-[0.16em] text-[#A1A1AA] hover:text-white transition-colors"
                >
                  <span className="h-px w-0 bg-[#E63946] group-hover:w-4 transition-all duration-300" />
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleNav('ADMIN')}
                className="inline-flex items-center gap-1.5 text-left font-tech text-sm font-bold uppercase tracking-[0.16em] text-[#E63946] hover:text-white transition-colors"
              >
                Admin portal <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </nav>
          </div>

          {/* Info */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <h4 className="font-tech text-[11px] font-bold uppercase tracking-[0.28em] text-[#E63946]">THE TOURNAMENT</h4>
            <div className="flex flex-col gap-4">
              {[
                { icon: Trophy, title: 'Title game', text: 'Mobile Legends: Bang Bang — 5v5 competitive' },
                { icon: Swords, title: 'Format', text: '4 groups • Knockouts • Double-elimination Final Four • BO5 Grand Final' },
                { icon: ShieldCheck, title: 'Fair play', text: 'Verified IDs, anti-cheat enforcement and official referees' },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex items-start gap-3">
                  <span className="mt-0.5 w-8 h-8 shrink-0 border border-[#E63946]/40 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-[#E63946]" />
                  </span>
                  <div>
                    <span className="block font-tech text-xs font-bold uppercase tracking-[0.18em] text-white">{title}</span>
                    <span className="font-tech text-sm text-[#A1A1AA]">{text}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-tech text-[11px] tracking-[0.14em] uppercase text-[#71717A]">
          <p>© 2026 Infinity LK Esports. All rights reserved.</p>
          <p className="text-center sm:text-right normal-case tracking-wide">
            Independent tournament. Mobile Legends: Bang Bang is a trademark of Moonton.
          </p>
        </div>
      </div>
    </footer>
  );
};
