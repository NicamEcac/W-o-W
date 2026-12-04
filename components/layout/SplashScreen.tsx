import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface SplashScreenProps {
  onComplete?: () => void;
  forceShow?: boolean;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  forceShow = false,
}) => {
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (forceShow) return true;
    const hasSeen = sessionStorage.getItem('wow_splash_completed');
    return !hasSeen;
  });

  useEffect(() => {
    if (!isVisible) {
      if (onComplete) onComplete();
      return;
    }

    // Run animation sequence for ~1.5s total duration
    const timer = setTimeout(() => {
      setIsVisible(false);
      try {
        sessionStorage.setItem('wow_splash_completed', 'true');
      } catch {
        // Safe fallback if sessionStorage is blocked
      }
      if (onComplete) onComplete();
    }, 1500);

    return () => clearTimeout(timer);
  }, [isVisible, onComplete]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="splash-screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: 'easeInOut' } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#050505] select-none pointer-events-none"
        >
          {/* Subtle Ambient Crimson Glow */}
          <div className="absolute w-96 h-96 rounded-full bg-[#C1121F]/15 blur-[120px] pointer-events-none" />

          {/* Center Brand Group */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{
              opacity: 1,
              scale: [0.92, 1, 1.02],
              transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] },
            }}
            className="relative z-10 flex flex-col items-center text-center px-4"
          >
            {/* Logo Emblem Placeholder */}
            <div className="relative mb-5 flex items-center justify-center">
              <div className="absolute inset-0 rounded-2xl bg-[#C1121F]/30 blur-xl animate-pulse" />
              <div className="relative w-20 h-20 rounded-2xl bg-[#121212] border border-[#C1121F]/50 p-2.5 flex items-center justify-center shadow-[0_0_40px_rgba(193,18,31,0.3)]">
                <img
                  src="/assets/whispers-of-war-logo.png"
                  alt="Whispers of War"
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>
            </div>

            {/* Tournament Title */}
            <h1 className="text-3xl sm:text-4xl font-extrabold uppercase tracking-wider text-white font-display">
              WHISPERS <span className="text-[#E63946]">OF WAR</span>
            </h1>

            {/* Organizer Subtitle */}
            <p className="mt-2 text-xs sm:text-sm font-semibold tracking-[0.25em] text-[#A1A1AA] uppercase">
              INFINITY LK ESPORTS
            </p>

            {/* Crimson Progress Indicator */}
            <div className="mt-7 w-32 h-[3px] bg-white/10 rounded-full overflow-hidden">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{
                  repeat: Infinity,
                  duration: 0.9,
                  ease: 'easeInOut',
                }}
                className="w-full h-full bg-gradient-to-r from-transparent via-[#E63946] to-transparent shadow-[0_0_8px_#E63946]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
