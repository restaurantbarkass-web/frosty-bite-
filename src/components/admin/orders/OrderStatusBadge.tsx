import React from 'react';
import { Clock, ShoppingBag, CheckCircle2, Package, Truck, X } from 'lucide-react';
import { Order } from '../../../types';
import { isPickupOrder } from '../../../utils/whatsapp';

interface OrderStatusBadgeProps {
  order: Order;
  isPickupOnlyActive?: boolean;
}

export const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = React.memo(
  ({ order, isPickupOnlyActive }) => {
    const { status, payment_status, payment_method } = order;
    const isPickup = isPickupOnlyActive || isPickupOrder(order);

    if ((payment_method === 'upi' || payment_method === 'online') && order.utr && payment_status !== 'paid') {
      return (
        <div className="flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold bg-amber-50 text-amber-800 border-amber-200 shadow-xs">
          <Clock size={14} />
          {payment_status === 'pending_verification' ? 'Awaiting Verification' : 'Awaiting Payment'}
        </div>
      );
    }

    if (isPickup && (status === 'out_for_delivery' || (status as string) === 'ready')) {
      return (
        <div className="flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold bg-amber-50 text-amber-800 border-amber-200 shadow-xs">
          <ShoppingBag size={14} />
          Ready for Pickup
        </div>
      );
    }

    const styles: Record<string, string> = {
      awaiting_payment: 'bg-stone-100 text-stone-600 border-stone-200 shadow-xs',
      pending: 'bg-amber-50 text-amber-800 border-amber-200/80 shadow-xs',
      confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200/80 shadow-xs',
      assigned: 'bg-sky-50 text-sky-800 border-sky-200/80 shadow-xs',
      preparing: 'bg-sky-50 text-sky-800 border-sky-200/80 shadow-xs',
      out_for_delivery: 'bg-purple-50 text-purple-800 border-purple-200/80 shadow-xs',
      ready: 'bg-amber-50 text-amber-800 border-amber-200/80 shadow-xs',
      delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200/80 shadow-xs',
      cancelled: 'bg-rose-50 text-rose-800 border-rose-200/80 shadow-xs',
    };

    const icons: Record<string, React.ReactNode> = {
      awaiting_payment: <Clock size={14} />,
      pending: <Clock size={14} />,
      confirmed: <CheckCircle2 size={14} />,
      preparing: <Package size={14} />,
      out_for_delivery: <Truck size={14} />,
      ready: <ShoppingBag size={14} />,
      delivered: <CheckCircle2 size={14} />,
      cancelled: <X size={14} />,
    };

    const labels: Record<string, string> = {
      awaiting_payment: 'Awaiting Payment',
      pending: 'Pending',
      confirmed: 'Confirmed (Paid)',
      preparing: 'Preparing',
      out_for_delivery: 'Out for Delivery',
      ready: 'Ready for Pickup',
      delivered: 'Delivered',
      cancelled: 'Cancelled',
    };

    return (
      <div className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold ${styles[status] || styles.pending}`}>
        {icons[status] || icons.pending}
        {labels[status] || labels.pending}
      </div>
    );
  }
);

OrderStatusBadge.displayName = 'OrderStatusBadge';
