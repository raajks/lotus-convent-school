import React from 'react';
import { motion } from 'framer-motion';

export type SlideDirection = 'left' | 'right' | 'top' | 'bottom';

interface RevealProps {
  children: React.ReactNode;
  direction?: SlideDirection;
  delay?: number;
  duration?: number;
  className?: string;
  hoverLift?: boolean;
  immediate?: boolean;
}

const DIRECTION_OFFSETS: Record<SlideDirection, { x: number; y: number }> = {
  left: { x: -42, y: 0 },
  right: { x: 42, y: 0 },
  top: { x: 0, y: -32 },
  bottom: { x: 0, y: 36 },
};

/**
 * Reusable directional entrance wrapper for cards & sections.
 * Supports left, right, top, and bottom slide-ins with smooth easing.
 */
export function Reveal({
  children,
  direction = 'bottom',
  delay = 0,
  duration = 0.55,
  className = '',
  hoverLift = false,
  immediate = false,
}: RevealProps) {
  const offset = DIRECTION_OFFSETS[direction];

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, x: offset.x, y: offset.y }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        whileHover={hoverLift ? { y: -4, transition: { duration: 0.2 } } : undefined}
        transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: offset.x, y: offset.y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      whileHover={hoverLift ? { y: -4, transition: { duration: 0.2 } } : undefined}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Cycles through directions across grid cards (left, bottom, right, top)
 * so multi-column cards feel dynamic without jarring motion.
 */
export function directionalPattern(index: number, pattern: SlideDirection[] = ['left', 'bottom', 'right']): SlideDirection {
  return pattern[index % pattern.length];
}
