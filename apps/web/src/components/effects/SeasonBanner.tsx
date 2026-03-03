import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BadgeReveal } from './BadgeReveal';

interface SeasonBannerData {
  seasonNumber: number;
  xpEarned: number;
  xpTarget: number;
  badgeEarned: boolean;
}

interface SeasonBannerProps {
  data: SeasonBannerData | null;
  onDismiss: () => void;
}

export function SeasonBanner({ data, onDismiss }: SeasonBannerProps) {
  useEffect(() => {
    if (!data) return;
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [data, onDismiss]);

  return (
    <AnimatePresence>
      {data && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 25 }}
          onClick={onDismiss}
          className="fixed left-1/2 top-4 z-50 -translate-x-1/2 cursor-pointer rounded-lg border border-rpg-gold/30 bg-rpg-dark/95 px-8 py-4 text-center backdrop-blur-sm"
        >
          <p className="font-heading text-2xl text-rpg-gold">
            Season {data.seasonNumber} Complete!
          </p>
          <p className="mt-1 text-sm text-rpg-parchment/60">
            {data.xpEarned} / {data.xpTarget} XP
          </p>
          {data.badgeEarned && (
            <div className="mt-2">
              <BadgeReveal label="Season Badge" />
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
