import React from 'react';
import { NavigationItemKey } from '@/types';
import { ShieldCheck, Trophy, Sparkles } from 'lucide-react';

export interface FooterProps {
  onNavigate?: (tab: NavigationItemKey) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const handleNav = (tab: NavigationItemKey) => {
    if (onNavigate) {
      onNavigate(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="w-full bg-[#080808] border-t border-white/[0.08] mt-24 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-12 border-b border-white/[0.08]">
          {/* Brand & Organizer Column (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#121212] border border-[#C1121F]/40 p-1.5 flex items-center justify-center">
                <img
                  src="/assets/whispers-of-war-logo.png"
                  alt="Whispers of War"
                  className="w-full h-full object-contain rounded-md"
                />
              </div>
              <div>
                <h3 className="font-display text-xl font-extrabold uppercase tracking-wide text-white">
                  WHISPERS <span className="text-[#E63946]">OF WAR</span>
                </h3>
                <p className="text-xs font-semibold tracking-[0.2em] text-[#A1A1AA] uppercase">
                  INFINITY LK ESPORTS
                </p>
              </div>
            </div>

            <p className="text-sm text-[#A1A1AA] leading-relaxed max-w-sm mt-2">
              Whispers of War is the premier competitive Mobile Legends: Bang Bang
              esports tournament organized by Infinity LK Esports. Featuring high-stakes
              brackets, verified squads, and broadcast-grade competitive play.
            </p>

            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#121212] border border-white/10 text-xs text-[#A1A1AA]">
                <img
                  src="/assets/infinity-lk-logo.png"
                  alt="Infinity LK Esports"
                  className="w-4 h-4 object-contain rounded-sm"
                />
                <span className="font-semibold text-white">INFINITY LK</span>
                <span className="text-[10px] text-[#A1A1AA]">OFFICIAL ORGANIZER</span>
              </div>
            </div>
          </div>

          {/* Quick Navigation Column (3 cols) */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#FFFFFF] font-display">
              NAVIGATION
            </h4>
            <nav aria-label="Footer Navigation" className="flex flex-col gap-2.5">
              {(
                [
                  { key: 'HOME', label: 'HOME' },
                  { key: 'MATCHES', label: 'MATCHES' },
                  { key: 'BRACKETS', label: 'BRACKETS' },
                  { key: 'STANDINGS', label: 'STANDINGS' },
                  { key: 'RULES', label: 'RULES' },
                  { key: 'REGISTER', label: 'REGISTER' },
                  { key: 'ADMIN', label: 'ADMIN PORTAL' },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNav(item.key)}
                  className={`text-sm transition-colors text-left select-none uppercase tracking-wider font-medium ${
                    item.key === 'ADMIN'
                      ? 'text-[#E63946] hover:text-white font-bold'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Tournament Information Column (4 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#FFFFFF] font-display">
              TOURNAMENT INFORMATION
            </h4>
            <div className="flex flex-col gap-3 text-sm text-[#A1A1AA]">
              <div className="flex items-start gap-2.5">
                <Trophy className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
                <div>
                  <span className="text-white font-medium block">Title Game</span>
                  <span>Mobile Legends: Bang Bang (MLBB 5v5 Competitive)</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
                <div>
                  <span className="text-white font-medium block">Fair Play Standard</span>
                  <span>Anti-cheat enforcement, verified IDs & official referee monitoring</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
                <div>
                  <span className="text-white font-medium block">Tournament Stage</span>
                  <span className="text-[#E63946] font-semibold">Part 1: Architecture & Design System Active</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Copyright & Disclaimer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#71717A]">
          <p>© 2026 Infinity LK Esports. All rights reserved.</p>
          <p className="text-center sm:text-right">
            WHISPERS OF WAR is an independent competitive esports tournament by Infinity LK Esports.
          </p>
        </div>
      </div>
    </footer>
  );
};
