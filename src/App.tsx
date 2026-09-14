/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navbar, Footer, SplashScreen } from '@/components/layout';
import {
  HomeView,
  MatchesView,
  BracketsView,
  StandingsView,
  RulesView,
  RegisterView,
} from '@/components/views';
import { AdminRoot } from '@/components/admin';
import { NavigationItemKey } from '@/types';

export default function App() {
  const [currentTab, setCurrentTab] = useState<NavigationItemKey>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      if (path.startsWith('/admin')) return 'ADMIN';
      if (path === '/register') return 'REGISTER';
      if (path === '/matches') return 'MATCHES';
      if (path === '/brackets') return 'BRACKETS';
      if (path === '/standings') return 'STANDINGS';
      if (path === '/rules') return 'RULES';
    }
    return 'HOME';
  });
  const [showSplash, setShowSplash] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.toLowerCase();
      if (path.startsWith('/admin')) setCurrentTab('ADMIN');
      else if (path === '/register') setCurrentTab('REGISTER');
      else if (path === '/matches') setCurrentTab('MATCHES');
      else if (path === '/brackets') setCurrentTab('BRACKETS');
      else if (path === '/standings') setCurrentTab('STANDINGS');
      else if (path === '/rules') setCurrentTab('RULES');
      else setCurrentTab('HOME');
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = (tab: NavigationItemKey) => {
    setCurrentTab(tab);
    if (typeof window !== 'undefined') {
      const targetPath =
        tab === 'ADMIN'
          ? '/admin/dashboard'
          : tab === 'REGISTER'
          ? '/register'
          : tab === 'HOME'
          ? '/'
          : `/${tab.toLowerCase()}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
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

  return (
    <div className="min-h-screen bg-[#050505] text-[#FFFFFF] flex flex-col selection:bg-[#C1121F] selection:text-white relative">
      {/* 1. Initial Splash / Loading Screen */}
      <SplashScreen />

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
      <main className="flex-1 w-full flex flex-col">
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
    </div>
  );
}

