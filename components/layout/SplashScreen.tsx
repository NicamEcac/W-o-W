import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface SplashScreenProps {
  onComplete?: () => void;
  forceShow?: boolean;
  /** Website shut down: the intro plays again and again and never closes */
  loop?: boolean;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  forceShow = false,
  loop = false,
}) => {
  const [round, setRound] = useState(0);
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (forceShow || loop) return true;
    const hasSeen = sessionStorage.getItem('wow_splash_completed');
    return !hasSeen;
  });

  useEffect(() => {
    if (loop) {
      const replay = setInterval(() => setRound((r) => r + 1), 3000);
      return () => clearInterval(replay);
    }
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
  }, [isVisible, onComplete, loop]);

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
            key={round}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={
              loop
                ? {
                    opacity: [0, 1, 1, 0],
                    scale: [0.92, 1, 1.02, 1.04],
                    transition: { duration: 2.9, times: [0, 0.25, 0.85, 1], ease: 'easeInOut' },
                  }
                : {
                    opacity: 1,
                    scale: [0.92, 1, 1.02],
                    transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] },
                  }
            }
            className="relative z-10 flex flex-col items-center text-center px-4"
          >
            {/* W emblem */}
            <div className="relative mb-6 flex items-center justify-center">
              <div className="absolute w-40 h-40 rounded-full bg-[#E11D2E]/30 blur-3xl animate-pulse" />
              <img
                src="/assets/brand/wow-mark.png"
                alt=""
                className="relative h-28 sm:h-32 w-auto [filter:drop-shadow(0_0_30px_rgba(225,29,46,0.55))]"
              />
            </div>

            {/* Wordmark */}
            <img
              src="/assets/brand/wow-wordmark-white.png"
              alt="Whispers of War"
              className="h-20 sm:h-24 w-auto"
            />

            {/* Organizer Subtitle */}
            <p className="mt-3 font-tech text-[11px] sm:text-xs font-bold tracking-[0.35em] text-[#A1A1AA] uppercase">
              INFINITY LK ESPORTS
            </p>

            {/* Crimson Progress Indicator */}
            <div className="mt-7 w-40 h-[2px] bg-white/10 overflow-hidden">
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
