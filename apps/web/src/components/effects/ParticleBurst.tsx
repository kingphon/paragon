import { useMemo } from 'react';
import { motion } from 'motion/react';

interface Particle {
  id: number;
  angle: number;
  distance: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
}

const COLORS = ['#D4A017', '#F97316', '#C89A3C', '#E8C547', '#A855F7'];

export function ParticleBurst({ count = 20 }: { count?: number }) {
  const particles = useMemo<Particle[]>(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        angle: (360 / count) * i + Math.random() * 20 - 10,
        distance: 80 + Math.random() * 120,
        size: 3 + Math.random() * 5,
        delay: Math.random() * 0.2,
        duration: 1 + Math.random() * 0.5,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      })),
    [count],
  );

  return (
    <div className="pointer-events-none absolute inset-0">
      {particles.map((p) => {
        const rad = (p.angle * Math.PI) / 180;
        const tx = Math.cos(rad) * p.distance;
        const ty = Math.sin(rad) * p.distance;

        return (
          <motion.div
            key={p.id}
            initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            animate={{ opacity: 0, x: tx, y: ty, scale: 0 }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              ease: 'easeOut',
            }}
            className="absolute left-1/2 top-1/2 rounded-full"
            style={{
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              marginLeft: -p.size / 2,
              marginTop: -p.size / 2,
            }}
          />
        );
      })}
    </div>
  );
}
