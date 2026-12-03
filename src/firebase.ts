import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signOut } from 'firebase/auth';
import { supabase } from './supabase';
import firebaseConfig from '../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Lazy-load firebase/messaging ONLY when push notifications are needed
let messagingInstance: any = null;
let messagingPromise: Promise<any> | null = null;

export const getMessagingInstance = async () => {
  if (messagingInstance) return messagingInstance;
  if (messagingPromise) return messagingPromise;

  messagingPromise = (async () => {
    try {
      const { getMessaging, isSupported } = await import('firebase/messaging');
      const supported = await isSupported();
      if (supported) {
        messagingInstance = getMessaging(app);
      } else {
        console.warn('[Firebase] Messaging is not supported in this browser environment.');
      }
    } catch (err) {
      console.warn('[Firebase] Failed to initialize Messaging dynamically:', err);
    } finally {
      messagingPromise = null;
    }
    return messagingInstance;
  })();

  return messagingPromise;
};

export const logout = async () => {
  try {
    await signOut(auth);
  } catch (err) {
    console.warn('[UnifiedAuth] Firebase signOut warning:', err);
  }
  try {
    await supabase.auth.signOut();
  } catch (err) {
    console.warn('[UnifiedAuth] Supabase signOut warning:', err);
  }
};
