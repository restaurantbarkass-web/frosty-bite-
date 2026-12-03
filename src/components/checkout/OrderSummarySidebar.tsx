import React from 'react';
import { AlertTriangle, ShieldCheck, ShoppingBag } from 'lucide-react';
import { OptimizedImage } from '../ui/OptimizedImage';
import { SwipeToConfirm } from './SwipeToConfirm';

interface OrderSummarySidebarProps {
  cart: any[];
  subtotal: number;
  appliedCoupon: any;
  discountAmount: number;
  isPickupOnly: boolean;
  deliveryFee: number;
  finalPrice: number;
  hasLocation: boolean;
  isInServiceArea: boolean;
  availabilityWarning: string | null | undefined;
  isOrderingOpen: boolean;
  isOrdering: boolean;
  paymentMethod: 'upi' | 'cod';
  onConfirmOrder: () => void;
}

export const OrderSummarySidebar: React.FC<OrderSummarySidebarProps> = React.memo(
  ({
    cart,
    subtotal,
    appliedCoupon,
    discountAmount,
    isPickupOnly,
    deliveryFee,
    finalPrice,
    hasLocation,
    isInServiceArea,
    availabilityWarning,
    isOrderingOpen,
    isOrdering,
    paymentMethod,
    onConfirmOrder,
  }) => {
    const disabled = !isOrderingOpen || !isInServiceArea || !!availabilityWarning;
    const disabledReason = !isOrderingOpen
      ? 'Orders are currently closed'
      : !isInServiceArea
        ? 'Location Out of Boundary'
        : availabilityWarning
          ? 'Check Schedule Date'
          : undefined;

    return (
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white rounded-3xl border border-stone-200/80 p-6 md:p-7 shadow-xs space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-stone-100 pb-4">
            <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">Order Summary</h3>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600">
              {cart.length} {cart.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
            {cart.map((item) => (
              <div key={item.id} className="flex gap-3.5 items-center group">
                <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-stone-100 bg-stone-50">
                  <OptimizedImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-stone-900 truncate">{item.name}</h4>
                    {appliedCoupon?.eligible_product_ids?.includes(item.id) && (
                      <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded">
                        Offer Item
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500 font-medium">Qty: {item.quantity}</p>
                  <p className="text-xs font-bold text-[#E76A54] mt-0.5">₹{item.price * item.quantity}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-stone-100 space-y-2.5">
            <div className="flex justify-between items-center text-xs font-medium text-stone-600">
              <span>Subtotal</span>
              <span className="font-semibold text-stone-900">₹{subtotal}</span>
            </div>
            {appliedCoupon && (
              <div className="space-y-0.5">
                <div className="flex justify-between items-center text-xs font-semibold text-emerald-600">
                  <span>
                    Discount ({appliedCoupon.code}
                    {appliedCoupon.campaign_title ? ` • ${appliedCoupon.campaign_title}` : ''})
                  </span>
                  <span>-₹{discountAmount}</span>
                </div>
                {appliedCoupon.eligible_product_ids && appliedCoupon.eligible_product_ids.length > 0 && (
                  <p className="text-[10px] text-stone-400 text-left">
                    * Applied strictly to eligible campaign items in your cart
                  </p>
                )}
              </div>
            )}
            <div className="flex justify-between items-center text-xs font-medium text-stone-600">
              <span>{isPickupOnly ? 'Fulfillment' : 'Delivery'}</span>
              {isPickupOnly ? (
                <span className="text-amber-700 font-bold flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  <ShoppingBag size={11} /> PICKUP (FREE)
                </span>
              ) : deliveryFee === 0 ? (
                <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  FREE
                </span>
              ) : (
                <span className="font-semibold text-stone-900">₹{deliveryFee}</span>
              )}
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-stone-100">
              <span className="text-sm font-bold text-stone-900">Total Payable</span>
              <span className="text-2xl font-black text-stone-900 tracking-tight">₹{finalPrice}</span>
            </div>
          </div>

          {!isPickupOnly && hasLocation && !isInServiceArea && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-2xl space-y-1">
              <div className="flex items-center gap-2">
                <AlertTriangle size={15} />
                <span className="font-bold text-xs">Out of Delivery Boundary</span>
              </div>
              <p className="text-[11px] leading-relaxed text-stone-600 font-normal">
                The chosen map pin coordinate lies outside Frosty Bite's active delivery boundaries. Please adjust your
                address marker on the map selector.
              </p>
            </div>
          )}

          {availabilityWarning && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl space-y-1">
              <div className="flex items-center gap-2">
                <AlertTriangle size={15} />
                <span className="font-bold text-xs">Availability Warning</span>
              </div>
              <p className="text-[11px] leading-relaxed text-stone-600 font-normal">{availabilityWarning}</p>
            </div>
          )}

          <SwipeToConfirm
            id="checkout-action-btn"
            paymentMethod={paymentMethod}
            amount={finalPrice}
            onConfirm={onConfirmOrder}
            isProcessing={isOrdering}
            disabled={disabled}
            disabledReason={disabledReason}
          />

          <div className="flex items-center justify-center gap-1.5 text-stone-400">
            <ShieldCheck size={14} className="text-emerald-600" />
            <span className="text-[10px] font-bold uppercase tracking-wider">100% Secure Checkout</span>
          </div>
        </div>
      </div>
    );
  }
);

OrderSummarySidebar.displayName = 'OrderSummarySidebar';
