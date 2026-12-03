import React, { useState, useEffect, Suspense, lazy } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Sidebar } from '../components/admin/Sidebar';
import { Navbar } from '../components/admin/Navbar';
import { OrderActionPopup } from '../components/admin/OrderActionPopup';
import { motion, AnimatePresence } from 'motion/react';
import { useNotifications } from '../context/NotificationContext';
import toast from 'react-hot-toast';

const Dashboard = lazy(() => import('./admin/Dashboard').then(m => ({ default: m.Dashboard })));
const Orders = lazy(() => import('./admin/Orders').then(m => ({ default: m.Orders })));
const Menu = lazy(() => import('./admin/Menu').then(m => ({ default: m.Menu })));
const Analytics = lazy(() => import('./admin/Analytics').then(m => ({ default: m.Analytics })));
const Coupons = lazy(() => import('./admin/Coupons').then(m => ({ default: m.Coupons })));
const Customers = lazy(() => import('./admin/Customers').then(m => ({ default: m.Customers })));
const FeedbackManagement = lazy(() => import('./admin/FeedbackManagement').then(m => ({ default: m.FeedbackManagement })));
const Admins = lazy(() => import('./admin/Admins').then(m => ({ default: m.Admins })));
const Pricing = lazy(() => import('./admin/Pricing').then(m => ({ default: m.Pricing })));
const SearchAnalytics = lazy(() => import('./admin/SearchAnalytics').then(m => ({ default: m.SearchAnalytics })));
const Rewards = lazy(() => import('./admin/Rewards').then(m => ({ default: m.RewardsManager })));
const ServiceZones = lazy(() => import('./admin/ServiceZones').then(m => ({ default: m.ServiceZones })));
const RlsDiagnostics = lazy(() => import('./admin/RlsDiagnostics').then(m => ({ default: m.RlsDiagnostics })));
const BannerManager = lazy(() => import('../components/admin/BannerManager').then(m => ({ default: m.BannerManager })));
const CampaignManager = lazy(() => import('../components/admin/CampaignManager').then(m => ({ default: m.CampaignManager })));
const NotificationCenter = lazy(() => import('./admin/NotificationCenter').then(m => ({ default: m.NotificationCenter })));
const SmsGatewayPage = lazy(() => import('./admin/SmsGatewayPage').then(m => ({ default: m.SmsGatewayPage })));
const CategoriesManager = lazy(() => import('./admin/CategoriesManager').then(m => ({ default: m.CategoriesManager })));
const MysteryBoxManager = lazy(() => import('./admin/MysteryBoxManager').then(m => ({ default: m.MysteryBoxManager })));
const OffersNotificationsManager = lazy(() => import('./admin/OffersNotificationsManager').then(m => ({ default: m.OffersNotificationsManager })));

export const AdminLayout: React.FC = () => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const getInitialTab = () => {
    const tabParam = searchParams.get('tab');
    if (tabParam) return tabParam;
    const pathPart = location.pathname.replace('/admin', '').replace(/^\//, '');
    if (pathPart && pathPart.trim()) return pathPart.split('/')[0];
    return 'dashboard';
  };

  const [activeTab, setActiveTab] = useState<string>(getInitialTab);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { incomingOrder, setIncomingOrder } = useNotifications();

  // Keep tab in sync with URL
  useEffect(() => {
    const currentTab = getInitialTab();
    if (currentTab && currentTab !== activeTab) {
      setActiveTab(currentTab);
    }
  }, [location.pathname, searchParams]);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    import('../utils/messaging')
      .then(async ({ requestForToken, subscribeToMessages }) => {
        if (!active) return;
        try {
          const token = await requestForToken();
          if (token && active) {
            console.log('Push notifications enabled');
          }
        } catch (err) {
          console.warn('Notification setup failed:', err);
        }

        if (!active) return;
        unsubscribe = subscribeToMessages((payload: any) => {
          if (active && payload?.notification) {
            toast.success(`${payload.notification.title || 'Notification'}: ${payload.notification.body || ''}`, {
              duration: 10000,
              icon: '📢'
            });
          }
        });
      })
      .catch((err) => {
        console.warn('Messaging setup failed:', err);
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'orders': return <Orders />;
      case 'sms-gateway': return <SmsGatewayPage />;
      case 'notifications': return <NotificationCenter />;
      case 'customers': return <Customers />;
      case 'feedback': return <FeedbackManagement />;
      case 'admins': return <Admins />;
      case 'pricing': return <Pricing />;
      case 'menu': return <Menu />;
      case 'categories': return <CategoriesManager />;
      case 'rewards': return <Rewards />;
      case 'mystery-boxes': return <MysteryBoxManager />;
      case 'coupons': return <Coupons />;
      case 'offers-notifications': return <OffersNotificationsManager />;
      case 'campaigns': return <CampaignManager />;
      case 'banners': return <BannerManager />;
      case 'analytics': return <Analytics />;
      case 'search-analytics': return <SearchAnalytics />;
      case 'service-zones': return <ServiceZones />;
      case 'rls-diagnostics': return <RlsDiagnostics />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] text-stone-900 font-sans selection:bg-[#E76A54]/20 selection:text-[#E76A54] overflow-x-hidden">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={(newTab: string) => {
          setActiveTab(newTab);
          setSearchParams({ tab: newTab });
        }} 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 min-h-svh h-screen overflow-hidden">
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />
        <main 
          className="flex-1 p-3 sm:p-6 lg:p-8 overflow-y-auto custom-scrollbar pb-[calc(2rem+env(safe-area-inset-bottom))]"
          data-lenis-prevent
        >
          <AnimatePresence mode="wait">
            <Suspense fallback={
              <div className="flex items-center justify-center min-h-[60vh]">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            }>
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                {renderContent()}
              </motion.div>
            </Suspense>
          </AnimatePresence>
        </main>
      </div>
      
      {/* Global Order Notification Popup */}
      <OrderActionPopup 
        order={incomingOrder} 
        onClose={() => setIncomingOrder(null)}
        onAction={() => setIncomingOrder(null)}
      />
    </div>
  );
};

export default AdminLayout;
