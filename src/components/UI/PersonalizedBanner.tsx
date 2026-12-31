import { motion } from 'framer-motion';
import { useGameStore } from '@/store/useGameStore';

export function PersonalizedBanner() {
  const headline = useGameStore((s) => s.headline);
  const year = useGameStore((s) => s.year);
  const recipientName = useGameStore((s) => s.recipientName);
  const message = useGameStore((s) => s.message);

  return (
    <motion.header
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, ease: 'easeOut' }}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center px-4 w-full max-w-xl"
    >
      <div className="inline-block px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[10px] sm:text-xs tracking-[0.2em] uppercase text-amber-200/90 mb-2">
        For {recipientName || 'You'}
      </div>
      <h1 className="font-script text-4xl sm:text-6xl leading-tight text-amber-100 glow-text">
        {headline} {year}
      </h1>
      <p className="mt-1 text-xs sm:text-sm text-sky-100/85 drop-shadow max-w-md mx-auto">
        {message}
      </p>
    </motion.header>
  );
}
