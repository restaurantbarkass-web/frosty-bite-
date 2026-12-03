import React from 'react';
import { cn } from '../../lib/utils';

interface LuxuryCrownIconProps {
  size?: number;
  className?: string;
  fill?: string;
}

export const LuxuryCrownIcon: React.FC<LuxuryCrownIconProps> = ({
  size = 16,
  className,
  fill = '#F59E0B',
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      aria-hidden="true"
      className={cn('shrink-0 drop-shadow-[0_1px_1px_rgba(28,25,23,0.4)]', className)}
    >
      <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
    </svg>
  );
};

export default LuxuryCrownIcon;
