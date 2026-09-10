"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Calendar,
  ArrowRight,
  Rocket,
  SlidersHorizontal,
  ArrowUpDown,
  Search,
  Star,
  ShieldCheck,
  CheckCircle2,
  Clock,
  FileCheck,
  X,
  Layers,
  Zap,
  Briefcase,
  LayoutGrid,
  Table as TableIcon,
  Folder,
  MoreVertical
} from "lucide-react";
import { useOrders } from "@/hooks/freelance/useOrders";
import { toast } from "sonner";
import { freelanceApi } from "@/lib/freelance-api";
import { getAvatarUrl } from "@/lib/utils";
import { OrderCardListSkeleton } from "@/components/skeletons/variants/OrderCardListSkeleton";
import ConfirmationModal from "@/components/ui/ConfirmationModal";

const getOrderProgress = (order: any) => {
  if (order.status === 'completed') return 100;
  if (order.status === 'delivered') return 90;
  if (!order.milestones || order.milestones.length === 0) {
    if (order.status === 'in_progress') return 50;
    if (order.status === 'requirements_sent') return 15;
    return 5;
  }
  const completed = order.milestones.filter((m: any) => m.status === 'completed' || m.status === 'released').length;
  return Math.round((completed / order.milestones.length) * 100);
};

const formatDateShort = (dateStr?: string) => {
  if (!dateStr) return "N/A";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "N/A";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

export const getDeadlineInfo = (order: any) => {
  if (order.status === 'completed') {
    return {
      text: `Completed ${formatDateShort(order.updatedAt || order.createdAt)}`,
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />,
      color: "text-slate-600 dark:text-zinc-400"
    };
  }

  const dateStr = order.dueDate || order.deadline;
  if (!dateStr) {
    return {
      text: formatDateShort(order.createdAt),
      icon: <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />,
      color: "text-slate-500 dark:text-zinc-400"
    };
  }

  const date = new Date(dateStr);
  if (isNaN(date.getTime())) {
    return {
      text: formatDateShort(dateStr),
      icon: <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />,
      color: "text-slate-500 dark:text-zinc-400"
    };
  }

  const now = new Date();
  const diffTime = date.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      text: `Overdue by ${Math.abs(diffDays)}d`,
      icon: <Clock className="w-3.5 h-3.5 text-rose-500 shrink-0" />,
      color: "text-rose-600 dark:text-rose-400 font-semibold"
    };
  } else if (diffDays === 0) {
    return {
      text: `Due Today`,
      icon: <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />,
      color: "text-slate-500 dark:text-zinc-400 font-medium"
    };
  } else {
    return {
      text: `Due in ${diffDays}d`,
      icon: <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />,
      color: "text-slate-500 dark:text-zinc-400 font-medium"
    };
  }
};

// Custom Clean & De-cluttered Order Card Tile
const OrderCardTile = ({ order, onRefresh }: { order: any; onRefresh: () => void }) => {
  const router = useRouter();
  const [isCancelling, setIsCancelling] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const seller = order.sellerId || order.freelancerId || order.seller;
  const sellerName = seller?.firstName ? `${seller.firstName} ${seller.lastName}` : (seller?.name || seller?.username || "Freelancer");
  const avatar = getAvatarUrl(seller?.avatar || seller?.profileImage, seller?._id);
  const initials = `${seller?.firstName?.[0] || sellerName[0] || 'F'}`.toUpperCase();

  const title = order.projectTitle || order.gigId?.title || order.title || "Freelance Work Contract";
  const price = order.totalAmount || order.price || order.budget || 0;
  const progress = getOrderProgress(order);

  const isGigOrder = !!order.gigId;
  const packageTier = (order.packageTier || order.packageType || (isGigOrder ? "STANDARD" : "CUSTOM")).toUpperCase();

  // Status Badges & Styling
  const getStatusBadge = () => {
    switch (order.status) {
      case 'pending_seller_acceptance':
        return { label: 'NEW REQUEST', bg: 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200/60 dark:border-purple-800/60' };
      case 'awaiting_payment':
        return { label: 'AWAITING PAYMENT', bg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/60 dark:border-amber-800/60' };
      case 'pending_requirements':
        return { label: 'REQUIREMENTS NEEDED', bg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/60 dark:border-amber-800/60' };
      case 'in_progress':
      case 'requirements_sent':
        return { label: 'IN PROGRESS', bg: 'bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary dark:text-brand-primary-light border-brand-primary/30' };
      case 'delivered':
      case 'under_review':
        return { label: 'REVIEW DELIVERY', bg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800/60' };
      case 'revision_requested':
        return { label: 'REVISION REQUESTED', bg: 'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border-orange-200/60 dark:border-orange-800/60' };
      case 'at_risk':
      case 'disputed':
        return { label: 'AT RISK', bg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/60 dark:border-rose-800/60' };
      case 'completed':
        return { label: 'COMPLETED', bg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800/60' };
      case 'cancelled':
        return { label: 'CANCELLED', bg: 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-700' };
      default:
        return { label: (order.status || 'ACTIVE').toUpperCase(), bg: 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200' };
    }
  };

  const statusBadge = getStatusBadge();

  // Active milestone / deliverable status info
  const milestones = order.milestones || [];
  const completedMilestones = milestones.filter((m: any) => m.status === 'completed' || m.status === 'released').length;
  const milestoneProgress = milestones.length > 0 ? Math.round((completedMilestones / milestones.length) * 100) : 0;
  const activeMilestone = milestones.find((m: any) => m.status === 'in_progress' || m.status === 'in-progress' || m.status === 'pending') || milestones[0];
  const fileCount = order.deliveryFiles?.length || (order.deliveryUrl ? 1 : 0);

  const deadlineInfo = getDeadlineInfo(order);

  // Top-Right Status Badge Indicator (Unified Single Neutral Color Scheme)
  const renderTopRightStatus = () => {
    const neutralBadge = "flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-zinc-400 shrink-0";
    const neutralDot = "w-2 h-2 rounded-full bg-slate-400 dark:bg-zinc-500 shrink-0";

    switch (order.status) {
      case 'delivered':
      case 'under_review':
        return (
          <div className={neutralBadge}>
            <span className={neutralDot} />
            <span>Awaiting Review</span>
          </div>
        );

      case 'revision_requested':
        return (
          <div className={neutralBadge}>
            <span className={neutralDot} />
            <span>Revision Requested</span>
          </div>
        );

      case 'completed':
        return (
          <div className={neutralBadge}>
            <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400 shrink-0" />
            <span>Completed</span>
          </div>
        );

      case 'cancelled':
        return (
          <div className={neutralBadge}>
            <span className={neutralDot} />
            <span>Cancelled</span>
          </div>
        );

      case 'pending_seller_acceptance':
        return (
          <div className={neutralBadge}>
            <span className={neutralDot} />
            <span>Sent Request</span>
          </div>
        );

      case 'pending_requirements':
        return (
          <div className={neutralBadge}>
            <span className={neutralDot} />
            <span>Requirements Needed</span>
          </div>
        );

      case 'awaiting_payment':
        return (
          <div className={neutralBadge}>
            <span className={neutralDot} />
            <span>Awaiting Payment</span>
          </div>
        );

      case 'in_progress':
      case 'requirements_sent':
      default:
        return (
          <div className={neutralBadge}>
            <span className={neutralDot} />
            <span>In Progress</span>
          </div>
        );
    }
  };

  // Middle State Description Widget
  const renderMiddleStateWidget = () => {
    switch (order.status) {
      case 'in_progress':
      case 'requirements_sent':
        if (milestones.length === 0) return null;
        return (
          <div className="space-y-1.5 py-0.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-zinc-400">
              <span className="truncate">
                Milestones {completedMilestones}/{milestones.length}
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-zinc-100 shrink-0 ml-2">{progress}%</span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 rounded-full ${progress === 100 ? 'bg-emerald-500' : progress > 60 ? 'bg-indigo-600' : 'bg-purple-600'
                  }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const handleCancelRequest = async () => {
    if (order.isMock) {
      toast.info("This is a mock request preview.");
      return;
    }

    setIsCancelling(true);
    try {
      await freelanceApi.cancelOrderRequest(order._id);
      toast.success("Request cancelled successfully.");
      onRefresh();
    } catch {
      toast.error("Failed to cancel request.");
    } finally {
      setIsCancelling(false);
      setShowCancelConfirm(false);
    }
  };

  const handleOpenWorkroom = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (order.isMock) {
      toast.info("This is a mock request preview.");
      return;
    }
    const currentUrl = encodeURIComponent(window.location.pathname + window.location.search);
    router.push(`/workroom/${order._id}?returnUrl=${currentUrl}`);
  };

  if (!isGigOrder) {
    const categoryName = order.projectId?.category || order.category || "Programming & Tech";
    const descriptionText = order.projectId?.description || order.description || order.summary || "We are looking for an experienced full-stack developer to build a modern SaaS dashboard for our business. The application should include user authentication, role-based access control, and milestone tracking.";
    const skillsList = order.projectId?.skillsRequired || order.skills || ["Next.js", "React", "TypeScript", "nestJS", "MongoDB", "REST API"];
    const cleanDesc = descriptionText.replace(/<[^>]*>/g, "").trim();

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        onClick={handleOpenWorkroom}
        className="group relative bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800/90 hover:border-slate-300 dark:hover:border-zinc-700 rounded-2xl p-5 sm:p-5.5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-3.5 cursor-pointer overflow-hidden"
      >
        <div>
          {/* Top Header Row: Folder Category (Left) + Status Badge & 3-Dots Menu (Right) */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-zinc-400 capitalize">
              <Folder className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 shrink-0" />
              <span>{categoryName}</span>
            </div>

            <div className="flex items-center gap-2">
              {renderTopRightStatus()}
            </div>
          </div>

          {/* Title */}
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 truncate group-hover:text-brand-primary dark:group-hover:text-brand-primary-light transition-colors leading-snug tracking-tight mb-2">
            {title}
          </h3>

          {/* Description */}
          {cleanDesc && (
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 font-normal leading-relaxed line-clamp-2 mb-3">
              {cleanDesc}
            </p>
          )}

          {/* Skill Badges Row */}
          {skillsList.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-hidden flex-nowrap h-7 mb-3">
              {skillsList.map((skill: string) => (
                <span key={skill} className="px-2.5 py-0.5 bg-slate-100/90 dark:bg-zinc-800/60 text-xs font-medium text-slate-700 dark:text-zinc-300 rounded-md whitespace-nowrap shrink-0">
                  {skill}
                </span>
              ))}
            </div>
          )}

          {/* Milestone Progress Option */}
          {renderMiddleStateWidget()}
        </div>

        {/* Footer Bar: Amount · Deadline · Freelancer Avatar (Left) + Action Button (Right) */}
        <div className="border-t border-slate-100 dark:border-zinc-800/80 pt-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-base sm:text-lg font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight">
              ₹{price ? price.toLocaleString('en-IN') : '0'}
            </span>

            <span className="text-slate-300 dark:text-zinc-700 font-normal">·</span>

            <div className={`flex items-center gap-1.5 text-xs font-bold ${deadlineInfo.color}`}>
              {deadlineInfo.icon}
              <span>{deadlineInfo.text}</span>
            </div>

            <span className="text-slate-300 dark:text-zinc-700 font-normal">·</span>

            {/* Freelancer Avatar */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-6 h-6 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center">
                {seller?.avatar || seller?.profileImage ? (
                  <img src={avatar} alt={sellerName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-slate-800 text-white font-bold text-[10px] flex items-center justify-center">
                    {initials}
                  </div>
                )}
              </div>
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 truncate max-w-[120px]">{sellerName}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenWorkroom}
            className="h-8 px-3.5 border border-emerald-600 dark:border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-transparent hover:bg-emerald-600 dark:hover:bg-emerald-600 hover:text-white dark:hover:text-white rounded-md text-xs font-bold transition-all shadow-2xs cursor-pointer flex items-center justify-center shrink-0"
          >
            <span>Open Workroom</span>
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        onClick={handleOpenWorkroom}
        className="group relative bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800/90 hover:border-slate-300 dark:hover:border-zinc-700 rounded-2xl p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-4 cursor-pointer overflow-hidden"
      >
        {/* Upper Content Section: Top Metadata Row, Title & Seller Profile */}
        <div className="flex flex-col gap-1.5">
          {/* Top Metadata Row: Clean Category Text (No Icon, No Badge Box) + Status Badge */}
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                {seller?.avatar || seller?.profileImage ? (
                  <img src={avatar} alt={sellerName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-linear-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white text-[10px] font-bold">
                    {initials}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm font-semibold text-slate-800 dark:text-zinc-200 truncate">{sellerName}</span>
                <span className="text-slate-300 dark:text-zinc-700">·</span>
                <div className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                  <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">4.9</span>
                </div>
              </div>
            </div>

            {renderTopRightStatus()}
          </div>

          {/* Title (Single Line Only) */}
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 truncate group-hover:text-brand-primary dark:group-hover:text-brand-primary-light transition-colors leading-snug tracking-tight">
            {title}
          </h3>

          {/* Milestone Progress Bar (if order has milestones) or Package Tier Details */}
          {milestones.length > 0 ? (
            <div className="space-y-1.5 my-1">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-zinc-400">
                <span>Milestones {completedMilestones}/{milestones.length}</span>
                <span className="font-mono font-semibold text-slate-700 dark:text-zinc-300">{milestoneProgress}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all duration-300" style={{ width: `${milestoneProgress}%` }} />
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-zinc-400 mt-0.5">
              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800/80 text-slate-700 dark:text-zinc-300 font-semibold uppercase text-[10px] tracking-wider border border-slate-200/60 dark:border-zinc-700/60">
                {packageTier} Tier
              </span>
              <span>·</span>
              <span className="text-slate-500 dark:text-zinc-400 font-normal">Standard Delivery</span>
            </div>
          )}
        </div>

        {/* 3. State-Dependent Content Widget */}
        {renderMiddleStateWidget()}

        {/* 4. Footer Bar: Price, Deadline & Action Button */}
        <div className="border-t border-slate-100 dark:border-zinc-800/80 pt-3 flex items-center justify-between gap-3 flex-wrap">
          {/* Price & Useful Deadline */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
              ₹{price ? price.toLocaleString('en-IN') : '0'}
            </span>

            <span className="text-slate-300 dark:text-zinc-700 font-normal">·</span>

            {/* Useful Deadline / Date Badge */}
            <div className={`flex items-center gap-1.5 text-xs ${deadlineInfo.color}`}>
              {deadlineInfo.icon}
              <span>{deadlineInfo.text}</span>
            </div>
          </div>

          {/* Primary Action Button (Hidden on completed & cancelled orders) */}
          <div className="flex items-center gap-2">
            {order.status === 'completed' || order.status === 'cancelled' ? null : order.status === 'delivered' || order.status === 'under_review' ? (
              <button
                type="button"
                onClick={handleOpenWorkroom}
                className="h-8 px-3.5 border border-emerald-600 dark:border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-transparent hover:bg-emerald-600 dark:hover:bg-emerald-600 hover:text-white dark:hover:text-white rounded-md text-xs font-semibold transition-all shadow-2xs cursor-pointer flex items-center justify-center"
              >
                <span>Review Delivery</span>
              </button>
            ) : order.status === 'pending_requirements' ? (
              <button
                type="button"
                onClick={handleOpenWorkroom}
                className="h-8 px-3.5 border border-amber-600 dark:border-amber-500 text-amber-600 dark:text-amber-400 bg-transparent hover:bg-amber-600 dark:hover:bg-amber-600 hover:text-white dark:hover:text-white rounded-md text-xs font-semibold transition-all shadow-2xs cursor-pointer flex items-center justify-center"
              >
                <span>Submit Requirements</span>
              </button>
            ) : order.status === 'pending_seller_acceptance' ? (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setShowCancelConfirm(true); }}
                disabled={isCancelling}
                className="h-8 px-3.5 border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 bg-transparent hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white rounded-md text-xs font-semibold transition-all shadow-2xs cursor-pointer flex items-center justify-center"
              >
                {isCancelling ? "Cancelling..." : "Cancel Request"}
              </button>
            ) : order.status === 'awaiting_payment' ? (
              <button
                type="button"
                onClick={handleOpenWorkroom}
                className="h-8 px-3.5 border border-amber-600 dark:border-amber-500 text-amber-600 dark:text-amber-400 bg-transparent hover:bg-amber-600 dark:hover:bg-amber-600 hover:text-white dark:hover:text-white rounded-md text-xs font-semibold transition-all shadow-2xs cursor-pointer flex items-center justify-center"
              >
                <span>Fund Escrow</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenWorkroom}
                className="h-8 px-3.5 border border-brand-primary text-brand-primary dark:text-brand-primary-light bg-transparent hover:bg-brand-primary hover:text-white dark:hover:bg-brand-primary dark:hover:text-white rounded-md text-xs font-bold transition-all shadow-2xs cursor-pointer flex items-center justify-center"
              >
                <span>Enter Workroom</span>
              </button>
            )}
          </div>
        </div>
      </motion.div>

      <ConfirmationModal
        isOpen={showCancelConfirm}
        onCancel={() => setShowCancelConfirm(false)}
        onConfirm={handleCancelRequest}
        title="Cancel Order Request"
        message="Are you sure you want to cancel this order request? This action cannot be undone."
        confirmLabel="Yes, Cancel Request"
        cancelLabel="Keep Order"
        type="danger"
        isLoading={isCancelling}
      />
    </>
  );
};

// Resizable & Clean Table View Layout for Orders
const OrderTableView = ({ orders }: { orders: any[] }) => {
  const router = useRouter();

  // Interactive Resizable Column Widths (in pixels)
  const [colWidths, setColWidths] = useState<Record<string, number>>({
    order: 320,
    freelancer: 200,
    status: 220,
    amount: 120,
    dueDate: 160,
  });

  const [resizingCol, setResizingCol] = useState<string | null>(null);

  const handleMouseDown = (colKey: string, startX: number) => {
    setResizingCol(colKey);
    const startWidth = colWidths[colKey] || 150;

    const onMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - startX;
      const minWidths: Record<string, number> = {
        order: 180,
        freelancer: 130,
        status: 150,
        amount: 90,
        dueDate: 110,
      };
      const minW = minWidths[colKey] || 100;
      setColWidths((prev) => ({
        ...prev,
        [colKey]: Math.max(minW, startWidth + deltaX),
      }));
    };

    const onMouseUp = () => {
      setResizingCol(null);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const columns = [
    { key: "order", label: "Order / Contract", minW: 180 },
    { key: "freelancer", label: "Freelancer", minW: 130 },
    { key: "status", label: "State & Status", minW: 150 },
    { key: "amount", label: "Amount", minW: 90 },
    { key: "dueDate", label: "Due Date", minW: 110 },
  ];

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 overflow-hidden shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse table-fixed">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-zinc-800/50 border-b border-slate-200/80 dark:border-zinc-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-zinc-400 select-none">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  style={{ width: `${colWidths[col.key]}px` }}
                  className="py-3.5 px-4 font-bold relative group/th"
                >
                  <span className="truncate block">{col.label}</span>
                  {/* Resizer Handle */}
                  <div
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      handleMouseDown(col.key, e.clientX);
                    }}
                    className={`absolute right-0 top-0 bottom-0 w-2.5 cursor-col-resize flex justify-center items-center group-hover/th:bg-brand-primary/20 transition-colors z-20 ${resizingCol === col.key ? "bg-brand-primary/30" : ""
                      }`}
                    title="Drag to resize column"
                  >
                    <div
                      className={`w-[2px] h-4 rounded-full transition-colors ${resizingCol === col.key
                        ? "bg-brand-primary"
                        : "bg-slate-300 dark:bg-zinc-700 group-hover/th:bg-brand-primary"
                        }`}
                    />
                  </div>
                </th>
              ))}
              <th scope="col" className="py-3.5 px-4 font-bold text-right w-[140px]">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 text-xs">
            {orders.map((order) => {
              const seller = order.sellerId || order.freelancerId || order.seller;
              const sellerName = seller?.firstName ? `${seller.firstName} ${seller.lastName}` : (seller?.name || seller?.username || "Freelancer");
              const avatar = getAvatarUrl(seller?.avatar || seller?.profileImage, seller?._id);
              const initials = `${seller?.firstName?.[0] || sellerName[0] || 'F'}`.toUpperCase();

              const title = order.projectTitle || order.gigId?.title || order.title || "Freelance Work Contract";
              const price = order.totalAmount || order.price || order.budget || 0;
              const isGigOrder = !!order.gigId;
              const packageTier = (order.packageTier || order.packageType || (isGigOrder ? "STANDARD" : "CUSTOM")).toUpperCase();
              const progress = getOrderProgress(order);
              const fileCount = order.deliveryFiles?.length || (order.deliveryUrl ? 1 : 0);
              const deadlineInfo = getDeadlineInfo(order);

              const handleOpenWorkroom = () => {
                if (order.isMock) {
                  toast.info("This is a mock request preview.");
                  return;
                }
                const currentUrl = encodeURIComponent(window.location.pathname + window.location.search);
                router.push(`/workroom/${order._id}?returnUrl=${currentUrl}`);
              };

              return (
                <tr
                  key={order._id}
                  onClick={handleOpenWorkroom}
                  className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
                >
                  {/* Title & Type */}
                  <td
                    style={{ width: `${colWidths.order}px`, maxWidth: `${colWidths.order}px` }}
                    className="py-3.5 px-4 font-medium text-slate-900 dark:text-zinc-100 overflow-hidden"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold truncate text-base sm:text-[15px] text-slate-900 dark:text-zinc-50 tracking-tight" title={title}>
                        {title}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 capitalize truncate">
                        {isGigOrder ? "Gig Order" : "Project Contract"} · {packageTier}
                      </span>
                    </div>
                  </td>

                  {/* Freelancer */}
                  <td
                    style={{ width: `${colWidths.freelancer}px`, maxWidth: `${colWidths.freelancer}px` }}
                    className="py-3.5 px-4 overflow-hidden"
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div className="w-6 h-6 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                        {seller?.avatar || seller?.profileImage ? (
                          <img src={avatar} alt={sellerName} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-linear-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white text-[9px] font-bold">
                            {initials}
                          </div>
                        )}
                      </div>
                      <span className="font-bold text-slate-800 dark:text-zinc-200 truncate" title={sellerName}>
                        {sellerName}
                      </span>
                    </div>
                  </td>

                  {/* State & Status */}
                  <td
                    style={{ width: `${colWidths.status}px`, maxWidth: `${colWidths.status}px` }}
                    className="py-3.5 px-4 overflow-hidden"
                  >
                    {order.status === 'delivered' || order.status === 'under_review' ? (
                      <div className="flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400 truncate">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                        <span className="truncate">Awaiting Review</span>
                      </div>
                    ) : order.status === 'revision_requested' ? (
                      <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400 truncate">
                        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                        <span className="truncate">Revision Requested</span>
                      </div>
                    ) : order.status === 'completed' ? (
                      <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-zinc-300 truncate">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="truncate">Completed</span>
                      </div>
                    ) : order.status === 'cancelled' ? (
                      <div className="flex items-center gap-1.5 font-bold text-slate-400 truncate">
                        <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-zinc-600 shrink-0" />
                        <span className="truncate">Cancelled</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 truncate">
                        <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0" />
                        <span className="font-bold text-slate-800 dark:text-zinc-200 truncate">In Progress</span>
                        <span className="text-slate-300 dark:text-zinc-700">·</span>
                        <span className="font-mono text-slate-600 dark:text-zinc-400 font-semibold">{progress}%</span>
                      </div>
                    )}
                  </td>

                  {/* Amount */}
                  <td
                    style={{ width: `${colWidths.amount}px`, maxWidth: `${colWidths.amount}px` }}
                    className="py-3.5 px-4 overflow-hidden"
                  >
                    <span className="font-extrabold text-slate-900 dark:text-zinc-50 text-sm truncate block">
                      ₹{price ? price.toLocaleString('en-IN') : '0'}
                    </span>
                  </td>

                  {/* Due Date */}
                  <td
                    style={{ width: `${colWidths.dueDate}px`, maxWidth: `${colWidths.dueDate}px` }}
                    className="py-3.5 px-4 overflow-hidden"
                  >
                    <div className={`flex items-center gap-1.5 text-xs truncate ${deadlineInfo.color}`}>
                      {deadlineInfo.icon}
                      <span className="truncate">{deadlineInfo.text}</span>
                    </div>
                  </td>

                  {/* Action */}
                  <td className="py-3.5 px-4 text-right w-[140px]" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={handleOpenWorkroom}
                      className="h-8 px-3 border border-brand-primary text-brand-primary dark:text-brand-primary-light bg-transparent hover:bg-brand-primary hover:text-white dark:hover:bg-brand-primary dark:hover:text-white rounded-md text-xs font-bold transition-all shadow-2xs cursor-pointer inline-flex items-center justify-center whitespace-nowrap"
                    >
                      Enter Workroom
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default function ClientOrdersPage() {
  const { data: ordersData, isLoading, refetch } = useOrders('client');
  const orders = ordersData?.data || [];

  const [typeFilter, setTypeFilter] = useState<'gigs' | 'projects'>('gigs');
  const [statusFilter, setStatusFilter] = useState<string>('active');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [isMounted, setIsMounted] = useState(false);

  // Read initial state from URL on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const type = params.get('type');
      const status = params.get('status');
      if (type === 'gigs' || type === 'projects') setTypeFilter(type);
      if (status) setStatusFilter(status);
      
      // Delay enabling URL sync to ensure state updates have settled
      setTimeout(() => setIsMounted(true), 50);
    }
  }, []);

  // Update URL silently when filters change
  useEffect(() => {
    if (isMounted && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      let changed = false;
      
      if (typeFilter && params.get('type') !== typeFilter) {
        params.set('type', typeFilter);
        changed = true;
      }
      if (statusFilter && params.get('status') !== statusFilter) {
        params.set('status', statusFilter);
        changed = true;
      }
      
      if (changed) {
        const newUrl = `${window.location.pathname}?${params.toString()}`;
        window.history.replaceState(window.history.state, '', newUrl);
      }
    }
  }, [typeFilter, statusFilter, isMounted]);
  const [isSortOpen, setIsSortOpen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsSortOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Counts for Macro Order Type Segment Switcher (Proposals Page Pattern)
  const typeCounts = useMemo(() => {
    const gigs = orders.filter((o: any) => !!o.gigId || o.serviceType === 'gig').length;
    const projects = orders.filter((o: any) => !o.gigId && (!!o.projectId || o.serviceType !== 'gig')).length;
    return {
      all: orders.length,
      gigs,
      projects
    };
  }, [orders]);

  // Base list filtered by Macro Order Type for Status Pill counts
  const baseOrdersForStatus = useMemo(() => {
    if (typeFilter === 'gigs') {
      return orders.filter((o: any) => !!o.gigId || o.serviceType === 'gig');
    }
    if (typeFilter === 'projects') {
      return orders.filter((o: any) => !o.gigId && (!!o.projectId || o.serviceType !== 'gig'));
    }
    return orders;
  }, [orders, typeFilter]);

  // Counts for Status Pills based on selected Type Filter
  const counts = useMemo(() => {
    const requests = baseOrdersForStatus.filter((o: any) => o.status === 'pending_seller_acceptance').length;
    const awaitingPayment = baseOrdersForStatus.filter((o: any) => o.status === 'awaiting_payment').length;
    const active = baseOrdersForStatus.filter((o: any) =>
      ['in_progress', 'delivered', 'under_review', 'revision_requested', 'at_risk', 'disputed', 'requirements_sent'].includes(o.status)
    ).length;
    const completed = baseOrdersForStatus.filter((o: any) => o.status === 'completed').length;
    const cancelled = baseOrdersForStatus.filter((o: any) => o.status === 'cancelled').length;

    return {
      all: baseOrdersForStatus.length,
      requests,
      awaiting_payment: awaitingPayment,
      active,
      completed,
      cancelled
    };
  }, [baseOrdersForStatus]);

  const filterTabs = [
    { id: 'active', label: 'In Progress', count: counts.active },
    { id: 'requests', label: 'Sent Requests', count: counts.requests },
    { id: 'awaiting_payment', label: 'Awaiting Payment', count: counts.awaiting_payment },
    { id: 'completed', label: 'Completed', count: counts.completed },
    { id: 'cancelled', label: 'Cancelled', count: counts.cancelled }
  ];

  const sortOptions: Record<string, string> = {
    newest: 'Newest',
    oldest: 'Oldest',
    highest_price: 'Highest Budget',
    due_soon: 'Due Soonest'
  };

  const filteredOrders = useMemo(() => {
    let list = [...baseOrdersForStatus];

    // Status filter
    if (statusFilter === 'requests') {
      list = list.filter((o: any) => o.status === 'pending_seller_acceptance');
    } else if (statusFilter === 'awaiting_payment') {
      list = list.filter((o: any) => o.status === 'awaiting_payment');
    } else if (statusFilter === 'active') {
      list = list.filter((o: any) =>
        ['in_progress', 'delivered', 'under_review', 'revision_requested', 'at_risk', 'disputed', 'requirements_sent'].includes(o.status)
      );
    } else if (statusFilter === 'completed') {
      list = list.filter((o: any) => o.status === 'completed');
    } else if (statusFilter === 'cancelled') {
      list = list.filter((o: any) => o.status === 'cancelled');
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((o: any) => {
        const title = (o.projectTitle || o.gigId?.title || o.title || '').toLowerCase();
        const sellerObj = o.sellerId || o.freelancerId || o.seller;
        const sellerName = (sellerObj?.name || sellerObj?.firstName || sellerObj?.username || '').toLowerCase();
        return title.includes(q) || sellerName.includes(q);
      });
    }

    // Sort logic
    list.sort((a: any, b: any) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'highest_price') {
        return (b.totalAmount || b.price || 0) - (a.totalAmount || a.price || 0);
      }
      if (sortBy === 'due_soon') {
        const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
        const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
        return dateA - dateB;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return list;
  }, [baseOrdersForStatus, statusFilter, searchQuery, sortBy]);
  return (
    <div className="min-h-screen bg-[#FBFCFF] dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-plus-jakarta pb-24">
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-4 sm:pt-6">

        {/* Header Row */}
        <div className="pb-4 border-b border-slate-200/80 dark:border-zinc-800 mb-4 sm:mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">Orders</h1>
            <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
              Manage and track all your freelance orders in one place.
            </p>
          </div>

          {/* Top-Right Macro Order Type Switcher (Gig Purchases vs Project Contracts) */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="bg-slate-100/90 dark:bg-zinc-900/90 p-1 rounded-md border border-slate-200/80 dark:border-zinc-800 flex items-center gap-1 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setTypeFilter('gigs')}
                className={`h-8 px-2.5 sm:px-3 rounded-md text-xs sm:text-[13px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer flex-1 sm:flex-initial ${typeFilter === 'gigs'
                  ? "bg-brand-primary text-white shadow-2xs"
                  : "text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-100"
                  }`}
              >
                <Zap className={`w-3.5 h-3.5 shrink-0 ${typeFilter === 'gigs' ? 'text-white' : 'text-slate-500 dark:text-zinc-400'}`} />
                <span>Gig Purchases</span>
              </button>

              <button
                type="button"
                onClick={() => setTypeFilter('projects')}
                className={`h-8 px-2.5 sm:px-3 rounded-md text-xs sm:text-[13px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer flex-1 sm:flex-initial ${typeFilter === 'projects'
                  ? "bg-brand-primary text-white shadow-2xs"
                  : "text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-100"
                  }`}
              >
                <Briefcase className={`w-3.5 h-3.5 shrink-0 ${typeFilter === 'projects' ? 'text-white' : 'text-slate-500 dark:text-zinc-400'}`} />
                <span>Project Contracts</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filter Buttons & Control Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-3.5 mb-5 border-b border-slate-200/60 dark:border-zinc-800">
          {/* Status Filter Buttons (Clean Text Numbers) */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1">
            {filterTabs.map((tab) => {
              const isActive = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`h-10 px-3.5 flex items-center gap-2 rounded-md text-sm font-semibold transition-all cursor-pointer shrink-0 border ${isActive
                    ? "bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary dark:text-brand-primary-light font-bold border-transparent"
                    : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs"
                    }`}
                >
                  <span>{tab.label}</span>
                  <span className={`text-xs font-semibold tabular-nums ${isActive
                    ? "text-brand-primary dark:text-brand-primary-light"
                    : "text-slate-500 dark:text-zinc-400"
                    }`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Standard Labeled Filter Control */}
          <div className="flex items-center gap-2.5 w-full lg:w-auto">
            {/* Search Bar */}
            <div className="relative flex-1 lg:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search orders..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-xs font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 shadow-2xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Standard Labeled Filter Control Dropdown */}
            <div className="relative shrink-0" ref={dropdownRef}>
              <button
                onClick={() => setIsSortOpen(!isSortOpen)}
                className="h-10 px-3.5 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs cursor-pointer shrink-0"
              >
                <ArrowUpDown size={15} className="text-slate-500 shrink-0" />
                <span>{sortOptions[sortBy]}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${isSortOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {isSortOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.95 }}
                    className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-xl rounded-md z-50 overflow-hidden"
                  >
                    <div className="p-1.5 flex flex-col gap-0.5">
                      {Object.entries(sortOptions).map(([key, label]) => (
                        <button
                          key={key}
                          onClick={() => {
                            setSortBy(key);
                            setIsSortOpen(false);
                          }}
                          className={`w-full text-left px-3.5 py-2 rounded-md text-xs font-bold transition-all ${sortBy === key
                            ? "text-brand-primary dark:text-brand-primary-light bg-brand-primary/10 dark:bg-brand-primary/20"
                            : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                            }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* View Mode Switcher Toggle (Grid vs Table Icon Only) */}
            <div className="bg-slate-100/90 dark:bg-zinc-900/90 p-1 rounded-md border border-slate-200/80 dark:border-zinc-800 flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="Grid View"
                className={`h-9 w-9 rounded-md transition-all flex items-center justify-center cursor-pointer ${viewMode === 'grid'
                  ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-2xs"
                  : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200"
                  }`}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title="Table View"
                className={`h-9 w-9 rounded-md transition-all flex items-center justify-center cursor-pointer ${viewMode === 'table'
                  ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-2xs"
                  : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200"
                  }`}
              >
                <TableIcon size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Content Area (Grid or Table View Layout) */}
        {isLoading ? (
          <OrderCardListSkeleton count={6} inline={true} />
        ) : filteredOrders.length === 0 ? (
          <div className="py-20 bg-slate-50/50 dark:bg-zinc-900/40 rounded-xl border border-dashed border-slate-200 dark:border-zinc-800 text-center flex flex-col items-center justify-center p-6">
            <div className="w-14 h-14 bg-white dark:bg-zinc-900 rounded-xl flex items-center justify-center mb-4 border border-slate-200 dark:border-zinc-800 shadow-sm text-slate-400">
              <Rocket size={22} />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-zinc-200 mb-1">No orders found</h3>
            <p className="text-body-sm text-slate-500 dark:text-zinc-400 max-w-sm leading-relaxed">
              {searchQuery
                ? `No orders matching "${searchQuery}".`
                : typeFilter === 'gigs'
                  ? "No direct Gig purchases found."
                  : typeFilter === 'projects'
                    ? "No project contracts found."
                    : "Fund custom contract works or purchase gig services to get started."}
            </p>
          </div>
        ) : viewMode === 'table' ? (
          <OrderTableView orders={filteredOrders} />
        ) : (
          <div className={`grid gap-5 ${typeFilter === 'projects' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'}`}>
            {filteredOrders.map((order: any) => (
              <OrderCardTile key={order._id} order={order} onRefresh={() => refetch()} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}