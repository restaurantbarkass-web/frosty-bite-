import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Camera, Crown } from 'lucide-react';
import { cn } from '../../lib/utils';

const BAKERY_PROPS: Record<string, string> = {
  croissant: '🥐',
  cupcake: '🧁',
  chef_hat: '👩‍🍳',
  coffee_mug: '☕',
  whisk: '🥣',
  cake_slice: '🍰',
};

export const GlowingAvatar = ({
  src,
  name,
  svg,
  config,
  onEdit,
  avatarUrl,
}: {
  src: string;
  name: string;
  svg?: string;
  config?: any;
  onEdit?: () => void;
  avatarUrl?: string;
}) => {
  const currentProp = config?.options?.bakeryTheme?.[0] || 'none';
  const isAI = !!avatarUrl;
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl, src]);

  const initials = name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : 'FB';
  const finalImage = isAI ? avatarUrl : src;

  return (
    <div className="relative group perspective-1000">
      <div className="absolute -inset-2 bg-gradient-to-r from-orange-500 via-pink-500 to-amber-500 rounded-full blur-md opacity-75 group-hover:opacity-100 transition-all duration-700 animate-pulse" />
      <div className="absolute -inset-1 bg-gradient-to-tr from-orange-400 via-amber-300 to-pink-500 rounded-full opacity-60 group-hover:scale-105 transition-transform duration-500" />

      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        onClick={onEdit}
        className="relative w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-full p-1 bg-gradient-to-br from-white via-amber-100 to-orange-200 overflow-hidden cursor-pointer shadow-2xl border-4 border-white/90 backdrop-blur-md"
      >
        {!imgError && finalImage ? (
          <img
            src={finalImage}
            alt={name}
            className="w-full h-full object-cover rounded-full transition-transform duration-500 group-hover:scale-110"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
          />
        ) : svg ? (
          <div
            className="w-full h-full scale-125 translate-y-3 rounded-full overflow-hidden"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <div className="w-full h-full rounded-full bg-gradient-to-tr from-orange-600 via-amber-500 to-pink-600 flex items-center justify-center text-white font-black text-2xl sm:text-3xl md:text-4xl shadow-inner tracking-wider">
            {initials}
          </div>
        )}

        {!isAI && currentProp !== 'none' && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full pointer-events-none flex items-center justify-center">
            <span className="text-3xl sm:text-4xl md:text-6xl drop-shadow-2xl animate-bounce-slow mt-12 sm:mt-16 mr-12 sm:mr-16">
              {BAKERY_PROPS[currentProp]}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 rounded-full">
          <Camera size={20} className="text-white drop-shadow-lg mb-1 animate-bounce" />
          <span className="text-[8px] sm:text-[9px] font-black uppercase text-white tracking-widest bg-orange-500/80 px-2 py-0.5 rounded-full border border-white/30">
            Edit Avatar
          </span>
        </div>
      </motion.div>
    </div>
  );
};

export const PremiumBadge = ({
  text,
  icon: Icon,
  color = 'bg-primary/10 text-primary border-primary/20',
}: {
  text: string;
  icon: any;
  color?: string;
}) => (
  <motion.div
    initial={{ scale: 0, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    className={cn(
      'px-3 sm:px-4 py-1.5 rounded-full flex items-center gap-1.5 sm:gap-2 border shadow-xs backdrop-blur-md shrink-0',
      color
    )}
  >
    <Icon size={13} className="shrink-0" />
    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest whitespace-nowrap">
      {text}
    </span>
  </motion.div>
);

export const StatCard = ({
  label,
  value,
  icon: Icon,
  color,
  delay,
  onClick,
}: {
  label: string;
  value: string | number;
  icon: any;
  color: string;
  delay: number;
  onClick?: () => void;
}) => (
  <motion.div
    initial={{ x: 30, opacity: 0 }}
    animate={{ x: 0, opacity: 1 }}
    transition={{ delay, type: 'spring', stiffness: 100 }}
    whileHover={{ y: -4, scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className="min-w-[125px] sm:min-w-[160px] bg-white border border-stone-200/80 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 group cursor-pointer relative overflow-hidden shadow-xs hover:shadow-md hover:border-primary/40 transition-all shrink-0"
  >
    <div
      className={cn(
        'absolute top-0 right-0 p-2 sm:p-4 opacity-5 group-hover:opacity-10 transition-all scale-125 md:scale-150 rotate-12 pointer-events-none',
        color
      )}
    >
      <Icon className="w-8 h-8 sm:w-12 sm:h-12" />
    </div>
    <div
      className={cn(
        'w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-stone-100 flex items-center justify-center mb-2 sm:mb-3 transition-transform group-hover:rotate-12',
        color
      )}
    >
      <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
    </div>
    <div className="min-w-0">
      <h4 className="text-lg sm:text-2xl font-black text-stone-900 tracking-tight tabular-nums mb-0.5 sm:mb-1 truncate">
        {value}
      </h4>
      <div className="flex items-center justify-between gap-1">
        <p className="text-[9px] font-black uppercase tracking-[0.1em] sm:tracking-[0.15em] text-stone-500 group-hover:text-primary transition-colors truncate">
          {label}
        </p>
        {label === 'Wallet' && onClick && (
          <span className="text-[8px] bg-orange-50 text-primary border border-orange-200 px-1 py-0.5 rounded-full uppercase font-black tracking-wider leading-none shrink-0">
            Lock
          </span>
        )}
      </div>
    </div>
    <div className="absolute bottom-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-stone-200 to-transparent" />
  </motion.div>
);

export const LoyaltyProgressRing = ({ percentage }: { percentage: number }) => {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center group">
      <svg className="w-36 h-36 sm:w-48 sm:h-48 transform -rotate-90">
        <circle cx="72" cy="72" r={radius} stroke="currentColor" strokeWidth="10" fill="transparent" className="text-stone-100 sm:hidden" />
        <circle cx="96" cy="96" r="70" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-stone-100 hidden sm:block" />
        <motion.circle
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 2, ease: 'easeOut' }}
          cx="72"
          cy="72"
          r={radius}
          stroke="currentColor"
          strokeWidth="10"
          fill="transparent"
          strokeDasharray={circumference}
          className="text-primary drop-shadow-[0_2px_8px_rgba(231,106,84,0.3)] sm:hidden"
        />
        <motion.circle
          initial={{ strokeDashoffset: 2 * Math.PI * 70 }}
          animate={{ strokeDashoffset: 2 * Math.PI * 70 - (percentage / 100) * (2 * Math.PI * 70) }}
          transition={{ duration: 2, ease: 'easeOut' }}
          cx="96"
          cy="96"
          r="70"
          stroke="currentColor"
          strokeWidth="12"
          fill="transparent"
          strokeDasharray={2 * Math.PI * 70}
          className="text-primary drop-shadow-[0_2px_8px_rgba(231,106,84,0.3)] hidden sm:block"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <Crown size={26} className="text-amber-500 animate-bounce mb-1 sm:w-8 sm:h-8" />
        <span className="text-2xl sm:text-3xl font-black text-stone-900">{percentage}%</span>
        <span className="text-[8px] sm:text-[9px] font-black uppercase text-stone-500 tracking-widest">To Platinum</span>
      </div>
    </div>
  );
};

export const SmartActionCard = ({
  label,
  icon: Icon,
  onClick,
  color = 'bg-white',
}: {
  label: string;
  icon: any;
  onClick?: () => void;
  color?: string;
}) => (
  <motion.button
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className={cn(
      'relative p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-stone-200/80 shadow-xs hover:shadow-md hover:border-primary/40 flex flex-col items-center justify-center gap-2 sm:gap-3 transition-all group overflow-hidden cursor-pointer w-full min-w-0',
      color
    )}
  >
    <div className="absolute inset-0 bg-gradient-to-br from-orange-50/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-stone-100 flex items-center justify-center text-stone-600 group-hover:text-primary group-hover:bg-orange-50 transition-all group-hover:scale-110 shrink-0">
      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
    </div>
    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.05em] sm:tracking-[0.1em] text-stone-700 group-hover:text-stone-900 transition-colors text-center truncate w-full px-0.5">
      {label}
    </span>
    <div className="absolute -bottom-4 -right-4 text-stone-900/[0.03] group-hover:text-primary/[0.06] transition-colors pointer-events-none">
      <Icon className="w-14 h-14 md:w-20 md:h-20" />
    </div>
  </motion.button>
);
