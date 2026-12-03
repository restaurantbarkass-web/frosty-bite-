import React from 'react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { usePerformanceTier } from '../context/PerformanceTierContext';

interface BrandAnimationProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  onComplete?: () => void;
}

export const BrandAnimation: React.FC<BrandAnimationProps> = ({ 
  className,
  size = 'md',
  onComplete
}) => {
  const { reduceMotion, disableHeavyEffects } = usePerformanceTier();
  const containerSizes = {
    sm: 'h-16',
    md: 'h-32',
    lg: 'h-64'
  };

  const textSizes = {
    sm: 'text-xl',
    md: 'text-4xl',
    lg: 'text-7xl'
  };

  React.useEffect(() => {
    if (onComplete) {
      const timer = setTimeout(onComplete, 2500);
      return () => clearTimeout(timer);
    }
  }, [onComplete]);

  return (
    <div className={cn("flex flex-col items-center justify-center overflow-hidden", containerSizes[size], className)}>
      <div className="relative">
        <motion.div
          initial={reduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: reduceMotion ? 0.01 : 0.5 }}
          className={cn("font-black tracking-tighter italic uppercase flex flex-col items-center leading-none", textSizes[size])}
        >
          <motion.span
            animate={reduceMotion || disableHeavyEffects ? undefined : { x: [-2, 2, -2], opacity: [0.92, 1, 0.92] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="text-white"
          >
            Frosty
          </motion.span>
          <motion.span
            animate={reduceMotion || disableHeavyEffects ? undefined : { x: [2, -2, 2], opacity: [0.9, 1, 0.9] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="text-primary NOT-italic"
          >
            Bite
          </motion.span>
        </motion.div>

        {/* Decorative elements */}
        {!reduceMotion && !disableHeavyEffects && (
          <>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="absolute -inset-4 border border-dashed border-primary/20 rounded-full pointer-events-none"
            />
            
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
              className="absolute -inset-8 border border-dotted border-white/10 rounded-full pointer-events-none"
            />
          </>
        )}
      </div>
      
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: "60%" }}
        transition={{ delay: 0.5, duration: 1 }}
        className="h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent mt-4"
      />
    </div>
  );
};
