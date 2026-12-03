import firebaseConfig from '../../firebase-applet-config.json';
import { safeTrimLowerCase } from './string';
import { safeFetchJson } from './safeFetch';
import { supabase } from '../supabase';
import { getGuestSessionId, getClientMetadata } from './deviceNotifications';

export {
  getGuestSessionId,
  getClientMetadata,
  showDeviceNotification,
  triggerOrderStatusNotification,
  queueOrderNotification,
  type QueueOrderNotificationParams,
} from './deviceNotifications';

/**
 * Request device push notification permission and register token with backend
 */
export const requestForToken = async (customUserId?: string): Promise<string | null> => {
  if (typeof window === 'undefined' || !('Notification' in window) || typeof window.Notification?.requestPermission !== 'function') {
    console.info('[Push Notifications] Device notifications or permissions are not supported on this browser.');
    return null;
  }

  try {
    const currentPermission = window.Notification.permission;
    console.log(`[Push Notifications] Current browser permission state: "${currentPermission}"`);

    const permission = await window.Notification.requestPermission();
    console.log(`[Push Notifications] Permission request result: "${permission}"`);

    if (permission !== 'granted') {
      console.info('[Push Notifications] Notification permission was denied or dismissed by user.');
      return null;
    }

    const [{ getMessagingInstance, auth }, { getToken }] = await Promise.all([
      import('../firebase'),
      import('firebase/messaging')
    ]);
    const messaging = await getMessagingInstance();
    if (!messaging) {
      console.warn('[Push Notifications] FCM Messaging instance is not initialized or supported in current environment.');
      return null;
    }

    // FCM Web SDK requires a public VAPID key
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY || undefined;
    console.log(`[Push Notifications] Requesting FCM token (VAPID Key status: ${vapidKey ? 'CONFIGURED' : 'NOT SET'})...`);

    const token = await getToken(messaging, vapidKey ? { vapidKey } : undefined);

    if (token) {
      console.log(`[Push Notifications] Successfully retrieved FCM Token [length=${token.length}]:`, token);

      // Determine active user ID / email
      const firebaseUser = auth.currentUser;
      let activeEmail = firebaseUser?.email || null;
      let resolvedUserId = customUserId || firebaseUser?.uid || null;

      try {
        const { data: sbSession } = await supabase.auth.getSession();
        if (sbSession?.session?.user?.email) {
          activeEmail = sbSession.session.user.email;
          if (!resolvedUserId) resolvedUserId = sbSession.session.user.id;
        }
      } catch (sbErr) {
        console.warn('[Push Notifications] Error fetching Supabase session metadata:', sbErr);
      }

      const fallbackEmail = localStorage.getItem('frostybite_active_session_email');
      const email = activeEmail || fallbackEmail;
      const guestSessionId = getGuestSessionId();
      const clientMeta = getClientMetadata();

      const registrationBody = {
        token,
        userId: resolvedUserId || (email ? safeTrimLowerCase(email) : null),
        guestSessionId,
        platform: clientMeta.platform,
        browser: clientMeta.browser,
        deviceName: navigator.userAgent.substring(0, 80)
      };

      console.log('[Push Notifications] Registering token with backend payload:', registrationBody);

      // 1. Authoritative Backend Registration
      try {
        const regResult = await safeFetchJson('/api/notifications/register-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(registrationBody)
        });

        if (regResult.ok) {
          console.log('[Push Notifications] Token registration succeeded on backend:', regResult.data);
        } else {
          console.warn('[Push Notifications] Backend token registration returned non-OK status:', regResult.error || regResult.status);
        }
      } catch (beErr) {
        console.warn('[Push Notifications] Backend token registration failed (non-fatal error):', beErr);
      }

      // 2. Sync token with Firebase Firestore users collection (if Firebase UID exists)
      const firebaseUid = firebaseUser?.uid;
      if (firebaseUid) {
        try {
          const { getFirestore, doc, setDoc, arrayUnion } = await import('firebase/firestore');
          const db = getFirestore(messaging.app, firebaseConfig.firestoreDatabaseId);

          await setDoc(doc(db, 'users', firebaseUid), {
            fcm_tokens: arrayUnion(token)
          }, { merge: true });
          console.log('[Push Notifications] Synced FCM token with Firestore users document for UID:', firebaseUid);
        } catch (fsErr) {
          console.warn('[Push Notifications] Failed to synchronize token with Firestore:', fsErr);
        }
      }
    } else {
      console.warn('[Push Notifications] getToken returned empty or null token.');
    }

    return token;
  } catch (err: any) {
    console.warn('[Push Notifications] Error requesting FCM token:', err?.message || err, err);
    return null;
  }
};

/**
 * Foreground message subscriber
 */
export const subscribeToMessages = (callback: (payload: any) => void): (() => void) => {
  let unsubscribe = () => {};
  let cancelled = false;

  if (typeof window === 'undefined' || !('Notification' in window) || window.Notification.permission !== 'granted') {
    return () => {};
  }

  console.log('[Push Notifications] Subscribing to foreground FCM messages...');

  Promise.all([
    import('../firebase'),
    import('firebase/messaging')
  ]).then(async ([{ getMessagingInstance }, { onMessage }]) => {
    if (cancelled) return;
    const messaging = await getMessagingInstance();
    if (cancelled) return;
    if (messaging) {
      unsubscribe = onMessage(messaging, (payload) => {
        console.group('[Push Notifications] 📩 Foreground FCM Message Received!');
        console.log('[Push Notifications] Raw FCM Payload:', payload);
        console.log('[Push Notifications] Notification Object:', payload?.notification || 'NO NOTIFICATION FIELD');
        console.log('[Push Notifications] Data Object:', payload?.data || 'NO DATA FIELD');
        console.log('[Push Notifications] Message ID:', payload?.messageId || payload?.from || 'N/A');

        if (payload?.notification) {
          console.log(`[Push Notifications] Title: "${payload.notification.title}", Body: "${payload.notification.body}"`);
        }

        if (payload?.data) {
          console.log('[Push Notifications] Payload Data Key-Values:', JSON.stringify(payload.data, null, 2));
        }

        console.groupEnd();
        callback(payload);
      });
      console.log('[Push Notifications] Successfully registered foreground FCM message listener.');
    } else {
      console.warn('[Push Notifications] FCM messaging instance null, cannot subscribe to foreground messages.');
    }
  }).catch((err) => {
    console.warn('[Push Notifications] Foreground listener subscription failed:', err);
  });

  return () => {
    cancelled = true;
    console.log('[Push Notifications] Unsubscribing from foreground FCM messages.');
    unsubscribe();
  };
};
