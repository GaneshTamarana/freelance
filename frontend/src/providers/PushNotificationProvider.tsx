'use client';

import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { Bell, X } from 'lucide-react';

interface PushNotificationContextType {
    permission: NotificationPermission;
    requestPermission: () => Promise<boolean>;
}

const PushNotificationContext = createContext<PushNotificationContextType>({
    permission: 'default',
    requestPermission: async () => false,
});

export const usePushNotificationContext = () =>
    useContext(PushNotificationContext);

interface Props {
    children: React.ReactNode;
    onCallNotification?: (callId: string) => void;
}

export default function PushNotificationProvider({
    children,
    onCallNotification,
}: Props) {
    const { data: session } = useSession();
    const { permission, requestPermission } = usePushNotifications({
        onCallNotification,
    });

    useEffect(() => {
        if (!session?.user) return;
        if (typeof window === 'undefined') return;
        if (!('Notification' in window)) return;

        const currentPermission = Notification.permission;

        // Only prompt if permission hasn't been decided yet
        if (currentPermission !== 'default') return;

        // Show once per user until they decide (granted or denied)
        // We use localStorage to persist across browser restarts
        const userIdentifier = (session.user as any).id || 'user';
        const PROMPT_KEY = `fcm_prompt_${userIdentifier}`;
        const lastPrompted = localStorage.getItem(PROMPT_KEY);

        // If we've prompted recently, don't prompt again
        if (lastPrompted) {
            const lastTime = parseInt(lastPrompted, 10);
            if (!isNaN(lastTime)) {
                // Only prompt once every 30 days if they haven't granted permission
                const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
                if (Date.now() - lastTime < THIRTY_DAYS) return;
            } else if (lastPrompted === '1') {
                // Backward compatibility for old sessionStorage value
                return;
            }
        }

        // Store current timestamp as we're about to show the prompt
        localStorage.setItem(PROMPT_KEY, Date.now().toString());

        const timer = setTimeout(() => {
            toast.custom((id) => (
                <div className="w-[calc(100vw-2rem)] sm:w-[450px] font-sans bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-4 shadow-xl flex items-start gap-3.5 pointer-events-auto transition-all duration-300 animate-in fade-in slide-in-from-bottom-4">
                    <div className="shrink-0 w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-100 dark:border-indigo-900/40 shadow-2xs mt-0.5">
                        <Bell className="w-[18px] h-[18px] text-indigo-600 dark:text-indigo-400" />
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                                Push Notifications
                            </h3>
                            <button
                                onClick={() => toast.dismiss(id)}
                                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors -mr-1 cursor-pointer"
                                aria-label="Close notification"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium leading-relaxed mb-3">
                            Stay updated with real-time alerts for your messages and meetings.
                        </p>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => {
                                    toast.dismiss(id);
                                    requestPermission().then((granted) => {
                                        if (granted) {
                                            toast.success('Notifications enabled! 🎉');
                                        } else {
                                            toast.error('Notifications blocked.');
                                        }
                                    });
                                }}
                                className="h-8 px-3.5 bg-[#6941C6] hover:bg-[#53389E] text-white text-xs font-semibold rounded-lg transition-all shadow-2xs cursor-pointer flex items-center justify-center active:scale-95"
                            >
                                Enable Now
                            </button>
                            <button
                                onClick={() => toast.dismiss(id)}
                                className="h-8 px-3.5 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 text-xs font-medium rounded-lg transition-all cursor-pointer flex items-center justify-center active:scale-95"
                            >
                                Maybe Later
                            </button>
                        </div>
                    </div>
                </div>
            ), {
                duration: 15000,
                position: 'bottom-right',
                unstyled: true,
                className: '!p-0 !bg-transparent !shadow-none !border-none !rounded-none !m-0 !w-auto sm:!w-[450px]',
                style: {
                    width: '450px',
                    maxWidth: 'calc(100vw - 2rem)',
                },
            });
        }, 3000);

        return () => clearTimeout(timer);
    }, [session?.user, requestPermission]);

    const contextValue = useMemo(() => ({ permission, requestPermission }), [permission, requestPermission]);

    return (
        <PushNotificationContext.Provider value={contextValue}>
            {children}
        </PushNotificationContext.Provider>
    );
}
