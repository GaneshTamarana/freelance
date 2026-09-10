// firebase-messaging-sw.js
// This file MUST be at the root of the public directory to work as a Service Worker
// Firebase Messaging Service Worker for background notifications

importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

// Firebase config — these values are injected at runtime via the service worker registration
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'FIREBASE_CONFIG') {
        initFirebase(event.data.config);
    }
});

let messaging = null;

function initFirebase(config) {
    if (firebase.apps.length === 0) {
        firebase.initializeApp(config);
    }
    if (!messaging) {
        messaging = firebase.messaging();
        setupBackgroundMessageHandler();
    }
}

function buildClickUrl(data) {
    return buildDeepLink(data);
}

function setupBackgroundMessageHandler() {
    // Handle background messages
    messaging.onBackgroundMessage((payload) => {
        console.log('[SW] Background message received:', payload);

        const { data } = payload;

        // ── Call cancelled silently ──────────────────────────────
        if (data?.type === 'call_cancelled') {
            self.registration.getNotifications({ tag: `call-${data.callId}` })
                .then(notifications => notifications.forEach(n => n.close()));
            return; // no new notification shown
        }

        // ── Incoming call notification ───────────────────────────
        if (data?.type === 'incoming_call') {
            const title = data.callType === 'video'
                ? '📹 Incoming Video Call'
                : '📞 Incoming Voice Call';

            self.registration.showNotification(title, {
                body: `${data.callerName} is calling you...`,
                icon: '/icons/icon-192x192.png',
                badge: '/icons/badge-96x96.png',
                vibrate: [200, 100, 200, 100, 200],
                requireInteraction: true,
                tag: `call-${data.callId}`,
                data: {
                    callId: data.callId,
                    callType: data.callType,
                    callerName: data.callerName,
                    callerAvatar: data.callerAvatar,
                    conversationId: data.conversationId,
                },
                actions: [
                    { action: 'accept', title: '✅ Accept' },
                    { action: 'decline', title: '❌ Decline' },
                ],
            });
            return;
        }

        const notificationTitle =
            payload.notification?.title || payload.data?.title || 'Eduprova';

        const notificationBody =
            payload.notification?.body || payload.data?.body || 'You have a new notification';

        const notificationType = payload.data?.type || 'activity';
        const clickUrl = buildClickUrl(payload.data);

        const notificationOptions = {
            body: notificationBody,
            icon: '/Eduprovalogo.svg',
            badge: '/Eduprovalogo.svg',
            tag: `eduprova-${notificationType}-${payload.data?.entityId || Date.now()}`,
            renotify: notificationType === 'call', // Always re-notify for calls
            requireInteraction: notificationType === 'call',
            vibrate: [200, 100, 200],
            data: {
                url: clickUrl,
                type: notificationType,
                entityId: payload.data?.entityId || '',
                chatId: payload.data?.chatId || '',
                callId: payload.data?.callId || '',
                meetingId: payload.data?.meetingId || '',
                activityId: payload.data?.activityId || '',
                timestamp: Date.now(),
            },
            actions:
                notificationType === 'call'
                    ? [
                        { action: 'accept', title: '✅ Accept' },
                        { action: 'decline', title: '❌ Decline' },
                    ]
                    : [{ action: 'open', title: '👁️ View' }],
        };

        return self.registration.showNotification(notificationTitle, notificationOptions);
    });
}

// ── Notification Click Handler ──────────────────────────────────────────────
self.addEventListener('notificationclick', (event) => {
    const notification = event.notification;
    const action = event.action;
    const data = notification.data || {};

    if (data.callId) {
        notification.close();

        // Decline action — post message to all clients to trigger decline API
        if (action === 'decline') {
            event.waitUntil(
                self.clients.matchAll({ type: 'window' }).then(clientsList => {
                    clientsList.forEach(client =>
                        client.postMessage({
                            type: 'CALL_NOTIFICATION_DECLINED',
                            callId: data.callId,
                            conversationId: data.conversationId,
                        })
                    );
                })
            );
            return;
        }

        // Accept action OR clicking the notification body
        const callerName = data.callerName || '';
        const callerAvatar = data.callerAvatar || '';
        const conversationId = data.conversationId || '';
        const callType = data.callType || 'voice';
        
        const targetUrl = `${self.location.origin}/dashboard/messages?callId=${data.callId}&conversationId=${conversationId}&callType=${callType}&callerName=${encodeURIComponent(callerName)}&callerAvatar=${encodeURIComponent(callerAvatar)}&action=accept`;

        event.waitUntil(
            self.clients.matchAll({ type: 'window', includeUncontrolled: true })
                .then(clientsList => {
                    // If app tab already open, focus it and navigate
                    const existing = clientsList.find(c => c.url.includes(self.location.origin));
                    if (existing) {
                        existing.focus();
                        if ('navigate' in existing) {
                            return existing.navigate(targetUrl);
                        }
                    }
                    // Otherwise open a new tab
                    if (self.clients.openWindow) {
                        return self.clients.openWindow(targetUrl);
                    }
                })
        );
        return;
    }

    notification.close();

    // Handle action buttons
    if (action === 'decline') {
        return;
    }

    const deepLink = data.deepLink || '/dashboard/notifications';
    const targetUrl = deepLink.startsWith('http') ? deepLink : `${self.location.origin}${deepLink}`;

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            // Focus existing tab if open
            for (const client of clientList) {
                if (client.url.includes(self.location.origin) && 'focus' in client) {
                    client.focus();
                    client.postMessage({ type: 'NOTIFICATION_CLICK', data });
                    return;
                }
            }
            // Otherwise open new tab to deep link
            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }
        })
    );
});

// Custom notification rendering & foreground suppression
self.addEventListener('push', (event) => {
    if (!event.data) return;

    const showNotificationPromise = async () => {
        // Check if app is in foreground
        const clientList = await clients.matchAll({ type: 'window', includeUncontrolled: true });
        const appInForeground = clientList.some(c => c.visibilityState === 'visible');
        
        if (appInForeground) {
            console.log('[SW] App is in foreground, skipping system notification to prevent duplicates.');
            return;
        }

        let payload;
        try {
            payload = event.data.json();
        } catch (e) {
            console.error('[SW] Failed to parse push data:', e);
            return;
        }

        const title = payload.notification?.title || payload.data?.title || 'Eduprova';
        const body = payload.notification?.body || payload.data?.body || '';
        const data = payload.data || {};

        // ── Call cancelled silently ──────────────────────────────
        if (data?.type === 'call_cancelled') {
            const notifications = await self.registration.getNotifications({ tag: `call-${data.callId}` });
            notifications.forEach(n => n.close());
            return;
        }

        // ── Incoming call notification ───────────────────────────
        if (data?.type === 'incoming_call') {
            const callTitle = data.callType === 'video'
                ? '📹 Incoming Video Call'
                : '📞 Incoming Voice Call';

            await self.registration.showNotification(callTitle, {
                body: `${data.callerName} is calling you...`,
                icon: '/icons/icon-192x192.png',
                badge: '/icons/badge-96x96.png',
                vibrate: [200, 100, 200, 100, 200],
                requireInteraction: true,
                tag: `call-${data.callId}`,
                data: {
                    callId: data.callId,
                    callType: data.callType,
                    callerName: data.callerName,
                    callerAvatar: data.callerAvatar,
                    conversationId: data.conversationId,
                },
                actions: [
                    { action: 'accept', title: '✅ Accept' },
                    { action: 'decline', title: '❌ Decline' },
                ],
            });
            return;
        }

        const options = {
            body,
            icon: '/icons/notification-icon-192.png', // Eduprova branded icon
            badge: '/icons/notification-badge-72.png', // Small monochrome badge icon
            image: data?.imageUrl || undefined,        // Preview image if available
            tag: data?.tag || data?.type || 'general', // Groups same-type notifications
            renotify: false,                           // Don't re-alert if same tag
            requireInteraction: data?.type === 'call', // Keep call notifications until dismissed
            silent: false,
            data: {
                ...data,
                deepLink: buildDeepLink(data),
            },
            actions: buildActions(data?.type),
        };

        await self.registration.showNotification(title, options);
    };

    event.waitUntil(showNotificationPromise());
});
function buildDeepLink(data) {
    if (!data) return '/dashboard/notifications';
    
    switch (data.type) {
        case 'chat':        return `/dashboard/messages/${data.senderId || ''}`;
        case 'call':        return `/dashboard/messages?call=${data.callId || ''}`;
        case 'live':        return `/dashboard/meet`;
        case 'meeting':     return `/dashboard/meet`;
        case 'job_alert':   return `/dashboard/jobs`;
        case 'group_added': return `/dashboard/communities/${data.groupId || ''}`;
        case 'social':      return `/dashboard/notifications`;
        default:            return '/dashboard/notifications';
    }
}

function buildActions(type) {
    switch (type) {
        case 'call':
            return [
                { action: 'accept', title: 'Accept' },
                { action: 'decline', title: 'Decline' },
            ];
        case 'meeting':
            return [
                { action: 'view', title: 'View invite' },
            ];
        default:
            return [];
    }
}

