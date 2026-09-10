"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  X,
  Bell,
  BellOff,
  Check,
  Trash2,
  MessageSquare,
  Package,
  CreditCard,
  FileText,
  AlertCircle,
  Sparkles,
  ExternalLink,
  CheckCircle,
  Activity,
  XCircle,
  TrendingUp
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: any[];
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
}

const getTimeAgo = (dateStr: string) => {
  if (!dateStr) return "Just now";
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  } catch {
    return "Recently";
  }
};

const getNotificationDetails = (n: any) => {
  const t = [n.type, n.title, n.message].filter(Boolean).join(" ").toLowerCase();

  if (t.includes("cancel") || t.includes("reject") || t.includes("decline")) {
    return {
      icon: XCircle,
      bg: "bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400",
      border: "border-rose-100 dark:border-rose-900/50"
    };
  }
  if (t.includes("accept") || t.includes("success") || t.includes("complete") || t.includes("approve")) {
    return {
      icon: CheckCircle,
      bg: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400",
      border: "border-emerald-100 dark:border-emerald-900/50"
    };
  }
  if (t.includes("status update") || t.includes("progress")) {
    return {
      icon: TrendingUp,
      bg: "bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/30 dark:text-fuchsia-400",
      border: "border-fuchsia-100 dark:border-fuchsia-900/50"
    };
  }
  if (t.includes("proposal") || t.includes("bid") || t.includes("project") || t.includes("document") || t.includes("contract")) {
    return {
      icon: FileText,
      bg: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400",
      border: "border-indigo-100 dark:border-indigo-900/50"
    };
  }
  if (t.includes("message") || t.includes("chat")) {
    return {
      icon: MessageSquare,
      bg: "bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400",
      border: "border-blue-100 dark:border-blue-900/50"
    };
  }
  if (t.includes("order") || t.includes("milestone") || t.includes("delivery") || t.includes("gig")) {
    return {
      icon: Package,
      bg: "bg-purple-50 text-purple-600 dark:bg-purple-950/30 dark:text-purple-400",
      border: "border-purple-100 dark:border-purple-900/50"
    };
  }
  if (t.includes("payment") || t.includes("escrow") || t.includes("fund") || t.includes("paid")) {
    return {
      icon: CreditCard,
      bg: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400",
      border: "border-emerald-100 dark:border-emerald-900/50"
    };
  }
  if (t.includes("warning") || t.includes("alert") || t.includes("error")) {
    return {
      icon: AlertCircle,
      bg: "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400",
      border: "border-amber-100 dark:border-amber-900/50"
    };
  }
  return {
    icon: Bell,
    bg: "bg-slate-50 text-slate-600 dark:bg-slate-900/50 dark:text-slate-400",
    border: "border-slate-100 dark:border-slate-800"
  };
};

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

export default function NotificationDrawer({
  isOpen,
  onClose,
  notifications,
  unreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification
}: NotificationDrawerProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [width, setWidth] = useState(420);
  const [isResizing, setIsResizing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Prevent body scrolling when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = window.innerWidth - e.clientX;
      const minWidth = 420;
      const maxWidth = window.innerWidth * 0.5;
      const constrainedWidth = Math.min(Math.max(newWidth, minWidth), maxWidth);
      setWidth(constrainedWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  // Lock background page scroll & pause Lenis when notification drawer is open
  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  const filteredNotifications = notifications.filter((n) => {
    if (filter === "unread") return !n.isRead;
    return true;
  });

  return (
    <div className="fixed inset-0 z-[100] flex justify-end font-plus-jakarta">
      {/* Backdrop Layer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 cursor-pointer"
      />

      {/* Drawer Panel */}
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "tween", duration: 0.2, ease: "easeOut" }}
        className="relative w-full h-full bg-white dark:bg-zinc-950 border-l border-slate-200/80 dark:border-zinc-800/85 shadow-2xl flex flex-col z-10"
        style={isMobile ? undefined : { width: `${width}px`, maxWidth: "50%" }}
        data-lenis-prevent
      >
        {/* Drag Resize Handle */}
        {!isMobile && (
          <div
            onMouseDown={(e) => {
              e.preventDefault();
              setIsResizing(true);
            }}
            className={`absolute left-0 top-0 w-1.5 h-full cursor-ew-resize z-50 transition-colors ${isResizing ? "bg-blue-600/30" : "hover:bg-blue-600/10"
              }`}
          />
        )}
        {/* Header Block */}
        <div className="p-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[16px] font-black text-slate-800 dark:text-zinc-150 tracking-tight uppercase">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">
                {unreadCount} New
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-zinc-800/60 rounded-xl transition-all active:scale-95 text-slate-400 hover:text-slate-650 dark:hover:text-zinc-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Filter Controls & Bulk Action Bar */}
        <div className="px-5 py-3 border-b border-slate-100 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setFilter("all")}
              className={`px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-md transition-all ${filter === "all"
                ? "bg-slate-100 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100"
                : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-900/50"
                }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter("unread")}
              className={`px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-md transition-all ${filter === "unread"
                ? "bg-slate-100 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100"
                : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-900/50"
                }`}
            >
              Unread
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-[9.5px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1.5 transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              Mark all as read
            </button>
          )}
        </div>

        {/* Notification Scroll Workspace */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1 custom-scrollbar" data-lenis-prevent>
          {filteredNotifications.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="w-14 h-14 bg-slate-50 dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl flex items-center justify-center mb-4 text-slate-350 dark:text-zinc-650 animate-pulse">
                <BellOff className="w-6 h-6" />
              </div>
              <h3 className="text-[13px] font-extrabold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                {filter === "unread" ? "No unread alerts" : "Inbox is empty"}
              </h3>
              <p className="text-slate-450 dark:text-zinc-500 text-[10.5px] font-medium leading-relaxed max-w-[240px]">
                {filter === "unread"
                  ? "You have processed all time-critical activity alerts."
                  : "Check back later for client offers, workspace changes, and milestones events."}
              </p>
            </div>
          ) : (
            filteredNotifications.map((n) => {
              const details = getNotificationDetails(n);
              const Icon = details.icon;
              return (
                <div
                  key={n._id}
                  onClick={async () => {
                    if (!n.isRead) {
                      await markAsRead(n._id);
                    }
                    const link = getNotificationLink(n);
                    if (link && link !== "#") {
                      onClose();
                      router.push(link);
                    }
                  }}
                  className={`group relative p-3 rounded-xl transition-all duration-200 cursor-pointer flex gap-3 ${n.isRead
                    ? "bg-transparent hover:bg-slate-50/80 dark:hover:bg-zinc-900/40"
                    : "bg-blue-50/30 hover:bg-blue-50/60 dark:bg-blue-900/10 dark:hover:bg-blue-900/20"
                    }`}
                >
                  {!n.isRead && (
                    <div className="absolute left-0 top-3 bottom-3 w-[3px] bg-blue-600 dark:bg-blue-500 rounded-r-full" />
                  )}

                  {/* Left-hand Icon badge */}
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border ${details.bg} ${details.border}`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </div>

                  {/* Body Content */}
                  <div className="flex-1 min-w-0 pr-6 flex flex-col justify-center">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[12.5px] font-bold text-slate-800 dark:text-zinc-200 truncate">
                        {n.title || "Notification"}
                      </span>
                      <p className="text-[11.5px] font-medium text-slate-500 dark:text-zinc-400 line-clamp-2">
                        {n.message}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="text-[9.5px] font-medium text-slate-400 dark:text-zinc-500 whitespace-nowrap">
                        {getTimeAgo(n.createdAt)}
                      </span>
                      {n.buttonLabel && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 group-hover:underline">
                          {n.buttonLabel}
                          <ExternalLink className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions Layer on Hover (desktop) */}
                  <div className="absolute right-3 top-4 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    {!n.isRead && (
                      <button
                        title="Mark as read"
                        onClick={async (e) => {
                          e.stopPropagation();
                          await markAsRead(n._id);
                        }}
                        className="p-1.5 bg-white dark:bg-zinc-950 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-md text-slate-400 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400 transition-colors shadow-xs border border-slate-100 dark:border-zinc-800"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      title="Delete notification"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await deleteNotification(n._id);
                      }}
                      className="p-1.5 bg-white dark:bg-zinc-950 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-md text-slate-400 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 transition-colors shadow-xs border border-slate-100 dark:border-zinc-800"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </motion.div>
    </div>
  );
}
