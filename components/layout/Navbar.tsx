import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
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
  { key: 'MATCHES', label: 'MATCHES' },
  { key: 'BRACKETS', label: 'BRACKETS' },
  { key: 'STANDINGS', label: 'STANDINGS' },
  { key: 'RULES', label: 'RULES' },
  { key: 'REGISTER', label: 'REGISTER' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentTab = 'HOME',
  onSelectTab,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Monitor scroll to increase background opacity
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (key: NavigationItemKey) => {
    if (onSelectTab) {
      onSelectTab(key);
    }
    setIsMobileMenuOpen(false);
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full transition-all duration-300 border-b',
        isScrolled
          ? 'bg-[#050505]/95 backdrop-blur-md border-white/[0.08] shadow-[0_4px_30px_rgba(0,0,0,0.7)]'
          : 'bg-[#050505]/80 backdrop-blur-sm border-white/[0.05]'
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo & Name */}
          <div
            className="flex items-center gap-3.5 cursor-pointer select-none group"
            onClick={() => handleNavClick('HOME')}
          >
            {/* Logo Emblem Placeholder */}
            <div className="relative w-10 h-10 rounded-xl bg-[#121212] border border-[#C1121F]/40 p-1.5 flex items-center justify-center shadow-[0_0_15px_rgba(193,18,31,0.2)] group-hover:border-[#E63946] transition-colors">
              <img
                src="/assets/whispers-of-war-logo.png"
                alt="Whispers of War Logo"
                className="w-full h-full object-contain rounded-md"
              />
            </div>

            <div className="flex flex-col">
              <span className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wide text-white leading-none group-hover:text-white transition-colors">
                WHISPERS <span className="text-[#E63946]">OF WAR</span>
              </span>
              <span className="text-[10px] font-semibold tracking-[0.2em] text-[#A1A1AA] uppercase mt-1">
                INFINITY LK ESPORTS
              </span>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Main Navigation"
            className="hidden lg:flex items-center gap-1 xl:gap-2"
          >
            {NAV_LINKS.map((link) => {
              const isActive = currentTab === link.key;
              return (
                <button
                  key={link.key}
                  type="button"
                  onClick={() => handleNavClick(link.key)}
                  className={cn(
                    'relative py-2 px-3.5 rounded-lg text-xs xl:text-sm font-semibold uppercase tracking-wider transition-all duration-200 cursor-pointer',
                    isActive
                      ? 'text-white'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
                  )}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#E63946] shadow-[0_0_10px_#E63946] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action Button (Desktop) */}
          <div className="hidden lg:flex items-center gap-4">
            <PrimaryButton
              size="sm"
              onClick={() => handleNavClick('REGISTER')}
              className="py-2.5 px-5"
            >
              REGISTER NOW
            </PrimaryButton>
          </div>

          {/* Mobile Hamburger Button */}
          <div className="flex lg:hidden items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle navigation menu"
              aria-expanded={isMobileMenuOpen}
              className="p-2.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-white/[0.08] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946]"
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-white/[0.08] bg-[#0B0B0B]/98 backdrop-blur-xl px-4 pt-3 pb-6 shadow-2xl transition-all duration-200">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1.5">
            {NAV_LINKS.map((link) => {
              const isActive = currentTab === link.key;
              return (
                <button
                  key={link.key}
                  type="button"
                  onClick={() => handleNavClick(link.key)}
                  className={cn(
                    'flex items-center justify-between w-full py-3 px-4 rounded-lg text-sm font-semibold uppercase tracking-wider text-left transition-colors',
                    isActive
                      ? 'bg-[#7F1D1D]/20 text-white border-l-2 border-[#E63946]'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
                  )}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E63946]" />
                  )}
                </button>
              );
            })}

            <div className="pt-4 mt-2 border-t border-white/[0.08]">
              <PrimaryButton
                size="md"
                onClick={() => handleNavClick('REGISTER')}
                className="w-full justify-center"
              >
                REGISTER NOW
              </PrimaryButton>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
