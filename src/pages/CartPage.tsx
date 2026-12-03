import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCartActions, useCartState } from '../context/CartContext';
import { useMenu } from '../context/MenuContext';
import { usePremiumMode } from '../context/PremiumModeContext';
import { useAppConfig } from '../hooks/useAppConfig';
import { filterProductsByMode, isProductPremium } from '../utils/productModeFilter';
import { cn } from '../lib/utils';
import { OptimizedImage } from '../components/ui/OptimizedImage';
import { LuxuryCrownIcon } from '../components/ui/LuxuryCrownIcon';
import { DynamicFrostyAnimation } from '../components/animations/FrostyVectorAnimations';
import { useMetadata } from '../hooks/useMetadata';
import toast from 'react-hot-toast';

export const CartPage: React.FC = () => {
  const { cart, totalPrice, subtotal, totalItems, appliedCoupon } = useCartState();
  const { updateQuantity, removeFromCart, addToCart } = useCartActions();
  const { items: menuItems } = useMenu();
  const { mode, isPremiumMode } = usePremiumMode();
  const { isOrderingOpen, isPickupOnly } = useAppConfig();
  const navigate = useNavigate();

  useMetadata({
    title: 'Your Bakery Cart | Frosty Bite Bakery',
    description: 'Review your selected freshly baked cakes, pastries, and treats before checkout.',
  });

  // Compute pairing suggestions from already-loaded global MenuContext (zero duplicate network request)
  const suggestions = useMemo(() => {
    const cartIds = new Set(cart.map((item) => item.id));
    return filterProductsByMode(menuItems || [], mode)
      .filter((item) => !cartIds.has(item.id) && item.available !== false)
      .slice(0, 4);
  }, [menuItems, cart, mode]);

  const handleQuickAdd = (e: React.MouseEvent, item: any) => {
    e.stopPropagation();
    addToCart(item);
    toast.success(`Added ${item.name} to cart!`, { duration: 1500 });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 pb-28">
      <header className="sticky top-0 z-40 bg-white border-b border-stone-200 px-4 sm:px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => (window.history.length > 2 ? navigate(-1) : navigate('/'))}
            className="w-10 h-10 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-700 transition-colors cursor-pointer border border-stone-200/80"
            aria-label="Go back"
          >
            <ArrowLeft size={18} strokeWidth={2.2} />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#FFF2EE] flex items-center justify-center text-[#E76A54]">
              <ShoppingBag size={18} strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold font-serif text-stone-900 leading-tight">
                Your Bakery Cart
              </h1>
              <p className="text-xs text-stone-500 font-medium">
                {totalItems} {totalItems === 1 ? 'item' : 'items'} in your box
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-xs font-bold text-[#E76A54] hover:underline cursor-pointer"
          >
            Add more
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {!isOrderingOpen && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-800">
            <AlertTriangle className="text-red-600 shrink-0" size={18} />
            <p className="text-xs font-semibold leading-tight">
              Orders are currently closed for the day. Checkout is temporarily disabled.
            </p>
          </div>
        )}

        {isPickupOnly && (
          <div className="p-3 bg-amber-50/90 border border-amber-200/90 rounded-2xl flex items-center justify-between text-amber-900 shadow-2xs">
            <div className="flex items-center gap-2">
              <Store size={16} className="text-amber-700" />
              <span className="text-xs font-bold">In-Store Bakery Pickup Active</span>
            </div>
            <span className="text-[10px] uppercase font-black px-2 py-0.5 bg-amber-200 rounded-full text-amber-900">
              Pickup Only
            </span>
          </div>
        )}

        {cart.length === 0 ? (
          <div className="bg-white rounded-3xl border border-stone-200/90 p-10 text-center space-y-4 shadow-xs">
            <div className="w-36 h-36 mx-auto">
              <DynamicFrostyAnimation type="empty_cart" className="w-full h-full" />
            </div>
            <div className="space-y-1 max-w-xs mx-auto">
              <h2 className="text-xl font-serif font-bold text-stone-900">Your box is empty</h2>
              <p className="text-xs text-stone-500 leading-relaxed">
                Treat yourself to fresh cakes, cookies, and delicious pastries today!
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/categories')}
              className="px-6 py-3 rounded-xl bg-[#E76A54] hover:bg-[#d65943] text-white font-bold uppercase tracking-wider text-xs shadow-xs transition-colors cursor-pointer"
            >
              Explore Bakery Menu
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {cart.map((item) => {
                const itemIsLuxury = isProductPremium(item);
                return (
                  <div
                    key={item.id}
                    className={cn(
                      'flex items-center gap-3 sm:gap-4 p-3.5 rounded-2xl bg-white transition-colors',
                      itemIsLuxury
                        ? 'border-2 border-[#D8B56D]/75 shadow-[0_6px_20px_rgba(216,181,109,0.22)]'
                        : 'border border-stone-200/90 shadow-2xs'
                    )}
                  >
                    <div
                      onClick={() => navigate(`/product/${item.id}`)}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-stone-100 shrink-0 cursor-pointer border border-stone-200/80"
                    >
                      <OptimizedImage src={item.image} alt={item.name} containerClassName="w-full h-full" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div onClick={() => navigate(`/product/${item.id}`)} className="cursor-pointer min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <h3 className="font-bold text-stone-900 text-sm truncate">{item.name}</h3>
                            {itemIsLuxury && (
                              <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-[#9B7737] via-[#D8B56D] to-[#F4D99A] text-[#1c1917] text-[8px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                                <LuxuryCrownIcon size={10} />
                                <span>PREMIUM</span>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-500">₹{item.price} each</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            removeFromCart(item.id);
                            toast.success(`${item.name} removed`, { duration: 1500 });
                          }}
                          className="text-stone-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                          aria-label="Remove item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-stone-100">
                        <span className="font-black text-[#E76A54] text-sm sm:text-base">
                          ₹{item.price * item.quantity}
                        </span>
                        <div className="flex items-center gap-1.5 bg-stone-50 rounded-xl p-1 border border-stone-200/90">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, -1)}
                            className="w-7 h-7 flex items-center justify-center text-stone-700 hover:bg-stone-200 rounded-lg bg-white border border-stone-200/60 cursor-pointer active:scale-90 transition-transform"
                            aria-label="Decrease quantity"
                          >
                            <Minus size={12} strokeWidth={2.5} />
                          </button>
                          <span className="min-w-[24px] text-center font-black text-stone-900 text-xs tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, 1)}
                            className="w-7 h-7 flex items-center justify-center text-stone-700 hover:bg-stone-200 rounded-lg bg-white border border-stone-200/60 cursor-pointer active:scale-90 transition-transform"
                            aria-label="Increase quantity"
                          >
                            <Plus size={12} strokeWidth={2.5} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {suggestions.length > 0 && (
              <div className="pt-4 border-t border-stone-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Sparkles size={14} className="text-[#E76A54]" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                      You Might Also Like
                    </h2>
                  </div>
                  <span className="text-[11px] text-stone-500">
                    {isPremiumMode ? 'Luxury pairings' : 'Fresh recommendations'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {suggestions.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => navigate(`/product/${item.id}`)}
                      className="bg-white rounded-2xl p-2.5 border border-stone-200/90 shadow-2xs cursor-pointer flex flex-col justify-between"
                    >
                      <div className="relative aspect-square rounded-xl overflow-hidden bg-stone-100 mb-2">
                        <OptimizedImage src={item.image} alt={item.name} containerClassName="w-full h-full" />
                        <button
                          type="button"
                          onClick={(e) => handleQuickAdd(e, item)}
                          className="absolute bottom-1.5 right-1.5 p-1.5 rounded-lg bg-[#E76A54] text-white shadow-xs hover:bg-[#d65943] cursor-pointer active:scale-90 transition-transform"
                          aria-label={`Add ${item.name} to cart`}
                        >
                          <Plus size={13} strokeWidth={3} />
                        </button>
                      </div>
                      <h3 className="text-xs font-bold text-stone-900 truncate">{item.name}</h3>
                      <span className="text-xs font-black text-[#E76A54] mt-0.5">₹{item.price}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-3xl border border-stone-200 p-5 space-y-3 shadow-xs">
              <div className="flex justify-between items-center text-xs text-stone-600 font-medium">
                <span>Subtotal</span>
                <span className="font-bold text-stone-900">₹{subtotal}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between items-center text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200/80">
                  <span className="flex items-center gap-1">
                    <Tag size={12} /> Coupon ({appliedCoupon.code})
                  </span>
                  <span>-₹{subtotal - totalPrice}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-xs text-stone-600 font-medium">
                <span className="flex items-center gap-1">
                  {isPickupOnly ? <Store size={13} /> : <Truck size={13} />}
                  {isPickupOnly ? 'Pickup at Bakery' : 'Delivery Fee'}
                </span>
                <span className="font-bold text-emerald-600 uppercase tracking-wider">FREE</span>
              </div>
              <div className="pt-3 border-t border-stone-200 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold text-stone-900 uppercase tracking-wider block">
                    Total Amount
                  </span>
                  <span className="text-[10px] text-stone-400">(Inclusive of all taxes)</span>
                </div>
                <span className="text-2xl font-black text-[#E76A54]">₹{totalPrice}</span>
              </div>
              <button
                type="button"
                disabled={!isOrderingOpen}
                onClick={() => navigate('/checkout')}
                className="w-full py-4 rounded-2xl bg-[#E76A54] hover:bg-[#d65943] text-white font-bold uppercase tracking-wider text-xs sm:text-sm shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                {isOrderingOpen ? (
                  <>
                    <span>Proceed to Checkout</span>
                    <ArrowRight size={16} strokeWidth={2.5} />
                  </>
                ) : (
                  <span>Orders Closed</span>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CartPage;
