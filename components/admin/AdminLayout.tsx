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
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { AdminRole } from '@/types/admin';

export type AdminTab =
  | 'DASHBOARD'
  | 'RESULTS'
  | 'REGISTRATIONS'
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
  const { user, role, logout } = useAdminStore();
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
      label: 'Match Results',
      icon: Swords,
      superOnly: false,
      badge: 'BO3 / Walkover',
    },
    {
      id: 'REGISTRATIONS' as AdminTab,
      label: 'Registrations',
      icon: Users,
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
    <div className="min-h-screen bg-[#050505] text-[#FFFFFF] flex flex-col font-sans selection:bg-[#C1121F] selection:text-white">
      {/* TOP BAR */}
      <header className="h-16 bg-[#0A0A0A] border-b border-white/[0.08] sticky top-0 z-40 px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg bg-[#141414] border border-white/10 text-white hover:text-[#E63946]"
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Tournament Branding */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#E63946] to-[#780000] flex items-center justify-center shadow-[0_0_15px_rgba(230,57,70,0.4)]">
              <ShieldAlert className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold tracking-wider text-sm font-display text-white">
                  WHISPERS OF WAR
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] font-bold border border-[#C1121F]/30 uppercase tracking-widest">
                  ADMIN CONTROL
                </span>
              </div>
              <p className="text-[10px] text-[#A1A1AA] hidden sm:block">
                Infinity LK Esports Tournament Operations Portal
              </p>
            </div>
          </div>
        </div>

        {/* Right Status Meta & User Profile */}
        <div className="flex items-center gap-3 sm:gap-5">
          {/* Live Sri Lanka Time */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111111] border border-white/[0.06] text-xs text-[#A1A1AA]">
            <Clock className="w-3.5 h-3.5 text-[#E63946]" />
            <span>Colombo (GMT+5:30):</span>
            <span className="font-mono text-white font-semibold">{sriLankaTime}</span>
          </div>

          {/* User Role Badge */}
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#111111] border border-white/[0.08]">
            <div
              className={`w-2 h-2 rounded-full ${
                isSuperAdmin ? 'bg-[#E63946] animate-pulse shadow-[0_0_8px_#E63946]' : 'bg-amber-400 shadow-[0_0_8px_#FBBF24]'
              }`}
            />
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold text-white leading-tight">
                {user?.name || 'Administrator'}
              </div>
              <div className="text-[10px] text-[#A1A1AA] flex items-center gap-1 font-mono">
                {user?.role === 'SUPER_ADMIN' ? (
                  <span className="text-[#E63946] font-semibold">SUPER_ADMIN</span>
                ) : (
                  <span className="text-amber-400 font-semibold">MATCH_ADMIN</span>
                )}
              </div>
            </div>
          </div>

          {/* Public Site Link */}
          <button
            type="button"
            onClick={onNavigateHome}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181B] border border-white/10 text-xs text-[#A1A1AA] hover:text-white hover:border-[#E63946]/50 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#E63946]" />
            <span>Public Site</span>
          </button>

          {/* Logout Button */}
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#27080B] hover:bg-[#C1121F] border border-[#C1121F]/40 text-xs text-[#FFA4A4] hover:text-white transition-all font-semibold"
            title="Log Out & Invalidate Session"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* BODY LAYOUT */}
      <div className="flex-1 flex flex-col md:flex-row relative">
        {/* SIDEBAR NAVIGATION (Desktop) */}
        <aside className="hidden md:flex flex-col w-64 bg-[#080808] border-r border-white/[0.08] p-4 flex-shrink-0">
          <div className="mb-4 px-2 py-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#71717A]">
              Navigation Modules
            </span>
          </div>

          <nav className="flex-1 space-y-1.5">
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
                    if (!isLocked) onSelectTab(item.id);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left ${
                    isActive
                      ? 'bg-gradient-to-r from-[#C1121F] to-[#780000] text-white shadow-[0_0_20px_rgba(193,18,31,0.3)]'
                      : isLocked
                      ? 'opacity-40 cursor-not-allowed bg-transparent text-[#71717A]'
                      : 'text-[#D4D4D8] hover:bg-[#141414] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? 'text-white' : isLocked ? 'text-[#71717A]' : 'text-[#E63946]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      className={`text-[9px] px-2 py-0.5 rounded font-mono font-bold uppercase ${
                        isActive
                          ? 'bg-black/40 text-white'
                          : isLocked
                          ? 'bg-white/5 text-[#71717A]'
                          : 'bg-[#C1121F]/15 text-[#E63946]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Role Status Card in Sidebar */}
          <div className="mt-auto pt-4 border-t border-white/[0.08]">
            <div className="p-3 rounded-xl bg-[#0F0F0F] border border-white/[0.06] text-xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] uppercase font-bold text-[#A1A1AA] tracking-wider">
                  Access Level
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    isSuperAdmin
                      ? 'bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30'
                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  }`}
                >
                  {role}
                </span>
              </div>
              <p className="text-[11px] text-[#71717A] leading-relaxed">
                {isSuperAdmin
                  ? 'Full administrative control over registrations, settings, and tournament bracket.'
                  : 'Restricted referee access. Limited strictly to match results, scores, and walkovers.'}
              </p>
            </div>
          </div>
        </aside>

        {/* MOBILE DRAWER */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#0A0A0A] border-b border-white/10 p-4 space-y-2 z-30">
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
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold ${
                    isActive
                      ? 'bg-[#C1121F] text-white'
                      : isLocked
                      ? 'opacity-40 text-[#71717A]'
                      : 'text-[#D4D4D8] bg-[#121212]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-[#E63946]" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                onNavigateHome();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-[#A1A1AA] bg-[#161616]"
            >
              <ExternalLink className="w-4 h-4 text-[#E63946]" />
              <span>Return to Public Site</span>
            </button>
          </div>
        )}

        {/* MAIN ADMIN WORKSPACE CONTENT */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
};
