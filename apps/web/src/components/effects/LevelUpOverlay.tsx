import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ParticleBurst } from './ParticleBurst';

interface LevelUpOverlayProps {
  level: number | null;
  onDismiss: () => void;
}

export function LevelUpOverlay({ level, onDismiss }: LevelUpOverlayProps) {
  // Auto-dismiss after 3s
  useEffect(() => {
    if (level === null) return;
    const timer = setTimeout(onDismiss, 3000);
    return () => clearTimeout(timer);
  }, [level, onDismiss]);

  return (
    <AnimatePresence>
      {level !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
          onClick={onDismiss}
        >
          <div className="relative">
            <ParticleBurst count={30} />
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="text-center"
            >
              <p className="font-heading text-6xl font-bold text-rpg-gold drop-shadow-[0_0_30px_rgba(212,160,23,0.5)]">
                LEVEL UP!
              </p>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="mt-2 font-heading text-3xl text-rpg-parchment"
              >
                Level {level}
              </motion.p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
