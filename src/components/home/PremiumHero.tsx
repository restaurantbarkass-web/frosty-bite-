import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, ArrowRight, Crown, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { FoodItem } from '../../types';
import { UNIVERSAL_LOGO_URL } from '../../constants/logo';
import { OptimizedImage } from '../ui/OptimizedImage';

interface PremiumHeroProps {
  featuredItems: FoodItem[];
  onExplore: () => void;
}

export const PremiumHero: React.FC<PremiumHeroProps> = ({ featuredItems, onExplore }) => {
  const navigate = useNavigate();
  const showcaseItems = featuredItems.slice(0, 3);

  return (
    <section className="relative overflow-hidden rounded-3xl sm:rounded-[2rem] border border-[#D8B56D]/30 bg-gradient-to-br from-[#151515] via-[#0B0B0D] to-[#1C1A17] p-6 sm:p-10 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
      {/* Subtle radial gold glow accents (GPU composited) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-25"
        style={{
          background: 'radial-gradient(circle, rgba(216,181,109,0.5) 0%, transparent 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full opacity-20"
        style={{
          background: 'radial-gradient(circle, rgba(155,119,55,0.45) 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Editorial Column */}
        <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1C1A17] border border-[#D8B56D]/40 text-[#F4D99A] shadow-xs mx-auto lg:mx-0">
            <Crown size={13} className="text-[#D8B56D]" />
            <span className="text-[10px] font-black uppercase tracking-[0.26em]">
              Frosty Bite Atelier • Luxury Collection
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-white">
            Couture Creations,{' '}
            <span className="bg-gradient-to-r from-[#9B7737] via-[#F4D99A] to-[#D8B56D] bg-clip-text text-transparent">
              Crafted in Gold &amp; Silk
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#B9B2A5] leading-relaxed max-w-xl mx-auto lg:mx-0">
            Small-batch signature celebration cakes and artisanal patisserie masterpieces, finished by hand for unforgettable occasions.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={onExplore}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#9B7737] via-[#D8B56D] to-[#F4D99A] text-[#0B0B0D] font-black text-xs uppercase tracking-[0.18em] shadow-[0_10px_28px_rgba(216,181,109,0.28)] hover:brightness-105 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Explore Collection</span>
              <ArrowRight size={15} strokeWidth={2.5} />
            </motion.button>

            <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#1C1A17]/90 border border-[#D8B56D]/20 text-xs text-[#B9B2A5]">
              <Sparkles size={14} className="text-[#D8B56D]" />
              <span>
                <strong className="text-[#F4D99A] font-bold">{featuredItems.length}</strong>{' '}
                {featuredItems.length === 1 ? 'Exclusive Edition' : 'Exclusive Editions'}
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-[11px] text-[#B9B2A5]/90">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[#D8B56D]" />
              Single-Origin Ingredients
            </span>
            <span className="flex items-center gap-1.5">
              <Sparkles size={14} className="text-[#D8B56D]" />
              Hand-Finished Luxury Packaging
            </span>
          </div>
        </div>

        {/* Right Showcase Column (Only real DB premium items or Atelier Crest) */}
        <div className="lg:col-span-5">
          {showcaseItems.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {showcaseItems.map((item, idx) => (
                <motion.button
                  key={item.id}
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate(`/product/${item.id}`)}
                  className={`group relative overflow-hidden rounded-2xl border border-[#D8B56D]/30 bg-[#1C1A17] text-left cursor-pointer shadow-lg ${
                    idx === 0 && showcaseItems.length !== 2 ? 'col-span-2 aspect-[16/9]' : 'aspect-square'
                  }`}
                >
                  <OptimizedImage
                    src={item.image}
                    alt={item.name}
                    containerClassName="w-full h-full"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/90 via-[#0B0B0D]/20 to-transparent" />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-[#9B7737] via-[#D8B56D] to-[#F4D99A] text-[#0B0B0D] text-[9px] font-black uppercase tracking-wider shadow-sm">
                    ✨ Signature
                  </span>
                  <div className="absolute bottom-2.5 inset-x-3 flex items-end justify-between gap-2">
                    <p className="font-serif text-sm font-bold text-white truncate">{item.name}</p>
                    <span className="text-xs font-black text-[#F4D99A] shrink-0">₹{item.price}</span>
                  </div>
                </motion.button>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-[#D8B56D]/25 bg-[#1C1A17]/80 p-8 text-center">
              <div className="w-20 h-20 rounded-full p-[2px] bg-gradient-to-br from-[#9B7737] via-[#F4D99A] to-[#D8B56D] shadow-[0_0_30px_rgba(216,181,109,0.2)] mb-4">
                <img
                  src={UNIVERSAL_LOGO_URL}
                  alt="Frosty Bite Atelier"
                  className="w-full h-full rounded-full object-cover bg-[#0B0B0D]"
                />
              </div>
              <p className="font-serif text-lg font-bold text-[#F4D99A]">Atelier Reserve</p>
              <p className="text-xs text-[#B9B2A5] mt-1 max-w-[220px]">
                Private-label luxury editions curated exclusively by our head patissier.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default PremiumHero;
