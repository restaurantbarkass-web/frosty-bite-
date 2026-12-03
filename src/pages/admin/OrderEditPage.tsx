import React, { useState } from 'react';
import { 
  ArrowLeft, Save, Clock, Phone, MapPin, User as UserIcon, Mail, 
  ShoppingBag, Truck, AlertCircle, CheckCircle2, XCircle, 
  Printer, MessageSquare, ExternalLink, RefreshCw, Sparkles, 
  DollarSign, Hash, Check, Copy, AlertTriangle, ChevronRight, ShieldAlert, FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Order } from '../../types';
import { supabaseService } from '../../services/supabaseService';
import { SlideToConfirm } from '../../components/ui/SlideToConfirm';
import { AdminCancellationSuccessModal } from '../../components/admin/AdminCancellationSuccessModal';
import { AdminDeliverySuccessModal } from '../../components/admin/AdminDeliverySuccessModal';
import { AdminReadyPickupSuccessModal } from '../../components/admin/AdminReadyPickupSuccessModal';
import { normalizePhoneNumber, openCancellationWhatsApp, isPickupOrder } from '../../utils/whatsapp';
import { formatOrderId } from '../../utils/orderUtils';
import { triggerOrderStatusNotification } from '../../utils/deviceNotifications';
import { triggerOrderSms } from '../../utils/smsGateway';
import toast from 'react-hot-toast';

interface OrderEditPageProps {
  order: Order;
  onBack: () => void;
  onOrderUpdated?: (updatedOrder: Order) => void;
  onPrintKOT?: (order: Order) => void;
}

export const OrderEditPage: React.FC<OrderEditPageProps> = ({
  order,
  onBack,
  onOrderUpdated,
  onPrintKOT
}) => {
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Form states
  const [customerName, setCustomerName] = useState(order.customer_name || order.customerName || '');
  const [phone, setPhone] = useState(order.phone || '');
  const [email, setEmail] = useState(order.email || '');
  const [address, setAddress] = useState(order.address || '');
  const [notes, setNotes] = useState(order.notes || '');
  const [orderType, setOrderType] = useState<'delivery' | 'pickup'>(order.order_type || 'delivery');
  const [status, setStatus] = useState<Order['status']>(order.status || 'pending');
  const [paymentStatus, setPaymentStatus] = useState<Order['payment_status']>(order.payment_status || 'pending');
  const [paymentMethod, setPaymentMethod] = useState<Order['payment_method']>(order.payment_method || 'cod');
  const [utr, setUtr] = useState(order.utr || '');
  const [estimatedDeliveryTime, setEstimatedDeliveryTime] = useState<string | number>(order.estimated_delivery_time || 30);
  const [cancellationReason, setCancellationReason] = useState(order.cancellation_reason || '');
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showDeliveryWhatsAppModal, setShowDeliveryWhatsAppModal] = useState(false);
  const [showReadyPickupWhatsAppModal, setShowReadyPickupWhatsAppModal] = useState(false);

  // Financial fields
  const [deliveryCharge, setDeliveryCharge] = useState<number>(order.delivery_charge ?? 0);
  const [discount, setDiscount] = useState<number>(order.discount ?? 0);
  const [items, setItems] = useState<any[]>(Array.isArray(order.items) ? [...order.items] : []);

  // Compute calculated subtotal
  const computedSubtotal = items.reduce((sum, item) => {
    const qty = Number(item.quantity) || 1;
    const price = Number(item.price) || 0;
    return sum + (qty * price);
  }, 0);

  const computedTotal = Math.max(0, computedSubtotal + Number(deliveryCharge) - Number(discount));

  const handleFieldChange = (setter: any, value: any) => {
    setter(value);
    setHasChanges(true);
  };

  const handleQuantityChange = (index: number, newQty: number) => {
    if (newQty < 1) return;
    const updated = [...items];
    updated[index] = { ...updated[index], quantity: newQty };
    setItems(updated);
    setHasChanges(true);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) {
      toast.error('An order must have at least one item');
      return;
    }
    const updated = items.filter((_, i) => i !== index);
    setItems(updated);
    setHasChanges(true);
  };

  const handleCopyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      toast.success('Address copied to clipboard!');
    }
  };

  const handleOpenMaps = () => {
    if (address) {
      const query = encodeURIComponent(address);
      window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
    }
  };

  const handleWhatsAppCustomer = () => {
    if (phone) {
      const cleanPhone = phone.replace(/[^0-9]/g, '');
      const formatted = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
      const msg = encodeURIComponent(`Hello ${customerName}, updating you regarding your Frosty Bite order #${formatOrderId(order.id)}...`);
      window.open(`https://wa.me/${formatted}?text=${msg}`, '_blank');
    } else {
      toast.error('No phone number available');
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (status === 'cancelled' && !cancellationReason.trim()) {
      toast.error('Cancellation reason is required when status is set to Cancelled');
      return;
    }

    setSaving(true);

    const finalReason = cancellationReason.trim();

    let finalAddress = address;
    if (orderType === 'pickup' && !finalAddress.includes('[IN-STORE PICKUP]')) {
      finalAddress = `[IN-STORE PICKUP] ${finalAddress}`.trim();
    }

    const updatePayload: any = {
      customer_name: customerName,
      phone: phone,
      email: email,
      address: finalAddress,
      notes: notes,
      status: status,
      payment_status: paymentStatus,
      payment_method: paymentMethod,
      utr: utr || null,
      estimated_delivery_time: estimatedDeliveryTime ? String(estimatedDeliveryTime) : (orderType === 'pickup' ? 'Ready for pickup in 20-30 mins' : '30 mins'),
      cancellation_reason: status === 'cancelled' ? finalReason : null,
      delivery_charge: orderType === 'pickup' ? 0 : deliveryCharge,
      discount: discount,
      subtotal: computedSubtotal,
      total: computedTotal,
      total_amount: computedTotal,
      items: items,
      updated_at: new Date().toISOString()
    };

    try {
      if (status === 'cancelled') {
        await supabaseService.cancelOrder(order.id, finalReason || 'Cancelled via Order Edit Page', 'admin', 'admin');
      }

      await supabaseService.updateData('orders', order.id, updatePayload);

      toast.success('Order details updated successfully!');
      setHasChanges(false);

      // Dispatch Authoritative Push Notification & Automated SMS
      if (order.status !== status) {
        triggerOrderStatusNotification({
          orderId: order.id,
          status: status,
          customReason: status === 'cancelled' ? finalReason : undefined,
          refundAmount: computedTotal,
          deliveryEta: estimatedDeliveryTime ? String(estimatedDeliveryTime) : undefined
        }).catch(err => console.warn('Push notification trigger error:', err));

        // Trigger Phase 3 Automated Order Status SMS
        const isTargetPickup = orderType === 'pickup' || isPickupOrder(order) || String(finalAddress || '').toLowerCase().includes('pickup');
        triggerOrderSms({
          orderId: order.id,
          status: status,
          prevStatus: order.status,
          phone: phone || order.phone,
          customerName: customerName || order.customer_name,
          orderType: isTargetPickup ? 'pickup' : 'delivery'
        }).catch(err => console.warn('[SMS Gateway] Non-blocking OrderEditPage status SMS catch:', err));
      }

      const mergedOrder = { ...order, ...updatePayload };
      if (onOrderUpdated) {
        onOrderUpdated(mergedOrder as Order);
      }

      if (status === 'cancelled') {
        setShowWhatsAppModal(true);
      } else if (order.status !== 'delivered' && status === 'delivered') {
        setShowDeliveryWhatsAppModal(true);
      } else if (orderType === 'pickup' && (order.status !== 'out_for_delivery' && (order.status as string) !== 'ready') && (status === 'out_for_delivery' || (status as string) === 'ready')) {
        setShowReadyPickupWhatsAppModal(true);
      }
    } catch (err: any) {
      console.error('Error updating order:', err);
      toast.error(err.message || 'Failed to update order');
    } finally {
      setSaving(false);
    }
  };

  const statusColors: Record<string, { bg: string; text: string; border: string }> = {
    pending: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' },
    awaiting_payment: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30' },
    confirmed: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
    preparing: { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30' },
    out_for_delivery: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30' },
    delivered: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
    cancelled: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/30' },
  };

  const currStatusStyle = statusColors[status] || statusColors.pending;

  return (
    <div className="fixed inset-0 z-[120] bg-[#FAF8F5] text-stone-900 flex flex-col overflow-hidden font-sans">
      {/* Top Header Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-xl border-b border-stone-200/80 px-4 sm:px-8 py-4 flex items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2.5 rounded-2xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-700 hover:text-stone-900 transition-all active:scale-95 flex items-center gap-2 group cursor-pointer"
          >
            <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-semibold hidden sm:inline">Back to Dashboard</span>
          </button>

          <div className="h-6 w-[1px] bg-stone-200 hidden sm:block" />

          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight flex items-center gap-2">
                Order <span className="font-mono text-[#E76A54]">#{formatOrderId(order.id)}</span>
              </h1>
              <span className={`px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider rounded-full border ${currStatusStyle.bg} ${currStatusStyle.text} ${currStatusStyle.border}`}>
                {status.replace(/_/g, ' ')}
              </span>
              <span className="px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider rounded-full border bg-stone-100 border-stone-200 text-stone-700 flex items-center gap-1">
                {orderType === 'pickup' ? <ShoppingBag size={12} className="text-amber-600" /> : <Truck size={12} className="text-teal-600" />}
                {orderType.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-stone-500 hidden sm:block mt-0.5">
              Created: {order.created_at ? new Date(order.created_at).toLocaleString() : 'N/A'}
            </p>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2.5">
          {onPrintKOT && (
            <button
              type="button"
              onClick={() => onPrintKOT(order)}
              className="p-2.5 sm:px-4 sm:py-2.5 rounded-2xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-700 hover:text-stone-900 text-xs font-bold transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
              title="Print Receipt / KOT"
            >
              <Printer size={16} />
              <span className="hidden md:inline">Print Receipt</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleWhatsAppCustomer}
            className="p-2.5 sm:px-4 sm:py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
            title="WhatsApp Customer"
          >
            <MessageSquare size={16} />
            <span className="hidden md:inline">WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className={`px-5 py-2.5 rounded-2xl font-bold text-xs shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer ${
              hasChanges 
                ? 'bg-[#E76A54] text-white hover:bg-[#d85842] shadow-[#E76A54]/20 animate-pulse' 
                : 'bg-stone-800 text-white hover:bg-stone-700'
            }`}
          >
            {saving ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            <span>{saving ? 'Saving...' : hasChanges ? 'Save Changes *' : 'Save'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Scrollable Container */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-8 max-w-7xl mx-auto w-full space-y-8 pb-32">
        {/* Has Unsaved Changes Notification Banner */}
        <AnimatePresence>
          {hasChanges && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold">
                <AlertTriangle size={18} className="shrink-0 text-amber-600" />
                <span>You have unsaved changes to this order. Remember to click <strong>"Save Changes"</strong>.</span>
              </div>
              <button
                onClick={() => handleSave()}
                className="px-4 py-1.5 rounded-xl bg-[#E76A54] text-white font-bold text-xs hover:bg-[#d85842] transition-all shrink-0 cursor-pointer shadow-xs"
              >
                Save Now
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column (8 cols): Order Status Stepper & Customer Details & Order Items */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Order Lifecycle Status Interactive Stepper */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-stone-200/80 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                    <Sparkles size={18} className="text-[#E76A54]" />
                    Order Status Management
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">
                    Select a status to advance this order's live progress for the customer.
                  </p>
                </div>
              </div>

              {/* Status Quick Toggle Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                {[
                  { key: 'pending', label: 'Pending', icon: Clock },
                  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
                  { key: 'preparing', label: 'Baking', icon: Sparkles },
                  { key: 'out_for_delivery', label: orderType === 'pickup' ? 'Ready Pickup' : 'Dispatched', icon: orderType === 'pickup' ? ShoppingBag : Truck },
                  { key: 'delivered', label: 'Delivered', icon: Check },
                  { key: 'cancelled', label: 'Cancelled', icon: XCircle },
                ].map((st) => {
                  const isSelected = status === st.key;
                  const Icon = st.icon;
                  return (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => handleFieldChange(setStatus, st.key)}
                      className={`p-3 rounded-2xl border text-left flex flex-col gap-1.5 transition-all active:scale-95 cursor-pointer ${
                        isSelected 
                          ? 'bg-[#E76A54]/10 border-[#E76A54] text-[#E76A54] shadow-xs' 
                          : 'bg-stone-50 border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                      }`}
                    >
                      <Icon size={18} className={isSelected ? 'text-[#E76A54]' : 'text-stone-400'} />
                      <span className="text-xs font-bold">{st.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Ready for Pickup WhatsApp Action Banner (Pickup Orders Only) */}
              {orderType === 'pickup' && (status === 'out_for_delivery' || (status as string) === 'ready') && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-amber-800 uppercase tracking-widest flex items-center gap-2">
                        <ShoppingBag size={14} className="text-amber-600" />
                        ✓ Order Ready for Pickup
                      </p>
                      <p className="text-[11px] text-stone-700 mt-0.5">
                        Customer: {customerName} • Order #{formatOrderId(order.id)}
                      </p>
                      <p className="text-[10px] text-stone-500 mt-0.5">
                        Send the "Ready for Pickup" notification directly to the customer via WhatsApp.
                      </p>
                    </div>

                    {phone ? (
                      <button
                        type="button"
                        onClick={() => setShowReadyPickupWhatsAppModal(true)}
                        className="min-h-[44px] px-5 py-3 rounded-xl bg-[#E76A54] hover:bg-[#d85842] text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm shrink-0 active:scale-95"
                      >
                        <MessageSquare size={16} className="fill-current text-white" />
                        <span>📱 Notify Customer on WhatsApp</span>
                      </button>
                    ) : (
                      <div className="bg-amber-100 border border-amber-200 rounded-xl px-3.5 py-2 text-center text-amber-900 text-xs font-bold">
                        ⚠️ No customer phone number available.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Cancellation Reason if Cancelled */}
              {status === 'cancelled' && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-3">
                  <label className="text-xs font-bold text-rose-700 uppercase tracking-widest flex items-center gap-2">
                    <ShieldAlert size={14} className="text-rose-600" />
                    Cancellation Reason
                  </label>
                  <input
                    type="text"
                    value={cancellationReason}
                    onChange={(e) => handleFieldChange(setCancellationReason, e.target.value)}
                    placeholder="e.g. Out of stock ingredients, Customer requested cancellation"
                    className="w-full bg-white border border-rose-300 rounded-xl py-3 px-4 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-rose-500"
                  />
                  <div className="pt-2">
                    <SlideToConfirm
                      onConfirm={async () => {
                        await handleSave();
                      }}
                      label="Slide to Confirm Cancellation"
                      releaseLabel="Release to Confirm Cancel"
                      processingLabel="Saving Cancellation..."
                      successLabel="Order Cancelled!"
                      variant="danger"
                    />
                  </div>
                </div>
              )}

              {/* Ready for Pickup WhatsApp Action (Pickup Orders Only) */}
              {(status === 'out_for_delivery' || status === 'ready') && orderType === 'pickup' && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-amber-800 uppercase tracking-widest flex items-center gap-2">
                        <ShoppingBag size={14} className="text-amber-600" />
                        Order Ready for Pickup
                      </p>
                      <p className="text-[11px] text-stone-600 mt-0.5">
                        Notify customer with official bakery pickup location and map directions via WhatsApp.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowReadyPickupWhatsAppModal(true)}
                      className="px-4 py-2.5 rounded-xl bg-[#E76A54] hover:bg-[#d85842] text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm shrink-0"
                    >
                      <MessageSquare size={14} />
                      <span>📱 Send Ready for Pickup WhatsApp</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Delivery WhatsApp Action if Delivered */}
              {status === 'delivered' && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-emerald-800 uppercase tracking-widest flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600" />
                        Order Marked as Delivered
                      </p>
                      <p className="text-[11px] text-stone-600 mt-0.5">
                        Send delivery confirmation notification directly to customer via WhatsApp.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowDeliveryWhatsAppModal(true)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm shrink-0"
                    >
                      <MessageSquare size={14} />
                      <span>📱 Send Delivery Confirmation</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Customer & Fulfillment Information Editor */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-stone-200/80 shadow-sm space-y-6">
              <h2 className="text-base font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                <UserIcon size={18} className="text-[#E76A54]" />
                Customer & Delivery Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-500 uppercase tracking-widest">Customer Name</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => handleFieldChange(setCustomerName, e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-2xl py-3.5 px-4 text-sm text-stone-900 focus:outline-none focus:border-[#E76A54] transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-500 uppercase tracking-widest">Phone Number</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => handleFieldChange(setPhone, e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-2xl py-3.5 px-4 text-sm text-stone-900 focus:outline-none focus:border-[#E76A54] transition-all"
                    />
                    {phone && (
                      <a
                        href={`tel:${phone}`}
                        className="p-3.5 rounded-2xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-emerald-600 flex items-center justify-center transition-all"
                        title="Call Customer"
                      >
                        <Phone size={18} />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-500 uppercase tracking-widest">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => handleFieldChange(setEmail, e.target.value)}
                    placeholder="customer@example.com"
                    className="w-full bg-stone-50 border border-stone-200 rounded-2xl py-3.5 px-4 text-sm text-stone-900 focus:outline-none focus:border-[#E76A54] transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-500 uppercase tracking-widest">Fulfillment Type</label>
                  <div className="flex bg-stone-100 border border-stone-200 p-1 rounded-2xl">
                    <button
                      type="button"
                      onClick={() => handleFieldChange(setOrderType, 'delivery')}
                      className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        orderType === 'delivery' ? 'bg-[#E76A54] text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      <Truck size={14} /> Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFieldChange(setOrderType, 'pickup')}
                      className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        orderType === 'pickup' ? 'bg-amber-600 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      <ShoppingBag size={14} /> Pickup
                    </button>
                  </div>
                </div>
              </div>

              {/* Delivery Address Field */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-stone-500 uppercase tracking-widest">
                    {orderType === 'pickup' ? 'Store Pickup Location' : 'Delivery Address'}
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleCopyAddress}
                      className="text-xs text-[#E76A54] hover:underline flex items-center gap-1 font-bold cursor-pointer"
                    >
                      <Copy size={12} /> Copy
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenMaps}
                      className="text-xs text-teal-600 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                    >
                      <MapPin size={12} /> Open Maps
                    </button>
                  </div>
                </div>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => handleFieldChange(setAddress, e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-2xl py-3 px-4 text-sm text-stone-900 focus:outline-none focus:border-[#E76A54] transition-all resize-none"
                />
              </div>

              {/* Kitchen / Order Notes */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-stone-500 uppercase tracking-widest">Kitchen & Preparation Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => handleFieldChange(setNotes, e.target.value)}
                  placeholder="e.g. Less sugar, Eggless preparation, Birthday candle required..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-2xl py-3 px-4 text-sm text-stone-900 focus:outline-none focus:border-[#E76A54] transition-all resize-none"
                />
              </div>

              {/* Estimated Delivery Time Editor */}
              <div className="space-y-3 pt-2 border-t border-stone-100">
                <label className="text-xs font-bold text-stone-500 uppercase tracking-widest flex items-center gap-2">
                  <Clock size={14} className="text-amber-600" />
                  Estimated Delivery / Readiness Time
                </label>

                <div className="flex gap-3">
                  <input
                    type="text"
                    value={estimatedDeliveryTime}
                    onChange={(e) => handleFieldChange(setEstimatedDeliveryTime, e.target.value)}
                    placeholder="e.g. 30, 45 mins, 1-2 Days"
                    className="flex-1 bg-stone-50 border border-stone-200 rounded-2xl py-3 px-4 text-sm text-stone-900 font-mono focus:outline-none focus:border-[#E76A54]"
                  />
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap gap-2">
                  {['15 mins', '25 mins', '35 mins', '45 mins', '60 mins', '1-2 Days'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleFieldChange(setEstimatedDeliveryTime, preset)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        String(estimatedDeliveryTime) === preset
                          ? 'bg-amber-50 border-amber-300 text-amber-800'
                          : 'bg-stone-50 border-stone-200 text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Order Items Breakdown & Live Item Management */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-stone-200/80 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                  <ShoppingBag size={18} className="text-[#E76A54]" />
                  Ordered Items ({items.length})
                </h2>
              </div>

              <div className="space-y-4">
                {items.map((item: any, idx: number) => {
                  const qty = Number(item.quantity) || 1;
                  const price = Number(item.price) || 0;
                  const lineTotal = qty * price;

                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-stone-50 border border-stone-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden"
                    >
                      {/* Left: Product Thumbnail & Name & Unit Price */}
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-12 h-12 rounded-xl object-cover border border-stone-200 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-stone-200 flex items-center justify-center shrink-0">
                            <ShoppingBag size={20} className="text-stone-400" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-bold text-stone-900 truncate">{item.name || 'Treat Item'}</h4>
                          <p className="text-xs text-stone-500 font-mono mt-0.5">₹{price} each</p>
                        </div>
                      </div>

                      {/* Right: Quantity Controls, Total & Delete Action */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-200/60">
                        {/* Quantity Counter */}
                        <div className="flex items-center gap-1.5 bg-white border border-stone-200 rounded-xl p-1 shadow-2xs">
                          <button
                            type="button"
                            onClick={() => handleQuantityChange(idx, qty - 1)}
                            className="w-7 h-7 rounded-lg bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-700 flex items-center justify-center font-bold text-xs transition-all cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-7 text-center font-mono font-bold text-xs text-stone-900">{qty}</span>
                          <button
                            type="button"
                            onClick={() => handleQuantityChange(idx, qty + 1)}
                            className="w-7 h-7 rounded-lg bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-700 flex items-center justify-center font-bold text-xs transition-all cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        {/* Total Price */}
                        <div className="text-right min-w-[64px]">
                          <span className="text-sm font-black text-amber-700 font-mono">₹{lineTotal}</span>
                        </div>

                        {/* Remove Action */}
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-all shrink-0 flex items-center justify-center cursor-pointer"
                          title="Remove item"
                        >
                          <XCircle size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Right Column (4 cols): Payment Details & Financial Breakdown Summary */}
          <div className="lg:col-span-4 space-y-8">
            
            {/* Payment Verification & Status Panel */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-stone-200/80 shadow-sm space-y-6">
              <h2 className="text-base font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                <DollarSign size={18} className="text-emerald-600" />
                Payment Info
              </h2>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-500 uppercase tracking-widest">Payment Status</label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => handleFieldChange(setPaymentStatus, e.target.value as any)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-2xl py-3 px-4 text-sm text-stone-900 focus:outline-none focus:border-[#E76A54]"
                  >
                    <option value="pending" className="bg-white text-stone-900">Pending</option>
                    <option value="pending_verification" className="bg-white text-stone-900">Pending Verification (UTR Submitted)</option>
                    <option value="paid" className="bg-white text-stone-900">Paid ✅</option>
                    <option value="failed" className="bg-white text-stone-900">Failed ❌</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-500 uppercase tracking-widest">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => handleFieldChange(setPaymentMethod, e.target.value as any)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-2xl py-3 px-4 text-sm text-stone-900 focus:outline-none focus:border-[#E76A54]"
                  >
                    <option value="upi" className="bg-white text-stone-900">UPI Direct</option>
                    <option value="cod" className="bg-white text-stone-900">Cash on Delivery (COD)</option>
                    <option value="online" className="bg-white text-stone-900">Online Gateway</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-500 uppercase tracking-widest">UTR / Reference No.</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={utr}
                      onChange={(e) => handleFieldChange(setUtr, e.target.value)}
                      placeholder="e.g. 4231238910"
                      className="w-full bg-stone-50 border border-stone-200 rounded-2xl py-3 px-4 text-sm text-stone-900 font-mono focus:outline-none focus:border-[#E76A54]"
                    />
                    <Hash size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400" />
                  </div>
                </div>

                {order.payment_screenshot && (
                  <div className="space-y-2 pt-2">
                    <label className="text-xs font-bold text-stone-500 uppercase tracking-widest">Payment Screenshot</label>
                    <a
                      href={order.payment_screenshot}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3 rounded-2xl bg-stone-50 border border-stone-200 hover:border-[#E76A54] transition-all text-xs font-bold text-[#E76A54] flex items-center justify-between"
                    >
                      <span>View Payment Proof</span>
                      <ExternalLink size={14} />
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Financial Summary & Adjustments */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-stone-200/80 shadow-sm space-y-6">
              <h2 className="text-base font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                <FileText size={18} className="text-[#E76A54]" />
                Financial Summary
              </h2>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center text-stone-500">
                  <span>Items Subtotal</span>
                  <span className="font-mono font-bold text-stone-900 text-sm">₹{computedSubtotal}</span>
                </div>

                <div className="flex justify-between items-center text-stone-500 gap-4">
                  <span>Delivery Charge</span>
                  <input
                    type="number"
                    min="0"
                    value={deliveryCharge}
                    onChange={(e) => handleFieldChange(setDeliveryCharge, Number(e.target.value))}
                    className="w-24 bg-stone-50 border border-stone-200 rounded-xl py-1 px-2 text-right font-mono text-sm text-stone-900 focus:outline-none focus:border-[#E76A54]"
                  />
                </div>

                <div className="flex justify-between items-center text-stone-500 gap-4">
                  <span>Discount</span>
                  <input
                    type="number"
                    min="0"
                    value={discount}
                    onChange={(e) => handleFieldChange(setDiscount, Number(e.target.value))}
                    className="w-24 bg-stone-50 border border-stone-200 rounded-xl py-1 px-2 text-right font-mono text-sm text-emerald-600 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="pt-4 border-t border-stone-100 flex justify-between items-center">
                  <span className="text-sm font-black uppercase text-stone-900">Grand Total</span>
                  <span className="text-xl font-black font-mono text-[#E76A54]">₹{computedTotal}</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleSave()}
                  disabled={saving}
                  className="w-full py-4 rounded-2xl bg-[#E76A54] text-white font-bold text-sm shadow-md hover:bg-[#d85842] transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {saving ? <RefreshCw size={18} className="animate-spin" /> : <Save size={18} />}
                  <span>{saving ? 'Saving Changes...' : 'Save Order Changes'}</span>
                </button>
              </div>
            </div>

          </div>

        </div>
      </main>

      {/* WhatsApp Cancellation Success Modal */}
      <AdminCancellationSuccessModal
        isOpen={showWhatsAppModal}
        onClose={() => setShowWhatsAppModal(false)}
        order={{
          ...order,
          customer_name: customerName,
          phone: phone,
          total: computedTotal,
          status: 'cancelled',
          cancellation_reason: cancellationReason
        }}
        cancellationReason={cancellationReason}
      />

      {/* WhatsApp Delivery Success Modal */}
      <AdminDeliverySuccessModal
        isOpen={showDeliveryWhatsAppModal}
        onClose={() => setShowDeliveryWhatsAppModal(false)}
        order={{
          ...order,
          customer_name: customerName,
          customerName: customerName,
          phone: phone,
          address: address,
          total: computedTotal,
          total_amount: computedTotal,
          status: 'delivered',
          items: items
        }}
      />

      {/* WhatsApp Ready for Pickup Success Modal */}
      <AdminReadyPickupSuccessModal
        isOpen={showReadyPickupWhatsAppModal}
        onClose={() => setShowReadyPickupWhatsAppModal(false)}
        order={{
          ...order,
          customer_name: customerName,
          customerName: customerName,
          phone: phone,
          address: address,
          total: computedTotal,
          total_amount: computedTotal,
          status: 'out_for_delivery',
          order_type: orderType,
          items: items
        }}
      />
    </div>
  );
};
