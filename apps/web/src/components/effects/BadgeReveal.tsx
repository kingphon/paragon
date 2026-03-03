import { motion } from 'motion/react';

interface BadgeRevealProps {
  label: string;
}

export function BadgeReveal({ label }: BadgeRevealProps) {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.3 }}
      className="inline-flex items-center rounded-full border border-rpg-gold/40 px-3 py-1 text-sm text-rpg-gold"
      style={{
        boxShadow: '0 0 20px rgba(212, 160, 23, 0.3)',
      }}
    >
      <motion.span
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className="mr-1"
      >
        ✦
      </motion.span>
      {label}
    </motion.div>
  );
}
