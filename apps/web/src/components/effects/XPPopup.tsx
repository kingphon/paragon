import { motion } from 'motion/react';

interface XPPopupProps {
  xp: number;
  x: number;
  y: number;
  onDone: () => void;
}

export function XPPopup({ xp, x, y, onDone }: XPPopupProps) {
  return (
    <motion.div
      initial={{ opacity: 1, y: 0, scale: 0.8 }}
      animate={{ opacity: 0, y: -60, scale: 1.2 }}
      transition={{ duration: 1.5, ease: 'easeOut' }}
      onAnimationComplete={onDone}
      className="pointer-events-none fixed z-50 font-heading text-xl font-bold text-rpg-gold"
      style={{ left: x, top: y }}
    >
      +{xp} XP
    </motion.div>
  );
}
