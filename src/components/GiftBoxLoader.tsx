import React from 'react';
import { motion } from 'motion/react';
import { Gift } from 'lucide-react';
import { usePerformanceTier } from '../context/PerformanceTierContext';

export const GiftBoxLoader: React.FC = () => {
  const { reduceMotion } = usePerformanceTier();

  return (
    <div className="flex flex-col items-center justify-center p-12">
      <div className="relative">
        <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full scale-150 pointer-events-none" />
        
        <motion.div
          animate={
            reduceMotion
              ? undefined
              : {
                  y: [0, -16, 0],
                  rotate: [0, 10, 0],
                  scale: [1, 1.08, 1],
                }
          }
          transition={
            reduceMotion
              ? undefined
              : { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
          }
          className="relative z-10 w-20 h-20 bg-gradient-to-br from-primary to-orange-600 rounded-3xl flex items-center justify-center shadow-[0_20px_50px_rgba(255,82,0,0.4)] border border-white/20 will-change-transform"
        >
          <Gift size={40} className="text-white drop-shadow-lg" />
        </motion.div>
      </div>
      
      <motion.p 
        initial={{ opacity: 0.2 }}
        animate={reduceMotion ? { opacity: 0.5 } : { opacity: [0.15, 0.45, 0.15] }}
        transition={reduceMotion ? undefined : { duration: 2, repeat: Infinity }}
        className="mt-8 text-[10px] font-black uppercase tracking-[0.6em] text-white/50"
      >
        Unlocking Vault
      </motion.p>
    </div>
  );
};
