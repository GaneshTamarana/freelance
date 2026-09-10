'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { getToken, onMessage } from 'firebase/messaging';
import { toast } from 'sonner';
import { getFirebaseMessaging, isFirebaseConfigured } from '@/lib/firebase';
import { useChat } from '@/hooks/chat/useChat';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { showInAppToast } from '@/lib/notification-toast';

import apiClient from '@/lib/api-client';

const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
const _rawApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000';
const API_URL = _rawApiUrl.endsWith('/api') ? _rawApiUrl : `${_rawApiUrl}/api`;

interface NotificationData {
    type: 'message' | 'call' | 'meeting' | 'activity' | 'mention';
    chatId?: string;
    callId?: string;
    meetingId?: string;
    activityId?: string;
    entityId?: string;
    url?: string;
}

interface UsePushNotificationsOptions {
    /** Called when the notification says it's an incoming call */
    onCallNotification?: (callId: string) => void;
}

export function usePushNotifications(options?: UsePushNotificationsOptions) {
    const { data: session } = useSession();
    const router = useRouter();
    const [permission, setPermission] = useState<NotificationPermission>('default');
    const registeredTokenRef = useRef<string | null>(null);
    const listenerSetRef = useRef(false);
    const activeChatId = useChat((s) => s.singleChat?.chat?._id);

    // ── Helper: Detect browser name ──────────────────────────────────────────
    const getBrowserName = (): string => {
        const ua = navigator.userAgent;
        if (ua.includes('Edg/')) return 'Edge';
        if (ua.includes('Chrome/')) return 'Chrome';
        if (ua.includes('Firefox/')) return 'Firefox';
        if (ua.includes('Safari/') && !ua.includes('Chrome')) return 'Safari';
        return 'Unknown';
    };

    // ── Register FCM token with backend ──────────────────────────────────────
    const registerTokenWithBackend = useCallback(
        async (token: string) => {
            if (registeredTokenRef.current === token) return; // Prevent duplicate sends
            if (!session?.user) return;

            try {
                const res = await apiClient.post('/notifications/register-token', {
                    token,
                    device: 'web',
                    browser: getBrowserName(),
                });

                if (res.status === 201 || res.status === 200) {
                    registeredTokenRef.current = token;
                    console.log('[FCM] Token registered with backend');
                }
            } catch (error: any) {
                // Silently ignore network errors — push notifications are best-effort
                // and the app works fine without them (Firebase may not be configured)
                if (error?.name !== 'TypeError') {
                    console.warn('[FCM] Token registration failed:', error?.message ?? error);
                }
            }
        },
        [session],
    );

    // ── Register service worker and get FCM token ─────────────────────────────
    const registerServiceWorker = useCallback(async (): Promise<string | null> => {
        if (!('serviceWorker' in navigator)) {
            console.warn('[FCM] Service workers not supported');
            return null;
        }

        try {
            const registration = await navigator.serviceWorker.register(
                '/firebase-messaging-sw.js',
                { scope: '/' },
            );

            // Send Firebase config to service worker so it can initialize Firebase
            const firebaseConfig = {
                apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
                authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
                projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
                storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
                messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
                appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
            };

            // Wait for SW to be active
            await registration.update();
            const activeWorker =
                registration.active || registration.installing || registration.waiting;
            if (activeWorker) {
                activeWorker.postMessage({
                    type: 'FIREBASE_CONFIG',
                    config: firebaseConfig,
                });
            }

            console.log('[FCM] Service worker registered:', registration.scope);

            const messaging = getFirebaseMessaging();
            if (!messaging || !VAPID_KEY) {
                console.warn('[FCM] Messaging or VAPID key not configured');
                return null;
            }

            const token = await getToken(messaging, {
                vapidKey: VAPID_KEY,
                serviceWorkerRegistration: registration,
            });

            if (token) {
                console.log('[FCM] Token obtained:', token.substring(0, 20) + '...');
                return token;
            }

            console.warn('[FCM] No token received — check VAPID key configuration');
            return null;
        } catch (error: any) {
            // SW registration may fail in environments where Firebase isn't configured — not critical
            if (error?.name !== 'TypeError') {
                console.warn('[FCM] Service worker registration failed:', error?.message ?? error);
            }
            return null;
        }
    }, []);

    // ── Helper: Check if notification should be suppressed for current route ──
    const shouldSuppressForCurrentRoute = useCallback(
        (path: string, data: any): boolean => {
            if (!data) return false;

            // Suppress if chat/message page matches
            if (
                (data.type === 'chat' || data.type === 'message' || data.type === 'reply' || data.type === 'forward' || data.type === 'pin') &&
                (path === `/dashboard/messages/${data.chatId}` || path === `/dashboard/messages/${data.senderId}`)
            ) {
                return true;
            }
            if (data.type === 'call' && (path.startsWith('/dashboard/messages?call=') || path.startsWith('/call/'))) {
                return true;
            }
            if (data.type === 'live' && (path === `/dashboard/live-host/${data.streamId}` || path === `/live/${data.streamId}`)) {
                return true;
            }
            return false;
        },
        []
    );

    // ── Handle foreground notifications ──────────────────────────────────────
    const setupForegroundListener = useCallback(() => {
        if (listenerSetRef.current) return;

        const messaging = getFirebaseMessaging();
        if (!messaging) return;

        listenerSetRef.current = true;

        onMessage(messaging, (payload) => {
            console.log('[FCM] Foreground message received:', payload);

            const data = (payload.data || {}) as any;

            const path = typeof window !== 'undefined' ? window.location.pathname : '';

            // Suppress if user is already on the relevant screen
            if (shouldSuppressForCurrentRoute(path, data)) {
                console.log('[FCM] Suppressing toast for active screen:', path, data.type);
                return;
            }

            // Also check activeChatId fallback from chat store
            if (activeChatId && activeChatId === data.chatId) {
                console.log('[FCM] Suppressing toast for active conversation ID:', data.chatId);
                return;
            }

            // Show customized in-app toast matching brand aesthetics
            showInAppToast(payload, router);
        });
    }, [activeChatId, shouldSuppressForCurrentRoute, router]);

    // ── Navigate based on notification type ──────────────────────────────────
    const navigateByType = useCallback(
        (data: NotificationData) => {
            switch (data.type) {
                case 'message':
                case 'mention':
                    if (data.chatId) {
                        router.push(`/dashboard/messages/${data.chatId}`);
                    } else {
                        router.push('/dashboard/messages');
                    }
                    break;
                case 'call':
                    router.push('/dashboard/messages');
                    break;
                case 'meeting':
                    router.push('/dashboard/meet');
                    break;
                case 'activity':
                    router.push('/dashboard/activity');
                    break;
                default:
                    router.push('/dashboard');
            }
        },
        [router],
    );

    // ── Handle SW → App notification click messages ───────────────────────────
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const handleSWMessage = (event: MessageEvent) => {
            if (event.data?.type === 'NOTIFICATION_CLICKED') {
                const { data } = event.data;
                if (data.navigate) {
                    router.push(data.navigate);
                } else if (data.callId && options?.onCallNotification) {
                    options.onCallNotification(data.callId);
                } else {
                    navigateByType(data);
                }
            }
        };

        navigator.serviceWorker?.addEventListener('message', handleSWMessage);
        return () => {
            navigator.serviceWorker?.removeEventListener('message', handleSWMessage);
        };
    }, [router, navigateByType, options]);

    // ── Request permission and bootstrap ─────────────────────────────────────
    const requestPermission = useCallback(async (): Promise<boolean> => {
        if (!isFirebaseConfigured) {
            console.warn('[FCM] Firebase not configured. Skipping push notification setup.');
            return false;
        }
        if (!('Notification' in window)) {
            console.warn('[FCM] Notifications not supported in this browser');
            return false;
        }

        try {
            const result = await Notification.requestPermission();
            setPermission(result);

            if (result !== 'granted') {
                console.log('[FCM] Notification permission denied:', result);
                return false;
            }

            const token = await registerServiceWorker();
            if (token) {
                await registerTokenWithBackend(token);
                setupForegroundListener();
                return true;
            }

            return false;
        } catch (error) {
            console.error('[FCM] Error requesting permission:', error);
            return false;
        }
    }, [registerServiceWorker, registerTokenWithBackend, setupForegroundListener]);

    // ── Auto-initialize after login ────────────────────────────────────────────
    useEffect(() => {
        if (!session?.user) return; // Only after authenticated

        if (!isFirebaseConfigured) return;
        if (typeof window === 'undefined') return;

        const currentPermission = Notification.permission;
        setPermission(currentPermission);

        if (currentPermission === 'granted') {
            // Already have permission — just get token and set up foreground listener
            registerServiceWorker().then((token) => {
                if (token) registerTokenWithBackend(token);
            });
            setupForegroundListener();
        }
        // If 'default', wait for user interaction (handled by requestPermission call from UI)
        // If 'denied', don't ask again automatically
    }, [session?.user?.id]);

    return {
        permission,
        requestPermission,
    };
}

