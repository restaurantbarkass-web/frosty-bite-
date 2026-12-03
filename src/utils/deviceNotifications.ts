import { safeTrimLowerCase } from './string';
import { safeFetchJson } from './safeFetch';

/**
 * Get or create a persistent guest session ID.
 */
export const getGuestSessionId = (): string => {
  if (typeof window === 'undefined') return 'guest_server';
  let guestId = localStorage.getItem('frostybite_guest_session_id');
  if (!guestId) {
    guestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('frostybite_guest_session_id', guestId);
  }
  return guestId;
};

/**
 * Detect client platform and browser.
 */
export const getClientMetadata = () => {
  if (typeof window === 'undefined') return { platform: 'web', browser: 'unknown' };

  const ua = navigator.userAgent;
  let browser = 'Chrome';
  if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Edg')) browser = 'Edge';
  else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
  else if (ua.includes('Opera') || ua.includes('OPR')) browser = 'Opera';

  const isPWA = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
  let platform = 'web';
  if (/Android/i.test(ua)) platform = isPWA ? 'android_pwa' : 'android_web';
  else if (/iPhone|iPad|iPod/i.test(ua)) platform = isPWA ? 'ios_pwa' : 'ios_web';

  return { platform, browser };
};

/**
 * Safely displays a system/device notification across all platforms (Desktop, Android, iOS PWA).
 */
export const showDeviceNotification = async (title: string, options?: NotificationOptions): Promise<void> => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return;
  }

  if (window.Notification.permission !== 'granted') {
    return;
  }

  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return;
      }
    } catch (swErr) {
      console.warn('[Push Notifications] ServiceWorker showNotification failed, trying fallback:', swErr);
    }
  }

  try {
    new window.Notification(title, options);
  } catch (notifErr) {
    console.warn('[Push Notifications] Direct Notification constructor failed:', notifErr);
  }
};

/**
 * Trigger backend order status notification.
 */
export const triggerOrderStatusNotification = async (params: {
  orderId: string;
  status: string;
  customReason?: string;
  refundAmount?: number;
  deliveryEta?: string;
}): Promise<void> => {
  try {
    const res = await safeFetchJson('/api/notifications/send-order-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...params, status: safeTrimLowerCase(params.status) || params.status })
    });
    if (res.ok && res.data) {
      console.log('[Push Notifications] Order status notification dispatched:', res.data);
    } else {
      console.warn('[Push Notifications] Order status notification response:', res.error || res.status);
    }
  } catch (err: any) {
    console.warn('[Push Notifications] Failed to trigger order status notification:', err);
  }
};

export interface QueueOrderNotificationParams {
  orderId: string;
  status: string;
  userId?: string | null;
  guestSessionId?: string | null;
  customReason?: string;
  refundAmount?: number;
  deliveryEta?: string;
  delayMs?: number;
  batchKey?: string;
}

/**
 * Queue non-critical order notifications for batching & scheduled dispatch via backend notification service.
 */
export const queueOrderNotification = async (params: QueueOrderNotificationParams): Promise<{
  success: boolean;
  queued?: boolean;
  batchId?: string;
  scheduledFor?: string;
  reason?: string;
}> => {
  try {
    const res = await safeFetchJson<{
      success: boolean;
      queued?: boolean;
      batchId?: string;
      scheduledFor?: string;
      reason?: string;
    }>('/api/notifications/queue-order-notification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });

    if (res.ok && res.data) {
      console.log('[Push Notifications] Order update queued for batch dispatch:', res.data);
      return res.data;
    } else {
      console.warn('[Push Notifications] Queue endpoint response non-OK, falling back to direct notification:', res.error);
      await triggerOrderStatusNotification(params);
      return { success: true, queued: false, reason: 'Fallback to direct trigger' };
    }
  } catch (err: any) {
    console.warn('[Push Notifications] Failed to queue order notification:', err);
    return { success: false, reason: err?.message || 'Failed to queue notification' };
  }
};
