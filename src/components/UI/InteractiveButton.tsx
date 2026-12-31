import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface InteractiveButtonProps {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  variant?: 'default' | 'primary';
  compactOnMobile?: boolean;
  active?: boolean;
}

export function InteractiveButton({
  label,
  icon,
  onClick,
  variant = 'default',
  compactOnMobile = false,
  active = false,
}: InteractiveButtonProps) {
  const baseClass =
    'flex items-center gap-1.5 px-3 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer touch-manipulation';
  const variantClass =
    variant === 'primary'
      ? 'bg-gradient-to-r from-amber-500/30 to-pink-500/30 border border-amber-300/40 text-amber-50 hover:from-amber-500/45 hover:to-pink-500/45'
      : active
        ? 'bg-white/25 border border-white/40 text-white'
        : 'bg-white/10 border border-white/15 text-slate-100 hover:bg-white/20';

  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      aria-label={label}
      className={`${baseClass} ${variantClass}`}
    >
      {icon}
      <span className={compactOnMobile ? 'hidden sm:inline' : ''}>{label}</span>
    </motion.button>
  );
}
