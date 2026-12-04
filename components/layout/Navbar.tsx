import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { ArrowButton } from '@/components/ui/ArrowButton';
import { NavigationItemKey } from '@/types';
import { cn } from '@/lib/utils';

export interface NavbarProps {
  currentTab?: NavigationItemKey;
  onSelectTab?: (tab: NavigationItemKey) => void;
}

interface NavLinkItem {
  key: NavigationItemKey;
  label: string;
}

const NAV_LINKS: NavLinkItem[] = [
  { key: 'HOME', label: 'HOME' },
  { key: 'TEAMS', label: 'TEAMS' },
  { key: 'MATCHES', label: 'MATCHES' },
  { key: 'BRACKETS', label: 'BRACKETS' },
  { key: 'STANDINGS', label: 'STANDINGS' },
  { key: 'RULES', label: 'RULES' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentTab = 'HOME',
  onSelectTab,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock page scroll while the mobile menu is open
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMobileMenuOpen]);

  const handleNavClick = (key: NavigationItemKey) => {
    onSelectTab?.(key);
    setIsMobileMenuOpen(false);
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full transition-all duration-300 border-b',
        // No backdrop blur while the menu is open: a blur creates a containing block
        // that would trap the fixed-position menu panel inside the header.
        isMobileMenuOpen
          ? 'bg-[#050505] border-white/[0.07]'
          : isScrolled
          ? 'bg-[#050505]/92 backdrop-blur-md border-white/[0.07] shadow-[0_8px_30px_rgba(0,0,0,0.6)]'
          : 'bg-gradient-to-b from-[#050505] to-[#050505]/70 backdrop-blur-[2px] border-transparent'
      )}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between h-[72px] lg:h-20">
          {/* Brand */}
          <button
            type="button"
            className="flex items-center gap-3 cursor-pointer select-none group text-left"
            onClick={() => handleNavClick('HOME')}
            aria-label="Whispers of War — home"
          >
            <img
              src="/assets/brand/wow-mark.png"
              alt=""
              className="h-10 lg:h-11 w-auto drop-shadow-[0_0_14px_rgba(225,29,46,0.45)] transition-transform duration-300 group-hover:scale-105"
            />
            <span className="flex flex-col">
              <span className="font-tech text-[15px] sm:text-base font-bold uppercase tracking-[0.16em] text-white leading-none">
                WHISPERS OF WAR
              </span>
              <span className="font-tech text-[10px] font-semibold tracking-[0.32em] text-[#8A8A93] uppercase mt-1.5">
                INFINITY LK ESPORTS
              </span>
            </span>
          </button>

          {/* Desktop links */}
          <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-1 xl:gap-4">
            {NAV_LINKS.map((link) => {
              const isActive = currentTab === link.key;
              return (
                <button
                  key={link.key}
                  type="button"
                  onClick={() => handleNavClick(link.key)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'relative py-2 px-3 font-tech text-[12.5px] font-semibold uppercase tracking-[0.2em] transition-colors duration-200 cursor-pointer',
                    isActive ? 'text-white' : 'text-[#9A9AA3] hover:text-white'
                  )}
                >
                  {link.label}
                  <span
                    className={cn(
                      'absolute -bottom-0.5 left-3 right-3 h-[2px] bg-[#E11D2E] origin-left transition-transform duration-300',
                      isActive ? 'scale-x-100 shadow-[0_0_10px_#E11D2E]' : 'scale-x-0'
                    )}
                  />
                </button>
              );
            })}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden lg:flex items-center">
            <ArrowButton variant="white" size="sm" arrowBox={false} onClick={() => handleNavClick('REGISTER')}>
              REGISTER
            </ArrowButton>
          </div>

          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={isMobileMenuOpen}
            className="lg:hidden p-2.5 -mr-2 text-white hover:text-[#E63946] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946]"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[72px] bottom-0 bg-[#050505] bg-tech-grid border-t border-white/[0.07] overflow-y-auto">
          <img
            src="/assets/brand/wow-mark.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 bottom-0 h-[70%] w-auto opacity-[0.07]"
          />
          <nav aria-label="Mobile Navigation" className="relative flex flex-col px-5 pt-6 pb-10">
            {[...NAV_LINKS, { key: 'REGISTER' as NavigationItemKey, label: 'REGISTER' }].map((link, i) => {
              const isActive = currentTab === link.key;
              return (
                <button
                  key={link.key}
                  type="button"
                  onClick={() => handleNavClick(link.key)}
                  className={cn(
                    'flex items-center justify-between w-full py-4 border-b border-white/[0.06] text-left transition-colors',
                    isActive ? 'text-white' : 'text-[#A1A1AA] hover:text-white'
                  )}
                >
                  <span className="flex items-baseline gap-4">
                    <span className={cn('font-tech text-xs font-bold', isActive ? 'text-[#E63946]' : 'text-[#52525B]')}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="font-impact text-3xl uppercase tracking-wide">{link.label}</span>
                  </span>
                  <ArrowUpRight className={cn('w-5 h-5', isActive ? 'text-[#E63946]' : 'text-[#52525B]')} />
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
};
