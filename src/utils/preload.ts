/**
 * Performance Optimization Module
 * Selective route and asset prefetching that respects network conditions and Data Saver mode.
 */

const preloadedRoutes = new Set<string>();
const preloadedImages = new Set<string>();

/**
 * Check whether background prefetching is safe on the user's current network.
 */
export const shouldPrefetch = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  if (!navigator.onLine) return false;
  const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  if (!conn) return true;
  if (conn.saveData) return false;
  if (conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') return false;
  return true;
};

/**
 * Preloads a page chunk dynamically in the background (deduplicated per route).
 */
export const preloadRoute = (path: string) => {
  if (!shouldPrefetch() || !path) return;
  const cleanPath = path.split('#')[0].split('?')[0];

  let routeKey = cleanPath;
  if (cleanPath.startsWith('/product/')) routeKey = '/product/:id';
  else if (cleanPath.startsWith('/campaign/') || cleanPath.startsWith('/promotions/')) routeKey = '/campaign/:id';
  else if (cleanPath.startsWith('/feedback')) routeKey = '/feedback';
  else if (cleanPath.startsWith('/upi-checkout/')) routeKey = '/upi-checkout';
  else if (cleanPath.startsWith('/order-tracking') || cleanPath.startsWith('/track')) routeKey = '/order-tracking';
  else if (cleanPath.startsWith('/admin')) routeKey = '/admin';

  if (preloadedRoutes.has(routeKey)) return;
  preloadedRoutes.add(routeKey);

  switch (routeKey) {
    case '/product/:id':
      import('../pages/ProductDetail').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/campaign/:id':
      import('../pages/CampaignPage').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/feedback':
      import('../pages/FeedbackPage').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/upi-checkout':
      import('../pages/UPICheckout').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/order-tracking':
      import('../pages/OrderTracking').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/':
      import('../pages/HomePage').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/categories':
      import('../pages/CategoriesPage').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/cart':
      import('../pages/CartPage').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/offers':
      import('../pages/Offers').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/faq':
      import('../pages/FAQ').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/checkout':
      import('../pages/Checkout').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/orders':
      import('../pages/Orders').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/notifications':
      import('../pages/Notifications').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/profile':
      import('../pages/Profile').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/admin':
      import('../pages/AdminLayout').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/login':
    case '/signup':
      import('../pages/Login').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/forgot-password':
      import('../pages/ForgotPassword').catch(() => preloadedRoutes.delete(routeKey));
      break;
    case '/finish-sign-in':
      import('../pages/FinishSignIn').catch(() => preloadedRoutes.delete(routeKey));
      break;
    default:
      break;
  }
};

/**
 * Optimistically pre-loads an image URL in the background when network conditions allow.
 */
export const preloadImage = (src: string) => {
  if (!src || preloadedImages.has(src) || !shouldPrefetch()) return;
  preloadedImages.add(src);

  const img = new Image();
  img.decoding = 'async';
  img.src = src;
};

/**
 * Prefetches crucial core images on idle without blocking the main thread.
 */
export const prefetchCoreAssets = (urls: string[]) => {
  if (typeof window === 'undefined' || !shouldPrefetch()) return;
  const conn = (navigator as any).connection;
  if (conn?.effectiveType === '3g') return;

  const scheduleJob = (window as any).requestIdleCallback || ((cb: () => void) => setTimeout(cb, 250));
  scheduleJob(() => {
    urls.forEach((url) => {
      if (url) preloadImage(url);
    });
  });
};
