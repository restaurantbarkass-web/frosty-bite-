import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, ChevronDown, Bell } from 'lucide-react';
import { useGeofence } from '../../context/GeofenceContext';
import { useNotifications } from '../../context/NotificationContext';
import { usePerformanceTier } from '../../context/PerformanceTierContext';
import toast from 'react-hot-toast';

export const HomeHeader: React.FC = React.memo(() => {
  const navigate = useNavigate();
  const { detectedCity, detectedState, recheckLocation, isCheckingPosition } = useGeofence();
  const { unreadCount } = useNotifications();
  const { reduceMotion } = usePerformanceTier();
  const [isLocChecking, setIsLocChecking] = useState(false);

  const displayCity = detectedCity || 'Cuttack';
  const displayState = detectedState || 'Odisha';

  const handleLocationClick = async () => {
    try {
      setIsLocChecking(true);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(12);
      }
      if (recheckLocation) {
        toast.loading('Checking delivery zone in ' + displayCity + '...', { id: 'loc-check', duration: 1500 });
        await recheckLocation();
      } else {
        toast.success(`Delivering fresh treats to ${displayCity}, ${displayState}`, { id: 'loc-check' });
      }
    } catch {
      toast.success(`Delivering fresh treats to ${displayCity}, ${displayState}`, { id: 'loc-check' });
    } finally {
      setIsLocChecking(false);
    }
  };

  const handleNotificationClick = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
    navigate('/notifications');
  };

  return (
    <header 
      className="sticky top-0 z-40 px-4 pt-3 pb-2.5 bg-white border-b border-stone-200/90 shadow-2xs"
      style={{ backgroundColor: '#ffffff' }}
    >
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-1">
        {/* Deliver To (Left) */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <div className="shrink-0 text-[#E76A54]">
            <MapPin
              size={16}
              className={`${!reduceMotion && (isCheckingPosition || isLocChecking) ? 'animate-bounce' : ''} text-[#E76A54]`}
              fill="currentColor"
            />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-[9px] font-bold uppercase tracking-wider text-stone-500 leading-none">
                GPS City
              </span>
              <span className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${!reduceMotion ? 'animate-pulse' : ''}`} />
            </div>
            <button 
              type="button"
              onClick={handleLocationClick}
              className="flex items-center gap-0.5 mt-0.5 text-left focus:outline-none cursor-pointer group"
              aria-label="Change delivery location"
            >
              <span className="text-xs font-bold text-stone-900 leading-tight truncate max-w-[110px] sm:max-w-[180px]">
                {displayCity}{displayState ? `, ${displayState}` : ''}
              </span>
              <ChevronDown
                size={12}
                className="text-stone-600 stroke-[2.5] shrink-0 transition-transform group-hover:translate-y-0.5"
              />
            </button>
          </div>
        </div>

        {/* Center: Frosty Bite Branding */}
        <div 
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex flex-col items-center justify-center shrink-0 px-2 text-center cursor-pointer select-none group"
        >
          <span className="font-serif text-[17px] sm:text-[20px] font-bold tracking-tight text-stone-900 leading-none">
            Frosty Bite
          </span>
          <span className="text-[7px] sm:text-[8px] uppercase tracking-[0.24em] text-stone-500 font-bold mt-0.5">
            PURE BITES, PURE JOY
          </span>
        </div>

        {/* Right: Notification Bell Button */}
        <div className="flex justify-end items-center flex-1">
          <button
            type="button"
            onClick={handleNotificationClick}
            className="relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-700 shadow-2xs md:hover:scale-105 active:scale-95 transition-transform cursor-pointer focus:outline-none"
            aria-label="Notifications"
          >
            <Bell size={17} className="stroke-[1.8]" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                {!reduceMotion && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                )}
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500 ring-1 ring-white" />
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
});

HomeHeader.displayName = 'HomeHeader';
