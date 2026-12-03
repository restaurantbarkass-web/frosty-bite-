import React, { useEffect, useRef, useState } from 'react';
import { UNIVERSAL_LOGO_URL } from '../constants/logo';
import { usePerformanceTier } from '../context/PerformanceTierContext';

interface Particle {
  id: string;
  image: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

const FlyingParticle: React.FC<{
  particle: Particle;
  onComplete: (id: string) => void;
}> = ({ particle, onComplete }) => {
  const elRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el || typeof el.animate !== 'function') {
      const t = window.setTimeout(() => onComplete(particle.id), 400);
      return () => window.clearTimeout(t);
    }

    const midX = (particle.startX + particle.endX) / 2;
    const midY = Math.min(particle.startY, particle.endY) - 120;

    const anim = el.animate(
      [
        {
          transform: `translate3d(${particle.startX - 24}px, ${particle.startY - 24}px, 0) scale(0.6) rotate(0deg)`,
          opacity: 0.2,
        },
        {
          transform: `translate3d(${midX - 24}px, ${midY - 24}px, 0) scale(1.35) rotate(180deg)`,
          opacity: 1,
          offset: 0.45,
        },
        {
          transform: `translate3d(${particle.endX - 16}px, ${particle.endY - 16}px, 0) scale(0.3) rotate(360deg)`,
          opacity: 0,
        },
      ],
      {
        duration: 780,
        easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
        fill: 'forwards',
      }
    );

    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      onComplete(particle.id);
    };

    anim.onfinish = done;
    anim.oncancel = done;
    const safety = window.setTimeout(done, 850);

    return () => {
      window.clearTimeout(safety);
      try {
        anim.cancel();
      } catch {}
    };
  }, [particle, onComplete]);

  return (
    <div
      ref={elRef}
      style={{
        transform: `translate3d(${particle.startX - 24}px, ${particle.startY - 24}px, 0)`,
        willChange: 'transform, opacity',
      }}
      className="fixed top-0 left-0 w-12 h-12 rounded-full border-2 border-primary bg-white p-1 flex items-center justify-center shadow-[0_0_25px_rgba(249,115,22,0.4)]"
    >
      <img
        src={particle.image}
        alt="baked item"
        className="w-full h-full object-cover rounded-full"
        referrerPolicy="no-referrer"
      />
    </div>
  );
};

export const FlyingCartOverlay: React.FC = () => {
  const [particles, setParticles] = useState<Particle[]>([]);
  const { reduceMotion } = usePerformanceTier();

  useEffect(() => {
    const handleFly = (e: any) => {
      const { startX, startY, image } = e.detail || {};
      if (startX === undefined || startY === undefined) return;

      if (reduceMotion) {
        window.dispatchEvent(new CustomEvent('cart-bounce'));
        return;
      }

      const cartBtn =
        document.getElementById('cart-btn-desktop') ||
        document.getElementById('cart-btn-mobile') ||
        document.getElementById('floating-cart-icon');
      const rect = cartBtn?.getBoundingClientRect();

      const endX = rect ? rect.left + rect.width / 2 : window.innerWidth - 60;
      const endY = rect ? rect.top + rect.height / 2 : 40;

      const id = Math.random().toString(36).substring(2, 9) + Date.now();

      setParticles((prev) => [
        ...prev.slice(-3),
        {
          id,
          image: image || UNIVERSAL_LOGO_URL,
          startX,
          startY,
          endX,
          endY,
        },
      ]);
    };

    window.addEventListener('add-to-cart-fly' as any, handleFly);
    return () => {
      window.removeEventListener('add-to-cart-fly' as any, handleFly);
    };
  }, [reduceMotion]);

  const handleAnimationComplete = React.useCallback((id: string) => {
    setParticles((prev) => prev.filter((p) => p.id !== id));
    window.dispatchEvent(new CustomEvent('cart-bounce'));
  }, []);

  if (particles.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[99999] overflow-hidden">
      {particles.map((p) => (
        <FlyingParticle key={p.id} particle={p} onComplete={handleAnimationComplete} />
      ))}
    </div>
  );
};
