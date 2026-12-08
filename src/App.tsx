/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navbar, Footer, SplashScreen } from '@/components/layout';
import {
  HomeView,
  MatchesView,
  BracketsView,
  StandingsView,
  RulesView,
  RegisterView,
  TeamsView,
  TeamDetailsView,
} from '@/components/views';
import { AdminRoot } from '@/components/admin';
import { PopupHost } from '@/components/popups/PopupHost';
import { NavigationItemKey } from '@/types';
import { runStorageCleanup } from '@/lib/storage/quotaManager';
import { resetToInitialMatches } from '@/lib/tournament/store';
import { useAdminStore } from '@/lib/admin/adminStore';

/**
 * The admin portal has no links on the site. It opens only at /admin/dashboard;
 * its other pages (/admin/registrations, ...) open only for someone already logged in.
 */
function opensAdmin(pathname: string): boolean {
  const path = pathname.toLowerCase().replace(/\/+$/, '');
  if (path === '/admin/dashboard') return true;
  if (!path.startsWith('/admin/')) return false;
  try {
    const session = JSON.parse(localStorage.getItem('wow_admin_session_v1') || 'null');
    return Boolean(session?.token) && Number(session.expiresAt) > Date.now();
  } catch {
    return false;
  }
}

export default function App() {
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (path.startsWith('/teams/')) {
        return decodeURIComponent(path.replace('/teams/', ''));
      }
    }
    return null;
  });

  const [currentTab, setCurrentTab] = useState<NavigationItemKey>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      if (opensAdmin(path)) return 'ADMIN';
      if (path === '/register') return 'REGISTER';
      if (path === '/matches') return 'MATCHES';
      if (path === '/brackets') return 'BRACKETS';
      if (path === '/standings') return 'STANDINGS';
      if (path === '/rules') return 'RULES';
      if (path === '/teams' || path.startsWith('/teams/')) return 'TEAMS';
    }
    return 'HOME';
  });
  const [showSplash, setShowSplash] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const handleIntroDone = useCallback(() => setIntroDone(true), []);

  // Website shut down in the admin settings. Logged-in admins still see the site.
  const { settings, isAuthenticated } = useAdminStore();
  const isShutDown = settings?.siteShutdown === true && !isAuthenticated;

  // Proactively reclaim browser storage quota on startup and reset matches on first load
  useEffect(() => {
    // Any other /admin address shows the homepage, under the homepage's address
    if (window.location.pathname.toLowerCase().startsWith('/admin') && !opensAdmin(window.location.pathname)) {
      window.history.replaceState(null, '', '/');
    }
    runStorageCleanup();
    // One-time reset to ensure clean slate with zero published matches as requested
    const RESET_VERSION = 'wow_matches_reset_v7';
    if (typeof window !== 'undefined' && !localStorage.getItem(RESET_VERSION)) {
      resetToInitialMatches();
      localStorage.setItem(RESET_VERSION, 'true');
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.toLowerCase();
      if (opensAdmin(path)) {
        setCurrentTab('ADMIN');
        setSelectedTeamId(null);
      } else if (path === '/register') {
        setCurrentTab('REGISTER');
        setSelectedTeamId(null);
      } else if (path === '/matches') {
        setCurrentTab('MATCHES');
        setSelectedTeamId(null);
      } else if (path === '/brackets') {
        setCurrentTab('BRACKETS');
        setSelectedTeamId(null);
      } else if (path === '/standings') {
        setCurrentTab('STANDINGS');
        setSelectedTeamId(null);
      } else if (path === '/rules') {
        setCurrentTab('RULES');
        setSelectedTeamId(null);
      } else if (path.startsWith('/teams/')) {
        setCurrentTab('TEAMS');
        setSelectedTeamId(decodeURIComponent(window.location.pathname.replace('/teams/', '')));
      } else if (path === '/teams') {
        setCurrentTab('TEAMS');
        setSelectedTeamId(null);
      } else {
        setCurrentTab('HOME');
        setSelectedTeamId(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // While shut down, the homepage plays the intro and every other page goes to the admin login
  useEffect(() => {
    if (isShutDown && currentTab !== 'HOME' && currentTab !== 'ADMIN') {
      window.history.replaceState(null, '', '/admin/dashboard');
      setSelectedTeamId(null);
      setCurrentTab('ADMIN');
    }
  }, [isShutDown, currentTab]);

  const handleNavigate = (tab: NavigationItemKey) => {
    setCurrentTab(tab);
    setSelectedTeamId(null);
    if (typeof window !== 'undefined') {
      const targetPath =
        tab === 'ADMIN'
          ? '/admin/dashboard'
          : tab === 'REGISTER'
          ? '/register'
          : tab === 'TEAMS'
          ? '/teams'
          : tab === 'HOME'
          ? '/'
          : `/${tab.toLowerCase()}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTeam = (teamId: string) => {
    setSelectedTeamId(teamId);
    setCurrentTab('TEAMS');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/teams/${encodeURIComponent(teamId)}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToTeams = () => {
    setSelectedTeamId(null);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/teams');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReplaySplash = () => {
    setShowSplash(true);
  };

  const isAdminMode = currentTab === 'ADMIN';

  const renderActiveView = () => {
    switch (currentTab) {
      case 'ADMIN':
        return <AdminRoot onNavigateHome={() => handleNavigate('HOME')} />;
      case 'HOME':
        return (
          <HomeView
            onNavigate={handleNavigate}
            onTriggerSplash={handleReplaySplash}
          />
        );
      case 'TEAMS':
        if (selectedTeamId) {
          return (
            <TeamDetailsView
              teamId={selectedTeamId}
              onBack={handleBackToTeams}
            />
          );
        }
        return <TeamsView onSelectTeam={handleSelectTeam} />;
      case 'MATCHES':
        return <MatchesView />;
      case 'BRACKETS':
        return <BracketsView />;
      case 'STANDINGS':
        return <StandingsView />;
      case 'RULES':
        return <RulesView />;
      case 'REGISTER':
        return <RegisterView onNavigate={handleNavigate} />;
      default:
        return (
          <HomeView
            onNavigate={handleNavigate}
            onTriggerSplash={handleReplaySplash}
          />
        );
    }
  };

  if (isAdminMode) {
    return (
      <div className="min-h-screen bg-[#050505] text-[#FFFFFF] flex flex-col selection:bg-[#C1121F] selection:text-white relative">
        {renderActiveView()}
      </div>
    );
  }

  if (isShutDown) return <SplashScreen loop />;

  return (
    <div className="min-h-screen bg-[#050505] text-[#FFFFFF] flex flex-col selection:bg-[#C1121F] selection:text-white relative">
      {/* 1. Initial Splash / Loading Screen */}
      <SplashScreen onComplete={handleIntroDone} />

      {/* Force-replayed Splash when triggered by user */}
      {showSplash && (
        <SplashScreen
          forceShow={true}
          onComplete={() => setShowSplash(false)}
        />
      )}

      {/* 2. Global Navigation System */}
      <Navbar currentTab={currentTab} onSelectTab={handleNavigate} />

      {/* 3. Main Application Canvas */}
      <main className="relative flex-1 w-full flex flex-col isolate">
        {/* Shared backdrop behind inner page headers */}
        {currentTab !== 'HOME' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[460px] overflow-hidden -z-10">
            <div className="absolute inset-0 bg-tech-grid opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
            <div
              className="absolute top-0 right-0 h-full w-[70%] sm:w-[45%] bg-gradient-to-br from-[#E11D2E]/35 via-[#7F1D1D]/15 to-transparent [mask-image:linear-gradient(to_bottom,black_30%,transparent)]"
              style={{ clipPath: 'polygon(35% 0, 100% 0, 100% 100%, 0 100%)' }}
            />
            <img
              src="/assets/brand/wow-mark.png"
              alt=""
              className="absolute right-[4%] -top-6 h-[110%] w-auto opacity-[0.12] [mask-image:linear-gradient(to_bottom,black_40%,transparent)]"
            />
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="w-full flex-1 flex flex-col"
          >
            {renderActiveView()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* 4. Global Footer */}
      <Footer onNavigate={handleNavigate} />

      {/* 5. Pop-ups chosen for this page in the admin panel */}
      {introDone && !showSplash && <PopupHost page={currentTab} />}
    </div>
  );
}

