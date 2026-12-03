import React from 'react';
import { Cake } from 'lucide-react';
import { cn } from '../../lib/utils';

export const CAKE_OCCASIONS = [
  { id: 'Birthday', label: 'Birthday 🎂' },
  { id: 'Anniversary', label: 'Anniversary 💍' },
  { id: 'Party', label: 'Party / Gathering 🎉' },
  { id: 'Congratulations', label: 'Congratulations 🎓' },
  { id: 'Farewell', label: 'Farewell ✈️' },
  { id: 'Just Cravings', label: 'Sweet Cravings 😋' },
];

interface CakeInscriptionCardProps {
  cakeOccasion: string;
  onCakeOccasionChange: (occasion: string) => void;
  cakeMessage: string;
  onCakeMessageChange: (msg: string) => void;
  includeCandleKnife: boolean;
  onIncludeCandleKnifeChange: (checked: boolean) => void;
  notes: string;
  onNotesChange: (notes: string) => void;
}

export const CakeInscriptionCard: React.FC<CakeInscriptionCardProps> = ({
  cakeOccasion,
  onCakeOccasionChange,
  cakeMessage,
  onCakeMessageChange,
  includeCandleKnife,
  onIncludeCandleKnifeChange,
  notes,
  onNotesChange,
}) => (
  <>
    <div className="pt-4 border-t border-stone-100 text-left space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
          <Cake size={14} className="text-[#E76A54]" /> Cake Message & Celebration (Optional)
        </label>
        <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          Free Customization
        </span>
      </div>

      <div className="space-y-1.5">
        <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">Select Occasion</span>
        <div className="flex flex-wrap gap-1.5">
          {CAKE_OCCASIONS.map((occ) => {
            const isSelected = cakeOccasion === occ.id;
            return (
              <button
                key={occ.id}
                type="button"
                onClick={() => onCakeOccasionChange(occ.id)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider border transition-all cursor-pointer',
                  isSelected
                    ? 'bg-[#E76A54] text-white border-[#E76A54] shadow-xs'
                    : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                )}
              >
                {occ.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">Text to Write on Cake</span>
          <span className="text-[10px] font-mono font-bold text-stone-400">{cakeMessage.length}/50</span>
        </div>
        <input
          type="text"
          maxLength={50}
          placeholder='e.g. "Happy 25th Birthday Sarah! 💖"'
          value={cakeMessage}
          onChange={(e) => onCakeMessageChange(e.target.value)}
          className="w-full h-11 px-4 rounded-xl bg-stone-50 border border-stone-200 text-stone-900 placeholder:text-stone-400 text-xs focus:bg-white focus:outline-none focus:border-[#E76A54] transition-all font-semibold"
        />

        <div className="flex flex-wrap gap-1.5 pt-1">
          {['Happy Birthday 🎉', 'Happy Anniversary 💍', 'Best Wishes ✨', 'Congratulations 🎓'].map((msg) => (
            <button
              key={msg}
              type="button"
              onClick={() => onCakeMessageChange(msg)}
              className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 border border-stone-200 rounded-lg text-[10px] font-medium text-stone-600 hover:text-stone-900 transition-colors cursor-pointer"
            >
              + {msg}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200 hover:bg-stone-100/80 transition-colors cursor-pointer select-none">
        <input
          type="checkbox"
          checked={includeCandleKnife}
          onChange={(e) => onIncludeCandleKnifeChange(e.target.checked)}
          className="w-4 h-4 rounded text-[#E76A54] focus:ring-[#E76A54] border-stone-300 bg-white accent-[#E76A54] cursor-pointer"
        />
        <div className="min-w-0">
          <p className="text-xs font-bold text-stone-800 uppercase tracking-wide">
            Include Free Birthday Candles & Cutting Knife 🕯️🔪
          </p>
          <p className="text-[10px] text-stone-500 font-medium mt-0.5">
            Complimentary accessory pack with your cake order
          </p>
        </div>
      </label>

      {cakeMessage.trim() && (
        <div className="p-3 bg-[#E76A54]/10 border border-[#E76A54]/20 rounded-xl space-y-0.5">
          <p className="text-[10px] font-bold text-[#E76A54] uppercase tracking-wider">🎂 Cake Inscription Preview</p>
          <p className="text-xs font-serif italic text-stone-900 font-medium">"{cakeMessage.trim()}"</p>
        </div>
      )}
    </div>

    <div className="space-y-1.5 pt-2 border-t border-stone-100">
      <label className="text-xs font-bold text-stone-700 uppercase tracking-wider ml-1">Order Notes (Optional)</label>
      <textarea
        rows={2}
        placeholder="Anything else we should know? (e.g. deliver after 5 PM, ring bell twice)"
        className="w-full bg-stone-50 border border-stone-200 focus:border-[#E76A54] focus:bg-white focus:outline-none p-3.5 rounded-2xl transition-all font-medium text-stone-900 placeholder:text-stone-400 text-xs resize-none"
        value={notes}
        onChange={(e) => onNotesChange(e.target.value)}
      />
    </div>
  </>
);
