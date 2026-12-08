import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  LayoutDashboard,
  Trophy,
  Users,
  Settings,
  ClipboardList,
  Mail,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Clock,
  Swords,
  ChevronRight,
  AlertTriangle,
  Send,
  Megaphone,
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { AdminRole } from '@/types/admin';

export type AdminTab =
  | 'DASHBOARD'
  | 'RESULTS'
  | 'REGISTRATIONS'
  | 'MAILBOX'
  | 'POPUPS'
  | 'SETTINGS'
  | 'AUDIT'
  | 'OUTBOX';

interface AdminLayoutProps {
  currentTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  onNavigateHome: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentTab,
  onSelectTab,
  onNavigateHome,
  children,
}) => {
  const { user, role, logout, settings } = useAdminStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sriLankaTime, setSriLankaTime] = useState('');

  // Live Clock in Asia/Colombo (GMT+5:30)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Colombo',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      setSriLankaTime(timeStr);
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const isSuperAdmin = role === 'SUPER_ADMIN';

  const navItems = [
    {
      id: 'DASHBOARD' as AdminTab,
      label: 'Dashboard',
      icon: LayoutDashboard,
      superOnly: false,
    },
    {
      id: 'RESULTS' as AdminTab,
      label: 'Control Center',
      icon: Swords,
      superOnly: false,
      badge: 'Visual Board',
    },
    {
      id: 'REGISTRATIONS' as AdminTab,
      label: 'Registrations',
      icon: Users,
      superOnly: true,
      badge: 'Super Admin',
    },
    {
      id: 'MAILBOX' as AdminTab,
      label: 'Mailbox',
      icon: Send,
      superOnly: true,
      badge: 'Captains',
    },
    {
      id: 'POPUPS' as AdminTab,
      label: 'Pop-ups',
      icon: Megaphone,
      superOnly: true,
      badge: 'Super Admin',
    },
    {
      id: 'SETTINGS' as AdminTab,
      label: 'Settings & CMS',
      icon: Settings,
      superOnly: true,
      badge: 'Super Admin',
    },
    {
      id: 'AUDIT' as AdminTab,
      label: 'Audit Logs',
      icon: ClipboardList,
      superOnly: true,
      badge: 'Audit',
    },
    {
      id: 'OUTBOX' as AdminTab,
      label: 'Email Outbox',
      icon: Mail,
      superOnly: true,
      badge: 'GmailApp',
    },
  ];

  return (
    <div className="min-h-screen bg-[#050505] text-[#FFFFFF] flex flex-col selection:bg-[#C1121F] selection:text-white">
      {/* TOP BAR */}
      <header className="h-16 bg-[#060606]/95 backdrop-blur border-b border-white/[0.08] sticky top-0 z-40 px-4 sm:px-6 flex items-center justify-between">
        <span aria-hidden="true" className="absolute left-0 bottom-0 h-[2px] w-64 bg-[#E11D2E] hidden md:block" />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 border border-white/10 text-white hover:text-[#E63946] hover:border-[#E63946]/50"
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-3">
            <img src="/assets/brand/wow-mark.png" alt="" className="h-9 w-auto drop-shadow-[0_0_12px_rgba(225,29,46,0.45)]" />
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-tech font-bold tracking-[0.16em] text-sm text-white uppercase">WHISPERS OF WAR</span>
                <span className="font-tech text-[9px] pl-2 pr-3 py-0.5 bg-[#E11D2E] text-white font-bold uppercase tracking-[0.22em] clip-slant">
                  ADMIN
                </span>
              </div>
              <p className="font-tech text-[10px] text-[#71717A] tracking-[0.18em] uppercase hidden sm:block mt-0.5">
                Tournament operations
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 border border-white/[0.07] font-tech text-[11px] text-[#A1A1AA] tracking-wide">
            <Clock className="w-3.5 h-3.5 text-[#E63946]" />
            <span className="uppercase tracking-[0.14em]">Colombo</span>
            <span className="text-white font-bold tabular-nums">{sriLankaTime}</span>
          </div>

          <div className="flex items-center gap-2.5 px-3 py-1.5 border border-white/[0.08] bg-black/40">
            <span className={`w-2 h-2 rotate-45 ${isSuperAdmin ? 'bg-[#E63946]' : 'bg-amber-400'}`} />
            <div className="text-left hidden sm:block">
              <div className="font-tech text-xs font-bold text-white leading-tight">{user?.name || 'Administrator'}</div>
              <div className={`font-tech text-[9px] font-bold tracking-[0.2em] uppercase ${isSuperAdmin ? 'text-[#E63946]' : 'text-amber-400'}`}>
                {user?.role === 'SUPER_ADMIN' ? 'Super admin' : 'Match admin'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateHome}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 border border-white/10 font-tech text-[11px] font-bold uppercase tracking-[0.16em] text-[#A1A1AA] hover:text-white hover:border-[#E63946]/50 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#E63946]" />
            <span>Public site</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 pl-3 pr-5 py-2 bg-[#E11D2E] hover:bg-[#F0283A] font-tech text-[11px] font-bold uppercase tracking-[0.16em] text-white transition-colors clip-slant"
            title="Log Out & Invalidate Session"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {settings?.siteShutdown === true && (
        <div className="px-4 sm:px-6 py-2 bg-[#E11D2E] font-tech text-xs font-bold tracking-wide text-white">
          The website is shut down. Visitors only see the intro. Turn it back on in Settings.
        </div>
      )}

      <div className="flex-1 flex flex-col md:flex-row relative">
        {/* SIDEBAR (desktop) */}
        <aside className="hidden md:flex flex-col w-64 bg-[#070707] border-r border-white/[0.08] flex-shrink-0 relative overflow-hidden">
          <img
            src="/assets/brand/wow-mark.png"
            alt=""
            aria-hidden="true"
            className="absolute -left-10 bottom-10 h-72 w-auto opacity-[0.05] pointer-events-none"
          />
          <div className="px-5 pt-6 pb-3 flex items-center gap-3 font-tech text-[10px] font-bold uppercase tracking-[0.28em] text-[#E63946]">
            Modules <span className="h-px flex-1 bg-white/10" />
          </div>

          <nav className="relative flex-1 px-3 space-y-1">
            {navItems.map((item, i) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              const isLocked = item.superOnly && !isSuperAdmin;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (!isLocked) onSelectTab(item.id);
                  }}
                  className={`group relative w-full flex items-center justify-between pl-4 pr-3 py-3 font-tech text-[12px] font-bold uppercase tracking-[0.14em] transition-all text-left ${
                    isActive
                      ? 'bg-gradient-to-r from-[#E11D2E] to-[#8B0A14] text-white'
                      : isLocked
                      ? 'opacity-35 cursor-not-allowed text-[#71717A]'
                      : 'text-[#A1A1AA] hover:bg-white/[0.04] hover:text-white'
                  }`}
                  style={isActive ? { clipPath: 'polygon(0 0, 100% 0, calc(100% - 12px) 100%, 0 100%)' } : undefined}
                >
                  <span className="flex items-center gap-3">
                    <span className={`font-impact text-sm font-normal w-5 ${isActive ? 'text-white/70' : 'text-[#3F3F46] group-hover:text-[#E63946]'}`}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : isLocked ? 'text-[#52525B]' : 'text-[#E63946]'}`} />
                    <span>{item.label}</span>
                  </span>
                  {isActive && <span className="w-1.5 h-1.5 bg-white rotate-45 mr-2" />}
                </button>
              );
            })}
          </nav>

          <div className="relative m-3 mt-6 p-4 border border-white/[0.07] bg-black/50">
            <div className="flex items-center justify-between mb-2">
              <span className="font-tech text-[9px] uppercase font-bold text-[#71717A] tracking-[0.24em]">Access level</span>
              <span
                className={`font-tech text-[9px] font-bold px-2 py-0.5 uppercase tracking-[0.16em] ${
                  isSuperAdmin ? 'bg-[#E11D2E] text-white' : 'bg-amber-400 text-black'
                }`}
              >
                {isSuperAdmin ? 'Super' : 'Referee'}
              </span>
            </div>
            <p className="font-tech text-[11px] text-[#71717A] leading-relaxed">
              {isSuperAdmin
                ? 'Full control over registrations, settings and the tournament bracket.'
                : 'Referee access: match results, scores and walkovers only.'}
            </p>
          </div>
        </aside>

        {/* MOBILE DRAWER */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#070707] border-b border-white/10 p-3 space-y-1 z-30">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              const isLocked = item.superOnly && !isSuperAdmin;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (!isLocked) {
                      onSelectTab(item.id);
                      setMobileMenuOpen(false);
                    }
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 font-tech text-sm font-bold uppercase tracking-[0.12em] ${
                    isActive ? 'bg-[#E11D2E] text-white' : isLocked ? 'opacity-40 text-[#71717A]' : 'text-[#D4D4D8] bg-white/[0.03]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#E63946]'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                onNavigateHome();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 font-tech text-sm font-bold uppercase tracking-[0.12em] text-[#A1A1AA] border border-white/10"
            >
              <ExternalLink className="w-4 h-4 text-[#E63946]" />
              <span>Public site</span>
            </button>
          </div>
        )}

        {/* WORKSPACE */}
        <main className="relative flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full isolate">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-80 -z-10 bg-tech-grid opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          {children}
        </main>
      </div>
    </div>
  );
};
