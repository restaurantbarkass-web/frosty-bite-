import React, { Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, Crown, Instagram, Sparkles, User, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from '../Button';

const StoryCard = React.lazy(() => import('../StoryCard').then((m) => ({ default: m.StoryCard })));

export type ShareStoryType = 'avatar' | 'rank' | 'personality';

interface ShareStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  shareType: ShareStoryType;
  onShareTypeChange: (type: ShareStoryType) => void;
  isSharing: boolean;
  onShare: () => void;
  storyRef: React.RefObject<HTMLDivElement | null>;
  user: {
    name?: string;
    avatar?: string;
    avatar_url?: string;
    avatarSvg?: string;
  };
  userData?: {
    avatar_vibe?: string;
    title?: string;
    points?: number;
    badge_tier?: string;
  } | null;
}

export const ShareStoryModal: React.FC<ShareStoryModalProps> = ({
  isOpen,
  onClose,
  shareType,
  onShareTypeChange,
  isSharing,
  onShare,
  storyRef,
  user,
  userData,
}) => (
  <>
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-stone-950/60 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-lg bg-white border border-stone-200/90 rounded-[2.5rem] shadow-2xl p-6 sm:p-8 overflow-hidden"
          >
            <div className="relative z-10 space-y-6 sm:space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">Share to Story</h3>
                  <p className="text-xs text-stone-500 font-black uppercase tracking-[0.2em] mt-1">Select Card Style</p>
                </div>
                <button
                  onClick={onClose}
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 hover:text-stone-900 transition-colors cursor-pointer"
                >
                  <X size={22} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:gap-4">
                {(['avatar', 'rank', 'personality'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => onShareTypeChange(type)}
                    className={cn(
                      'p-4 sm:p-5 rounded-2xl border transition-all flex items-center justify-between group cursor-pointer',
                      shareType === type ? 'bg-orange-50/80 border-[#E76A54]' : 'bg-stone-50 border-stone-200/80 hover:bg-stone-100'
                    )}
                  >
                    <div className="flex items-center gap-3.5 sm:gap-4">
                      <div
                        className={cn(
                          'w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105',
                          shareType === type ? 'bg-[#E76A54] text-white' : 'bg-white text-stone-600 border border-stone-200'
                        )}
                      >
                        {type === 'avatar' && <User size={20} />}
                        {type === 'rank' && <Crown size={20} />}
                        {type === 'personality' && <Sparkles size={20} />}
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold uppercase tracking-wider text-stone-900">
                          {type === 'avatar' ? 'Foodie Identity' : type === 'rank' ? 'Loyalty Progress' : 'AI Food Personality'}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                          9:16 Instagram Ready
                        </p>
                      </div>
                    </div>
                    <ChevronRight size={18} className={cn(shareType === type ? 'text-primary' : 'text-stone-400')} />
                  </button>
                ))}
              </div>

              <Button
                onClick={onShare}
                disabled={isSharing}
                variant="primary"
                className="w-full py-4 sm:py-5 rounded-2xl text-xs sm:text-sm font-black tracking-wider uppercase shadow-md shadow-orange-500/20 cursor-pointer"
              >
                {isSharing ? (
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    GENERATING...
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2.5">
                    <Instagram size={18} />
                    GENERATE & SHARE
                  </div>
                )}
              </Button>

              <p className="text-[10px] text-center text-stone-500 font-bold uppercase tracking-widest leading-relaxed">
                Generates a vertical card <br /> perfect for Instagram Stories.
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    {isOpen && (
      <div className="fixed -left-[2000px] top-0 pointer-events-none" aria-hidden="true">
        <div ref={storyRef}>
          <Suspense fallback={null}>
            <StoryCard
              user={{
                name: user.name,
                avatar: user.avatar,
                avatar_url: user.avatar_url,
                avatarSvg: user.avatarSvg,
                vibe: userData?.avatar_vibe,
                title: userData?.title,
                level: Math.floor((userData?.points || 0) / 100) + 1,
                points: userData?.points || 0,
                tier: userData?.badge_tier || 'Foodie Starter',
              }}
              type={shareType}
            />
          </Suspense>
        </div>
      </div>
    )}
  </>
);

export default ShareStoryModal;
