"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Bell,
    Check,
    Trash2,
    Clock,
    Star,
    MessageSquare,
    Package,
    ChevronLeft,
    ChevronRight,
    Search,
    BellOff,
    AlertCircle,
    IndianRupee,
    FileText,
    Settings,
    X
} from 'lucide-react';
import { useRouter } from 'next/navigation';

// Icon mapping based on notification type
const ICON_MAP: Record<string, any> = {
    'proposal_accepted': FileText, // document list icon
    'warning': AlertCircle, // Alert/exclamation icon
    'error': Clock, // Clock/time-sensitive icon
    'payment_received': IndianRupee,
    'message_received': MessageSquare,
    'proposal_received': FileText,
    'info': Bell,
    'promotion': Star
};

// Soft-colored background classes for circular icon containers (highly subtle/pastel)
// (Unified styling is now applied directly below, keeping this type check fallback if needed)

const getNotificationLink = (n: any) => {
    if (n.link) return n.link;
    if (n.data?.link) return n.data.link;

    const type = (n.type || "").toLowerCase();
    const title = (n.title || "").toLowerCase();
    const message = (n.message || "").toLowerCase();
    const data = n.data || {};
    const status = (data.status || "").toLowerCase();

    const isSellerContext =
        typeof window !== "undefined" &&
        (window.location.pathname.startsWith("/seller") ||
            localStorage.getItem("isFreelancer") === "true");

    // 1. Direct Messages
    if (type === "message_received" || type.includes("message") || type.includes("chat")) {
        if (data.orderId) return `/workroom/${data.orderId}`;
        return isSellerContext ? "/seller/messages" : "/client/messages";
    }

    // 2. Proposals & Projects
    if (type === "proposal_received" || title.includes("proposal received") || message.includes("applied for your project")) {
        return data.projectId ? `/client/projects/${data.projectId}` : "/client/projects";
    }

    // 3. Seller Level Up / Promotions
    if (type === "level_up" || type.includes("level") || type === "promotion") {
        return "/seller/marketplace";
    }

    // 4. Pre-Payment: New Order Requests / Awaiting Seller Acceptance
    if (
        title.includes("order request") ||
        message.includes("wants to hire you") ||
        status === "requested" ||
        status === "pending_acceptance"
    ) {
        return isSellerContext ? "/seller/orders?tab=requests" : "/client/orders";
    }

    // 5. Pre-Payment: Awaiting Client Payment (Seller Accepted Request)
    if (
        title.includes("awaiting payment") ||
        title.includes("order request accepted") ||
        message.includes("complete payment") ||
        status === "awaiting_payment" ||
        status === "pending_payment"
    ) {
        if (!isSellerContext && data.orderId) {
            return `/client/checkout/${data.orderId}`;
        }
        return isSellerContext ? "/seller/orders" : "/client/orders";
    }

    // 6. Cancelled, Declined, Expired, or Timeout Orders
    if (
        title.includes("cancelled") ||
        title.includes("declined") ||
        title.includes("expired") ||
        title.includes("timeout") ||
        status === "cancelled" ||
        status === "declined"
    ) {
        return isSellerContext ? "/seller/orders" : "/client/orders";
    }

    // 7. Funded / Paid / In-Progress Workroom Orders
    if (
        type === "proposal_accepted" ||
        type === "payment_received" ||
        type === "delivery_submitted" ||
        title.includes("proposal was accepted") ||
        title.includes("delivery") ||
        title.includes("revision") ||
        title.includes("payment received") ||
        title.includes("session") ||
        status === "in_progress" ||
        status === "active" ||
        status === "delivered" ||
        status === "revision_requested" ||
        status === "completed"
    ) {
        return data.orderId ? `/workroom/${data.orderId}` : (isSellerContext ? "/seller/orders" : "/client/orders");
    }

    // 8. General Order Fallback
    if (type === "order_update" || type.includes("order")) {
        if (data.orderId && !status.includes("cancel") && !status.includes("request")) {
            return `/workroom/${data.orderId}`;
        }
        return isSellerContext ? "/seller/orders" : "/client/orders";
    }

    return "#";
};

export default function NotificationsPage() {
    const router = useRouter();
    
    // Self-refreshing mock notifications state precisely matching the layout and text in the requested image
    const [localNotifications, setLocalNotifications] = useState(() => [
        {
            _id: 'mock-1',
            type: 'proposal_accepted',
            title: 'Proposal Accepted',
            message: 'ABC Company accepted your proposal for Website Redesign',
            isRead: false,
            createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(), // 2h ago -> TODAY
            buttonStyle: 'primary',
            buttonLabel: 'Open Workroom',
            link: '/workroom/123'
        },
        {
            _id: 'mock-2',
            type: 'warning',
            title: 'Revision Requested',
            message: 'Client has requested changes for Logo Design',
            isRead: false,
            createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(), // 4h ago -> TODAY
            buttonStyle: 'primary',
            buttonLabel: 'View Delivery',
            link: '/workroom/124'
        },
        {
            _id: 'mock-3',
            type: 'error',
            title: 'Contract expires in 6 hours',
            message: 'Respond to keep the project active',
            isRead: false,
            createdAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(), // 6h ago -> TODAY
            buttonStyle: 'secondary',
            buttonLabel: 'Respond',
            link: '/project/125'
        },
        {
            _id: 'mock-8',
            type: 'warning',
            title: 'Add Delivery Required',
            message: 'Your active milestone for Graphics Design has been completed. Add your delivery now to request payment.',
            isRead: false,
            createdAt: new Date(Date.now() - 8 * 3600 * 1000).toISOString(), // 8h ago -> TODAY
            buttonStyle: 'primary',
            buttonLabel: 'Add Delivery',
            link: '#'
        },
        {
            _id: 'mock-4',
            type: 'payment_received',
            title: 'Payment Received',
            message: 'You received ₹14,000 for completing the Homepage milestone',
            isRead: true,
            createdAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(), // 12h ago -> TODAY
            buttonStyle: 'secondary',
            buttonLabel: 'View Ledger',
            link: '/client/dashboard',
            amount: 14000
        },
        {
            _id: 'mock-5',
            type: 'message_received',
            title: 'New Message from Sarah',
            message: '"Hi! Can we jump on a quick call to align on the dashboard design?"',
            isRead: true,
            createdAt: new Date(Date.now() - 26 * 3600 * 1000).toISOString(), // 26h ago -> YESTERDAY
            buttonStyle: 'secondary',
            buttonLabel: 'Open Chat',
            link: '/dashboard/messages'
        },
        {
            _id: 'mock-9',
            type: 'proposal_accepted',
            title: 'New Order Received',
            message: 'John Doe placed a new order for Logo Design. Open workroom to submit requirements.',
            isRead: true,
            createdAt: new Date(Date.now() - 28 * 3600 * 1000).toISOString(), // Yesterday
            buttonStyle: 'primary',
            buttonLabel: 'Open Workroom',
            link: '#'
        },
        {
            _id: 'mock-6',
            type: 'proposal_received',
            title: 'Proposal Submitted Successfully',
            message: 'Your proposal for ABC Company has been submitted.',
            isRead: true,
            createdAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(), // Past Week
            link: '#'
        },
        {
            _id: 'mock-10',
            type: 'promotion',
            title: 'Get More Repeat Clients',
            message: 'Offer a 10% discount on your next service to build long-term relationships.',
            isRead: true,
            createdAt: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString(), // Past Week
            buttonStyle: 'primary',
            buttonLabel: 'Create Offer',
            link: '#'
        },
        {
            _id: 'mock-7',
            type: 'info',
            title: 'System Update Completed',
            message: 'FreelanceHub platform has been upgraded to support Next.js 14 optimizations.',
            isRead: true,
            createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(), // Past Week
            link: '#'
        }
    ]);

    const [activeTab, setActiveTab] = useState("All");

    // Interactive mocked notification channels preferences
    const [preferences, setPreferences] = useState({
        projectActivityEmail: true,
        projectActivityPush: true,
        messagesEmail: true,
        messagesPush: true,
        paymentsEmail: true,
        paymentsPush: true,
        platformEmail: false,
        platformPush: true,
    });

    const togglePreference = (key: keyof typeof preferences) => {
        setPreferences(prev => ({ ...prev, [key]: !prev[key] }));
    };

    // Bulk actions
    const markAllAsRead = () => {
        setLocalNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    };

    const clearAll = () => {
        setLocalNotifications([]);
    };

    // Tabs definition matching the requested image tabs (excluding the separate Unread section)
    const tabs = [
        { id: "All", label: "All" },
        { id: "Orders", label: "Orders" },
        { id: "Messages", label: "Messages" },
        { id: "Projects", label: "Projects" },
        { id: "System", label: "System" },
        { id: "Promotions", label: "Promotions" }
    ];

    // Notification helper handlers
    const markAsRead = (id: string) => {
        setLocalNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    };

    const getFilteredNotifications = (tabId: string) => {
        switch (tabId) {
            case "Orders":
                return localNotifications.filter(n => ['proposal_accepted', 'warning', 'error', 'payment_received'].includes(n.type));
            case "Messages":
                return localNotifications.filter(n => n.type === 'message_received');
            case "Projects":
                return localNotifications.filter(n => ['proposal_received', 'proposal_accepted'].includes(n.type));
            case "System":
                return localNotifications.filter(n => ['info', 'warning', 'error'].includes(n.type));
            case "Promotions":
                return localNotifications.filter(n => n.type === 'promotion');
            case "All":
            default:
                return localNotifications;
        }
    };

    const getTabCount = (tabId: string) => {
        return getFilteredNotifications(tabId).length;
    };

    const tabNotifications = getFilteredNotifications(activeTab);

    // Grouping notifications chronologically
    const getGroupedNotifications = (notificationsList: typeof tabNotifications) => {
        const today: typeof tabNotifications = [];
        const yesterday: typeof tabNotifications = [];
        const pastWeek: typeof tabNotifications = [];

        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfYesterday = new Date(startOfToday.getTime() - 24 * 3600 * 1000);

        notificationsList.forEach(n => {
            const notifDate = new Date(n.createdAt);
            if (notifDate >= startOfToday) {
                today.push(n);
            } else if (notifDate >= startOfYesterday) {
                yesterday.push(n);
            } else {
                pastWeek.push(n);
            }
        });

        return [
            { title: "Today", data: today },
            { title: "Yesterday", data: yesterday },
            { title: "Past Week", data: pastWeek }
        ].filter(group => group.data.length > 0);
    };

    const groupedSections = getGroupedNotifications(tabNotifications);

    const formatTime = (dateStr: string) => {
        const date = new Date(dateStr);
        const now = new Date();
        const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
        
        if (diff < 60) return "Just now";
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        if (diff < 2 * 86400) return "Yesterday";
        return date.toLocaleDateString();
    };

    const handleActionClick = (e: React.MouseEvent, notif: any) => {
        e.stopPropagation();
        markAsRead(notif._id);
        const link = getNotificationLink(notif);
        if (link && link !== '#') {
            router.push(link);
        }
    };

    const handleCardClick = (notif: any) => {
        markAsRead(notif._id);
        const link = getNotificationLink(notif);
        if (link && link !== '#') {
            router.push(link);
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] py-10 font-plus-jakarta text-slate-800">
            {/* Same max-width and padding as the application header bar */}
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10">
                
                {/* Header Row - Back button replaces static bell icon */}
                <div className="flex items-start gap-4 mb-8">
                    <button 
                        onClick={() => router.back()} 
                        className="w-14 h-14 rounded-2xl bg-white border border-slate-200/60 hover:border-slate-300 text-slate-600 hover:text-[#1E62FF] flex items-center justify-center shrink-0 shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
                        title="Back"
                    >
                        <ChevronLeft className="w-6.5 h-6.5 transition-transform group-hover:-translate-x-0.5" />
                    </button>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">Notifications</h1>
                        <p className="text-sm text-slate-500 font-medium mt-1">
                            Stay updated with your projects, messages, orders and platform activity.
                        </p>
                    </div>
                </div>

                {/* Tabs Bar Container */}
                <div className="bg-white border border-slate-200/60 rounded-full p-2.5 flex items-center gap-3 overflow-x-auto no-scrollbar shadow-xs mb-8 relative">
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        const count = getTabCount(tab.id);
                        
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`relative flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap cursor-pointer z-10`}
                            >
                                {isActive && (
                                    <motion.span
                                        layoutId="activeTabPill"
                                        className="absolute inset-0 bg-gradient-to-r from-[#1E62FF] to-[#D659FF] rounded-full z-[-1]"
                                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                    />
                                )}
                                <span className={`transition-colors duration-200 ${isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'}`}>
                                    {tab.label}
                                </span>
                                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full transition-colors duration-200 ${
                                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                                }`}>
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Main 2-Column Content Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    
                    {/* Left Column: Notifications List Container */}
                    <div className="lg:col-span-8">
                        {groupedSections.length > 0 ? (
                            <div className="bg-white rounded-3xl border border-slate-200/60 shadow-2xs overflow-hidden divide-y divide-slate-100">
                                {groupedSections.map((section) => (
                                    <div key={section.title} className="first:border-t-0">
                                        {/* Chronological Section Header integrated into the card with border-b */}
                                        <div className="bg-slate-50/60 py-3.5 px-6 border-b border-slate-100/80 flex items-center justify-between">
                                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                                {section.title}
                                            </h4>
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200/50 text-slate-500">
                                                {section.data.length}
                                            </span>
                                        </div>

                                        {/* Section Notification List items */}
                                        <div className="divide-y divide-slate-100">
                                            <AnimatePresence mode="popLayout">
                                                {section.data.map((notif) => {
                                                    return (
                                                        <motion.div
                                                             layout
                                                             initial={{ opacity: 0, y: 12 }}
                                                             animate={{ opacity: 1, y: 0 }}
                                                             exit={{ opacity: 0, scale: 0.98 }}
                                                             key={notif._id}
                                                             onClick={() => handleCardClick(notif)}
                                                             className="relative overflow-hidden bg-white py-4.5 px-6 hover:bg-slate-50/40 transition-all duration-200 flex items-center justify-between gap-4 cursor-pointer group"
                                                         >
                                                             <div className="flex items-center gap-4 flex-1 min-w-0">
                                                                 {/* Unified Icon color styling for clean look */}
                                                                 <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-blue-100/60 bg-blue-50/50 text-[#1E62FF]">
                                                                     {React.createElement(ICON_MAP[notif.type] || Bell, { className: "w-4.5 h-4.5" })}
                                                                 </div>

                                                                 <div className="flex-1 min-w-0">
                                                                     <div className="flex items-center gap-2 flex-wrap">
                                                                         <h3 className="text-base font-bold text-slate-900 leading-tight">
                                                                             {notif.title}
                                                                         </h3>
                                                                         {!notif.isRead && (
                                                                             <span className="w-2 h-2 rounded-full bg-gradient-to-r from-[#1E62FF] to-[#D659FF] shadow-sm shrink-0 animate-pulse"></span>
                                                                         )}
                                                                         {/* Consistent inline Date Placement next to title */}
                                                                         <span className="text-xs text-slate-400 font-semibold ml-1 shrink-0">
                                                                             • {formatTime(notif.createdAt)}
                                                                         </span>
                                                                     </div>
                                                                     <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-medium leading-relaxed">
                                                                         {notif.message}
                                                                     </p>
                                                                 </div>
                                                             </div>

                                                             {/* Right Action Button or Chevron - outlined pill without background */}
                                                             <div className="shrink-0 flex items-center">
                                                                 {notif.buttonLabel ? (
                                                                     <button
                                                                         onClick={(e) => handleActionClick(e, notif)}
                                                                         className="px-4 py-1.5 text-xs sm:text-sm font-bold rounded-full border border-slate-200 hover:border-[#1E62FF] text-slate-600 hover:text-[#1E62FF] hover:bg-blue-50/20 flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer bg-transparent"
                                                                     >
                                                                         <span>{notif.buttonLabel}</span>
                                                                         <ChevronRight className="w-4 h-4 text-current" />
                                                                     </button>
                                                                 ) : (
                                                                     <div className="pr-1.5">
                                                                         <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-600 transition-colors" />
                                                                     </div>
                                                                 )}
                                                             </div>
                                                         </motion.div>
                                                    );
                                                })}
                                            </AnimatePresence>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="bg-white rounded-3xl border border-slate-200/60 shadow-2xs overflow-hidden">
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="py-24 flex flex-col items-center justify-center text-center px-6"
                                >
                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 mb-6 border border-slate-200/60 shadow-inner">
                                        <BellOff size={28} />
                                    </div>
                                    <h3 className="text-lg font-bold text-[#0A0A0A] mb-2">All caught up!</h3>
                                    <p className="text-xs text-slate-400 max-w-sm font-medium leading-relaxed">
                                        You have no notifications in this category. We'll update you when there's new activity.
                                    </p>
                                </motion.div>
                            </div>
                        )}
                    </div>

                    {/* Right Column: Dashboard Sidebar */}
                    <div className="lg:col-span-4 space-y-6">
                        
                        {/* Overview & Quick Actions Card */}
                        <div className="bg-white rounded-3xl border border-slate-200/60 p-6 shadow-2xs space-y-5">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                <h3 className="text-xs font-bold tracking-wider text-slate-400 uppercase">Overview</h3>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-slate-50/60 border border-slate-100/50 rounded-2xl p-4 text-center">
                                    <span className="block text-3xl font-extrabold text-[#1E62FF]">
                                        {localNotifications.filter(n => !n.isRead).length}
                                    </span>
                                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-1 block">Unread</span>
                                </div>
                                <div className="bg-slate-50/60 border border-slate-100/50 rounded-2xl p-4 text-center">
                                    <span className="block text-3xl font-extrabold text-slate-700">
                                        {localNotifications.length}
                                    </span>
                                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-1 block">Total</span>
                                </div>
                            </div>

                            <div className="space-y-2.5 pt-1">
                                <button
                                    onClick={markAllAsRead}
                                    disabled={localNotifications.filter(n => !n.isRead).length === 0}
                                    className="w-full py-3 px-4 rounded-2xl border border-slate-200 hover:border-[#1E62FF]/40 text-xs sm:text-sm font-bold text-slate-700 hover:text-[#1E62FF] bg-white hover:bg-blue-50/10 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    <Check className="w-4.5 h-4.5 text-emerald-500" />
                                    <span>Mark all as read</span>
                                </button>
                                <button
                                    onClick={clearAll}
                                    disabled={localNotifications.length === 0}
                                    className="w-full py-3 px-4 rounded-2xl border border-rose-100/80 text-xs sm:text-sm font-bold text-rose-600 hover:text-rose-700 bg-rose-50/20 hover:bg-rose-50/60 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    <Trash2 className="w-4.5 h-4.5 text-rose-500" />
                                    <span>Clear all</span>
                                </button>
                            </div>
                        </div>

                        {/* Interactive Preferences Card */}
                        <div className="bg-white rounded-3xl border border-slate-200/60 p-6 shadow-2xs space-y-5">
                            <div className="border-b border-slate-100 pb-3">
                                <h3 className="text-xs font-bold tracking-wider text-slate-400 uppercase">Preferences</h3>
                                <p className="text-[11px] text-slate-400 font-medium mt-1">Configure your alert channels</p>
                            </div>

                            <div className="space-y-4 divide-y divide-slate-100">
                                {[
                                    { label: 'Project Activity', desc: 'Updates on proposals & bids', keys: { email: 'projectActivityEmail' as const, push: 'projectActivityPush' as const } },
                                    { label: 'Messages & Chats', desc: 'Direct message notifications', keys: { email: 'messagesEmail' as const, push: 'messagesPush' as const } },
                                    { label: 'Payments & Billing', desc: 'Milestone and payout warnings', keys: { email: 'paymentsEmail' as const, push: 'paymentsPush' as const } },
                                    { label: 'Platform & Promos', desc: 'Tips, offers, and new features', keys: { email: 'platformEmail' as const, push: 'platformPush' as const } }
                                ].map((pref, idx) => (
                                    <div key={pref.label} className={`flex items-center justify-between gap-4 ${idx > 0 ? 'pt-4' : ''}`}>
                                        <div className="min-w-0">
                                            <span className="block text-xs sm:text-sm font-bold text-slate-800 leading-tight">{pref.label}</span>
                                            <span className="block text-[11px] text-slate-400 font-medium mt-1 leading-normal">{pref.desc}</span>
                                        </div>
                                        
                                        <div className="flex items-center gap-3 shrink-0">
                                            {/* Email Toggle */}
                                            <button 
                                                onClick={() => togglePreference(pref.keys.email)}
                                                className={`w-9 h-6 rounded-full p-0.5 transition-colors duration-200 focus:outline-hidden cursor-pointer relative ${
                                                    preferences[pref.keys.email] ? 'bg-[#1E62FF]' : 'bg-slate-200'
                                                }`}
                                                title={`Toggle Email alerts for ${pref.label}`}
                                            >
                                                <div className={`bg-white w-5 h-5 rounded-full shadow-sm transform transition-transform duration-200 absolute top-0.5 left-0.5 ${
                                                    preferences[pref.keys.email] ? 'translate-x-3' : 'translate-x-0'
                                                }`} />
                                            </button>
                                            
                                            {/* Push Toggle */}
                                            <button 
                                                onClick={() => togglePreference(pref.keys.push)}
                                                className={`w-9 h-6 rounded-full p-0.5 transition-colors duration-200 focus:outline-hidden cursor-pointer relative ${
                                                    preferences[pref.keys.push] ? 'bg-[#D659FF]' : 'bg-slate-200'
                                                }`}
                                                title={`Toggle Push alerts for ${pref.label}`}
                                            >
                                                <div className={`bg-white w-5 h-5 rounded-full shadow-sm transform transition-transform duration-200 absolute top-0.5 left-0.5 ${
                                                    preferences[pref.keys.push] ? 'translate-x-3' : 'translate-x-0'
                                                }`} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            
                            <div className="flex items-center justify-between gap-2 pt-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-wider bg-slate-50/50 p-3 rounded-2xl border border-slate-100/50">
                                <div className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#1E62FF]"></span>
                                    <span>Email</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#D659FF]"></span>
                                    <span>Push</span>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

            </div>
        </div>
    );
}

