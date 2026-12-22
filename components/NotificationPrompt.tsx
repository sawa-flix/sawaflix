'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Bell } from 'lucide-react';
import Image from 'next/image';
import { useAuthSession } from '@/hooks/useAuthSession';

export default function NotificationPrompt({ userId: userIdProp }: { userId?: string }) {
  const { user, isAuthenticated } = useAuthSession();
  const userId = userIdProp || user?.id;
  const [showPrompt, setShowPrompt] = useState(false);

  // Helper function to convert VAPID key to Uint8Array
  function urlBase64ToUint8Array(base64String: string) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');
  
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
  
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  const subscribeToPush = useCallback(async () => {
    try {
      // Check if service worker is available
      if (!('serviceWorker' in navigator)) {
        console.warn('⚠️ Service workers not supported.');
        return;
      }

      // Check if there's a registered service worker
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) {
        console.warn('⚠️ No service worker registered. Push notifications require a production build. Run `npm run build && npm start` to test.');
        return;
      }

      // Wait for the service worker to be ready
      const readyReg = await navigator.serviceWorker.ready;
      
      // Check if already subscribed
      const existingSub = await readyReg.pushManager.getSubscription();
      if (existingSub) {
        console.log('✅ Already subscribed to push notifications.');
        return;
      }

      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidPublicKey) {
        console.error("❌ VAPID public key is missing from environment variables.");
        return;
      }

      // Subscribe to the push service
      const subscription = await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      // Send the subscription to your Next.js API (which identifies the
      // signed-in user server-side via the Supabase session cookie)
      const response = await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ subscription }),
      });

      if (response.ok) {
        console.log("✅ Successfully subscribed to push notifications!");
      } else {
        console.error("❌ Failed to save subscription to database.", await response.text());
      }
    } catch (error) {
      console.error('❌ Error subscribing to push:', error);
    }
  }, [userId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Push opt-in is only ever offered to signed-in users — a guest has
    // nowhere for sawaflix-backend/app to route a targeted notification to.
    if (!isAuthenticated) return;

    const dismissed = sessionStorage.getItem('notification-prompt-dismissed');
    if (dismissed) {
      return;
    }

    const permission = 'Notification' in window ? Notification.permission : 'unsupported';
    console.log(`🔔 Current notification permission: "${permission}"`);

    if (permission === 'granted') {
      subscribeToPush();
      return;
    }

    if (permission === 'denied') {
      return;
    }

    // The app keeps its own CTA rather than waiting for a native permission
    // prompt that some browsers never show. This allows the in-app banner to
    // display consistently without being blocked by browser-specific gates.
    const timer = setTimeout(() => setShowPrompt(true), 3000);
    return () => clearTimeout(timer);
  }, [isAuthenticated, subscribeToPush]);

  const handleEnable = async () => {
    if (!('Notification' in window)) {
      sessionStorage.setItem('notification-prompt-dismissed', 'true');
      setShowPrompt(false);
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      console.log(`🔔 User responded with: "${permission}"`);

      if (permission === 'granted') {
        console.log('✅ Notification permission granted.');
        localStorage.setItem('sawaflix_subscribed_notifications', 'true');
        window.dispatchEvent(new Event('sawaflix_subscription_changed'));
        await subscribeToPush();
      }
    } catch (error) {
      console.error('❌ Error requesting notification permission:', error);
    } finally {
      sessionStorage.setItem('notification-prompt-dismissed', 'true');
      setShowPrompt(false);
    }
  };

  const handleDismiss = () => {
    sessionStorage.setItem('notification-prompt-dismissed', 'true');
    setShowPrompt(false);
  };

  return (
    <AnimatePresence>
      {showPrompt && (
        <motion.div
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          transition={{ type: 'spring', damping: 26, stiffness: 320 }}
          role="dialog"
          aria-label="Enable notifications"
          className="fixed top-16 sm:top-[72px] inset-x-3 sm:inset-x-0 sm:mx-auto z-[60] w-auto sm:w-[480px] max-w-[calc(100vw-1.5rem)] rounded-xl bg-[color:var(--surface-elevated)]/98 border border-[color:var(--border)] shadow-2xl backdrop-blur-xl overflow-hidden"
        >
          <div className="flex items-center gap-3 p-4">
            <div className="w-10 h-10 rounded-lg bg-[color:var(--surface)] border border-[color:var(--border)] flex items-center justify-center shrink-0 overflow-hidden">
              <Image
                src="/logos_and_pwas/android-chrome-192x192.png"
                alt="SawaFlix"
                width={192}
                height={192}
                className="h-full w-full object-contain"
                priority
              />
            </div>
            <div className="flex flex-col min-w-0">
              <h3 className="text-[color:var(--foreground)] font-semibold text-[13px] tracking-tight">Stay Connected with SawaFlix</h3>
              <p className="text-[color:var(--muted-foreground)] text-[11px] mt-0.5 leading-snug truncate">Get instant alerts for new movies, music releases, and cultural stories.</p>
            </div>

            <div className="ml-auto flex items-center gap-2 shrink-0">
              <button
                onClick={handleDismiss}
                className="px-3 py-1.5 bg-[color:var(--surface-hover)] hover:bg-[color:var(--border)] text-[color:var(--foreground-secondary)] hover:text-[color:var(--foreground)] font-medium text-xs rounded-lg transition-all cursor-pointer active:scale-[0.97]"
              >
                Later
              </button>
              <button
                onClick={handleEnable}
                className="px-3 py-1.5 bg-[color:var(--foreground)] hover:bg-[color:var(--muted-foreground-strong)] text-[color:var(--background)] font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.97] shadow-sm"
              >
                <Bell size={13} />
                Enable
              </button>
              <button
                onClick={handleDismiss}
                className="text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] transition-colors cursor-pointer"
                aria-label="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
