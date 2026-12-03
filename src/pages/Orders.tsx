import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../context/AuthContext';
import { Order, CartItem } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, ChevronRight, Clock, MapPin, RotateCcw, Plus, AlertCircle, ShieldAlert, Star } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { FrostyAnimation } from '../components/LottiePlayer';
import { LOTTIE_ANIMATIONS } from '../constants/animations';
import { useCart } from '../context/CartContext';
import { CancelOrderModal } from '../components/CancelOrderModal';
import toast from 'react-hot-toast';
import { OptimizedImage } from '../components/ui/OptimizedImage';
import { formatOrderId } from '../utils/orderUtils';
import { OrderSkeleton } from '../components/OrderSkeleton';
import { GuestSessionManager } from '../core/guest/GuestSessionManager';

const formatTimeLeft = (ms: number) => {
  if (ms <= 0) return '00h 00m 00s';
  const seconds = Math.floor((ms / 1000) % 60);
  const minutes = Math.floor((ms / (1000 * 60)) % 60);
  const hours = Math.floor(ms / (1000 * 60 * 60));
  return `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
};

const CancellationCountdown: React.FC<{ createdAt?: string }> = React.memo(({ createdAt }) => {
  const limitTime = (createdAt ? new Date(createdAt).getTime() : 0) + 24 * 60 * 60 * 1000;
  const [timeLeft, setTimeLeft] = useState(() => limitTime - Date.now());

  useEffect(() => {
    const update = () => setTimeLeft(limitTime - Date.now());
    update();
    if (limitTime <= Date.now()) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      update();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [limitTime]);

  if (timeLeft <= 0) return <span>00h 00m 00s remaining</span>;
  return <span>{formatTimeLeft(timeLeft)} remaining</span>;
});
CancellationCountdown.displayName = 'CancellationCountdown';

const Orders: React.FC = () => {
  const { user } = useAuth();
  const { addToCart, reorderItems } = useCart();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Order cancellation state
  const [selectedCancelOrder, setSelectedCancelOrder] = useState<Order | null>(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  const handleCancelSuccess = (updatedOrder: Order) => {
    setOrders(prev => prev.map(o => o.id === updatedOrder.id ? { ...o, ...updatedOrder } : o));
  };


  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Initial state setup: Load cached orders immediately if available for zero-delay offline experience
  useEffect(() => {
    if (!user) {
      try {
        const guestOrders = JSON.parse(localStorage.getItem('frostybite_guest_orders') || '[]');
        if (Array.isArray(guestOrders) && guestOrders.length > 0) {
          setOrders(guestOrders);
          setLoading(false);
        }
      } catch (e) {}
      return;
    }
    const cacheKey = `orders_cache_${user.uid}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        const data = parsed.data || parsed;
        if (Array.isArray(data) && data.length > 0) {
          setOrders(data);
          setLoading(false);
        }
      } catch (e) {
        console.warn('Error reading cached orders:', e);
      }
    }
  }, [user?.uid || user?.id]);

  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      const guestState = GuestSessionManager.get();
      const guestPhone = guestState?.guestProfile?.phone;
      const guestOrders = JSON.parse(localStorage.getItem('frostybite_guest_orders') || '[]');

      if (guestPhone) {
        (async () => {
          try {
            const { data } = await supabase
              .from('orders')
              .select('*')
              .eq('phone', guestPhone)
              .order('created_at', { ascending: false });

            if (data && data.length > 0) {
              const combined = [...data, ...guestOrders];
              const seen = new Set();
              const unique = combined.filter((o: any) => {
                const id = o.id || o.order_id;
                if (!id || seen.has(id)) return false;
                seen.add(id);
                return true;
              });
              setOrders(unique as Order[]);
            } else {
              setOrders(guestOrders as Order[]);
            }
          } catch (e) {
            setOrders(guestOrders as Order[]);
          } finally {
            setLoading(false);
          }
        })();
      } else {
        setOrders(guestOrders as Order[]);
        setLoading(false);
      }
      return;
    }

    const cacheKey = `orders_cache_${user.uid}`;
    let active = true;
    const controller = new AbortController();
    
    const fetchOrders = async () => {
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*')
          .eq('user_id', user.uid)
          .order('created_at', { ascending: false })
          .abortSignal(controller.signal);

        if (!active) return;

        if (error) {
          if (error.code === '22P02') {
            console.warn('Supabase is expecting a UUID but received a Firebase UID. Please update your database schema.');
            if (active) setLoading(false);
            return;
          }
          throw error;
        }
        
        if (data && active) {
          setOrders(data as Order[]);
          localStorage.setItem(cacheKey, JSON.stringify({ data, timestamp: Date.now() }));
        }
      } catch (error: any) {
        if (!active || error?.name === 'AbortError') return;
        console.error('Error fetching orders from Supabase:', error);
        
        // Fallback to cache
        const cached = localStorage.getItem(cacheKey);
        if (cached && active) {
          const parsed = JSON.parse(cached);
          setOrders(parsed.data || parsed);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchOrders();

    // Gentle 45s polling fallback (Realtime channel handles immediate updates)
    const pollInterval = setInterval(() => {
      if (!active || document.hidden) return;
      fetchOrders();
    }, 45000);

    // Set up real-time subscription for order status updates
    const channel = supabase
      .channel(`user_orders_${user.uid}`)
      .on('postgres_changes', { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'orders',
        filter: `user_id=eq.${user.uid}`
      }, (payload) => {
        if (active) {
          setOrders(prev => prev.map(o => o.id === payload.new.id ? { ...o, ...payload.new } : o));
        }
      })
      .subscribe();

    return () => {
      active = false;
      controller.abort();
      clearInterval(pollInterval);
      supabase.removeChannel(channel);
    };
  }, [user?.uid || user?.id]);

  const handleReorderItem = (e: React.MouseEvent, item: any) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Construct FoodItem from Order item
    const foodItem = {
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.image,
      description: item.description || '',
      category: item.category || 'General',
      rating: item.rating || 5,
      stock_quantity: item.stock_quantity || 100,
      available: true
    };

    addToCart(foodItem);
    toast.success(`${item.name} added to cart!`, {
      icon: '🧁',
      style: {
        borderRadius: '16px',
        background: '#18181b',
        color: '#fff',
      }
    });
  };

  const handleReorderAll = (e: React.MouseEvent, order: Order) => {
    e.preventDefault();
    e.stopPropagation();

    if (!order.items || order.items.length === 0) return;

    reorderItems(order.items, { openCart: true });

    toast.success(`Added ${order.items.length} items to your cart!`, {
      icon: '🛍️',
      style: {
        borderRadius: '16px',
        background: '#18181b',
        color: '#fff',
      }
    });
  };

  const getStatusColor = (status: string, hasUtr?: boolean) => {
    if (status === 'pending' && hasUtr) return 'text-amber-700 bg-amber-50 border border-amber-200';
    switch (status) {
      case 'pending': return 'text-amber-700 bg-amber-50 border border-amber-200';
      case 'confirmed': return 'text-blue-700 bg-blue-50 border border-blue-200';
      case 'preparing': return 'text-purple-700 bg-purple-50 border border-purple-200';
      case 'out_for_delivery': return 'text-[#E76A54] bg-[#E76A54]/10 border border-[#E76A54]/20';
      case 'delivered': return 'text-emerald-700 bg-emerald-50 border border-emerald-200';
      case 'cancelled': return 'text-rose-700 bg-rose-50 border border-rose-200';
      default: return 'text-stone-600 bg-stone-100 border border-stone-200';
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    try {
      const date = new Date(timestamp);
      if (isNaN(date.getTime())) return 'N/A';
      return date.toLocaleDateString('en-IN', { 
        day: 'numeric', 
        month: 'short', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return 'N/A';
    }
  };

  if (loading) {
    return <OrderSkeleton />;
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto px-4 py-8 md:py-16 space-y-8"
    >
      <div className="space-y-2">
        <h1 className="text-4xl font-black text-stone-900 tracking-tighter italic uppercase">Order History</h1>
        <p className="text-stone-500 font-medium">Revisit your favorite bakes and tracking details.</p>
        {isOffline && (
          <div className="mt-3 bg-amber-500/10 border border-amber-500/20 text-amber-700 px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2.5 backdrop-blur-md shadow-xs">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span>Offline Mode — Displaying cached order history securely.</span>
          </div>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-[2.5rem] border border-stone-200/80 p-12 md:p-16 text-center space-y-6 shadow-xs">
          <div className="w-56 h-56 mx-auto">
            <FrostyAnimation 
              url={LOTTIE_ANIMATIONS.CAKE}
              className="w-full h-full"
              fallback={
                <motion.div
                  animate={{ 
                    y: [0, -10, 0],
                  }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className="w-full h-full flex items-center justify-center p-8"
                >
                  <ShoppingBag className="text-primary/20 w-48 h-48" strokeWidth={1} />
                </motion.div>
              }
            />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-black text-stone-900 italic tracking-tight uppercase">NO ORDERS YET</h3>
            <p className="text-stone-500 text-sm max-w-xs mx-auto">It seems your history is as empty as a tray after a sale!</p>
          </div>
          <Link 
            to="/" 
            className="inline-block px-10 py-4 bg-primary text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-md shadow-primary/20 hover:scale-105 transition-all"
          >
            Explore Menu
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          <AnimatePresence mode="popLayout">
            {orders.map((order, index) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div className="bg-white rounded-[2.5rem] border border-stone-200/80 shadow-xs hover:border-[#E76A54]/30 overflow-hidden group transition-all">
                  <div className="p-6 md:p-8 space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                          <ShoppingBag size={24} />
                        </div>
                        <div>
                          <div className="flex items-center gap-3">
                            <h4 className="text-lg font-black text-stone-900 tracking-tight uppercase leading-none">Order #{formatOrderId(order.id)}</h4>
                            <span className={cn(
                              "px-2 px-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest h-5 flex items-center",
                              getStatusColor(order.status || 'pending', !!order.utr)
                            )}>
                              {(order.status === 'pending' && order.utr) 
                                ? 'Verifying Payment' 
                                : (order.status || 'pending').replace(/-/g, ' ')}
                            </span>
                          </div>
                          <p className="text-[10px] text-stone-400 font-bold uppercase tracking-widest mt-1">Placed on {formatDate(order.created_at)}</p>
                          {order.status === 'cancelled' && order.notes && (
                            <p className="text-[10px] text-rose-600 font-bold bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 mt-2 italic">
                              Reason: {order.notes}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-[9px] text-stone-400 font-black uppercase tracking-widest">Total Amount</p>
                          <p className="text-xl font-black text-stone-900 italic tracking-tighter">₹{order.total || 0}</p>
                          {(order.delivery_charge || order.discount) && (
                            <p className="text-[8px] font-bold text-stone-400 uppercase tracking-widest mt-1">
                              {order.delivery_charge ? `Incl. ₹${order.delivery_charge} Del.` : ''}
                              {order.discount ? `${order.delivery_charge ? ' • ' : ''}-₹${order.discount} Disc.` : ''}
                            </p>
                          )}
                        </div>
                        <Link 
                          to={`/order-tracking/${order.id}`}
                          className="p-3 bg-stone-50 border border-stone-200/60 rounded-xl text-stone-400 hover:text-primary hover:bg-primary/10 transition-colors"
                        >
                          <ChevronRight size={20} />
                        </Link>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-3">
                        <p className="text-[9px] text-stone-400 font-black uppercase tracking-widest">Items Ordered</p>
                        <div className="space-y-2">
                          {(order.items || []).map((item, i) => (
                            <div key={i} className="flex items-center justify-between bg-stone-50 p-3 rounded-2xl border border-stone-200/60 group/item hover:border-stone-300 transition-colors">
                              <div className="flex items-center gap-3">
                                {item.image && (
                                  <OptimizedImage src={item.image} alt={item.name || 'Item'} className="w-10 h-10 rounded-xl object-cover" />
                                )}
                                <div>
                                  <p className="text-xs font-black text-stone-900 italic leading-tight uppercase">{item.name || 'Item'}</p>
                                  <p className="text-[9px] text-stone-500 font-bold tracking-widest mt-0.5 uppercase">Qty: {item.quantity || 1} · ₹{item.price || 0}</p>
                                </div>
                              </div>
                              <button 
                                onClick={(e) => handleReorderItem(e, item)}
                                className="p-2 bg-white rounded-xl text-stone-400 hover:text-primary hover:bg-primary/10 border border-stone-200 shadow-2xs transition-all opacity-0 group-hover/item:opacity-100"
                                title="Add to Cart"
                              >
                                <Plus size={16} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200/60 space-y-3">
                          <div className="flex items-start gap-3">
                            <MapPin size={14} className="text-primary mt-0.5" />
                            <div>
                              <p className="text-[9px] text-stone-400 font-black uppercase tracking-widest mb-1">Delivery Address</p>
                              <p className="text-xs text-stone-700 font-medium line-clamp-2 leading-relaxed">{order.address}</p>
                            </div>
                          </div>
                        </div>

                        {/* Order Cancellation Panel with live timer */}
                        <div className="p-4 bg-stone-50/80 rounded-2xl border border-stone-200/60 space-y-3">
                          {(() => {
                            const isCancelableStatus = order.status === 'pending' || order.status === 'confirmed';
                            const createdTime = order.created_at ? new Date(order.created_at).getTime() : 0;
                            const limitTime = createdTime + 24 * 60 * 60 * 1000;
                            const timeLeftSecs = limitTime - Date.now();
                            const isExpired = timeLeftSecs <= 0;

                            if (isCancelableStatus) {
                              if (!isExpired) {
                                return (
                                  <div className="flex flex-col gap-2.5">
                                    <div className="flex items-center gap-2 text-stone-600">
                                      <Clock className="text-amber-500 animate-pulse" size={14} />
                                      <div className="flex-1">
                                        <p className="text-[8px] text-stone-400 font-black uppercase tracking-widest leading-none">Cancellation Period</p>
                                        <p className="text-[11px] font-mono font-black text-amber-600 mt-1">
                                          <CancellationCountdown createdAt={order.created_at} />
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedCancelOrder(order);
                                        setIsCancelModalOpen(true);
                                      }}
                                      className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 hover:border-rose-300 text-rose-600 rounded-xl text-[9px] font-black uppercase tracking-widest text-center transition-all shadow-2xs active:scale-95 cursor-pointer"
                                    >
                                      Cancel Order
                                    </button>
                                  </div>
                                );
                              } else {
                                return (
                                  <div className="flex items-start gap-2.5 text-stone-400 text-[9px] font-black uppercase tracking-widest leading-normal">
                                    <AlertCircle size={14} className="text-stone-400 shrink-0 mt-0.5" />
                                    <div>
                                      <p className="text-stone-600">Cancellation period expired</p>
                                      <p className="text-[8px] text-stone-400 font-medium normal-case mt-0.5">Orders can only be cancelled within 24 hours of placement.</p>
                                    </div>
                                  </div>
                                );
                              }
                            } else if (order.status === 'cancelled') {
                              return (
                                <div className="space-y-2.5">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-rose-600 text-[9px] font-black uppercase tracking-widest">
                                      <div className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                                      Order Cancelled
                                    </div>
                                    <span className="text-[9px] text-stone-400 font-mono">
                                      {order.payment_method === 'cod' ? 'COD Order' : 'Prepaid'}
                                    </span>
                                  </div>
                                  
                                  <Link
                                    to={`/order-tracking/${order.id}`}
                                    className="block w-full py-2 px-3 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-xl text-[10px] font-bold text-center transition-colors"
                                  >
                                    View Cancellation & Refund Breakdown →
                                  </Link>

                                  {order.refund_status && order.refund_status !== 'none' && (
                                    <div className="flex items-center gap-2 pt-1">
                                      <span className={cn(
                                        "px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest border",
                                        order.refund_status === 'refunded'
                                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                          : order.refund_status === 'failed'
                                            ? 'bg-rose-50 border-rose-200 text-rose-700'
                                            : 'bg-amber-50 border-amber-200 text-amber-700'
                                      )}>
                                        Refund {order.refund_status.replace('_', ' ')}
                                      </span>
                                      <span className="text-[8px] text-stone-400 font-bold">Amt: ₹{order.total || order.total_amount || 0}</span>
                                    </div>
                                  )}
                                </div>
                              );
                            } else {
                              const isOnlinePayment = order.payment_method === 'online' || order.payment_method === 'upi';
                              if (!isOnlinePayment) {
                                return (
                                  <div className="flex items-start gap-2.5 text-rose-600/90 text-[9px] font-black uppercase tracking-widest leading-normal">
                                    <AlertCircle size={14} className="text-rose-500 shrink-0 mt-0.5" />
                                    <div>
                                      <p className="text-rose-600 font-bold">COD Order Cannot Be Cancelled</p>
                                      <p className="text-[8px] text-stone-500 font-semibold normal-case mt-0.5">Baking and preparation are already in progress. COD orders cannot be cancelled after preparing.</p>
                                    </div>
                                  </div>
                                );
                              } else {
                                return (
                                  <div className="flex items-start gap-2.5 text-stone-400 text-[9px] font-black uppercase tracking-widest leading-normal">
                                    <AlertCircle size={14} className="text-stone-400 shrink-0 mt-0.5" />
                                    <div>
                                      <p className="text-stone-600">Order can no longer be cancelled</p>
                                      <p className="text-[8px] text-stone-400 font-medium normal-case mt-0.5">Baking or delivery is in progress (Preparing / Dispatched / Delivered).</p>
                                    </div>
                                  </div>
                                );
                              }
                            }
                          })()}
                        </div>

                        <div className="flex gap-2">
                          {order.status === 'delivered' ? (
                            <Link
                              to={`/feedback/${order.id}`}
                              className="flex-1 flex items-center justify-center gap-1.5 py-3 bg-amber-50 text-amber-700 rounded-2xl font-black uppercase tracking-widest text-[10px] border border-amber-200 hover:bg-amber-100 transition-all shadow-2xs"
                            >
                              <Star size={12} className="fill-amber-400 text-amber-500" />
                              Leave Feedback
                            </Link>
                          ) : (
                            <button
                              onClick={(e) => handleReorderAll(e, order)}
                              className="flex-1 flex items-center justify-center gap-2 py-3 bg-primary text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-md shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
                            >
                              <RotateCcw size={12} />
                              Repeat Order
                            </button>
                          )}
                          <Link
                            to={`/order-tracking/${order.id}`}
                            className="flex-1 flex items-center justify-center gap-2 py-3 bg-stone-100 text-stone-800 rounded-2xl font-black uppercase tracking-widest text-[10px] border border-stone-200/80 hover:bg-stone-200 transition-all"
                          >
                            Track Status
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {selectedCancelOrder && (
        <CancelOrderModal
          order={selectedCancelOrder}
          isOpen={isCancelModalOpen}
          onClose={() => {
            setIsCancelModalOpen(false);
            setSelectedCancelOrder(null);
          }}
          onCancelSuccess={handleCancelSuccess}
          userId={user?.uid || ''}
        />
      )}
    </motion.div>
  );
};

export default Orders;
