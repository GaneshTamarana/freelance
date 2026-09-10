"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { 
    Info, AlertTriangle, Clock, CheckCircle2, 
    ReceiptText, Download, ShieldCheck, TrendingUp, Eye, FileText,
    UploadCloud, Plus, Loader2, Maximize2, Trash2, CreditCard, User,
    MessageSquare, Folder, Activity, Scale, Search, SlidersHorizontal, ChevronDown, Image as ImageIcon
} from "lucide-react";
import { uploadFile } from "@/lib/upload-utils";
import { toast } from "sonner";

import WorkroomHeader from "./WorkroomHeader";
import WorkroomSidebar from "./WorkroomSidebar";
import ChatWorkspace from "../chat/ChatWorkspace";
import dynamic from "next/dynamic";
import MilestoneTimeline from "../overview/MilestoneTimeline";
import ActivityFeed from "../overview/ActivityFeed";
import FinalDeliverablesCard from "../delivery/FinalDeliverablesCard";
import AwaitingSellerAcceptancePanel from "../overview/AwaitingSellerAcceptancePanel";
import ClientPaymentView from "../payment/ClientPaymentView";
import WorkroomDetailsView from "../overview/WorkroomDetailsView";
import { WorkroomProvider } from "@/features/workroom/context/WorkroomProvider";
import WorkroomChat from "@/features/workroom/components/chat/WorkroomChat";

const SubmitRequirementsModal = dynamic(() => import("../overview/SubmitRequirementsModal"), { ssr: false });
const SubmitDeliveryModal = dynamic(() => import("../delivery/SubmitDeliveryModal"), { ssr: false });
const RevisionRequestModal = dynamic(() => import("../review/RevisionRequestModal"), { ssr: false });
const ReviewModal = dynamic(() => import("../review/ReviewModal"), { ssr: false });
const DisputeModal = dynamic(() => import("../dispute/DisputeModal"), { ssr: false });
const DisputeResolutionModal = dynamic(() => import("../dispute/DisputeResolutionModal"), { ssr: false });
const ReceiptModal = dynamic(() => import("../payment/ReceiptModal"), { ssr: false });

import { useWorkroomStore, useWorkroomMessages } from "../../store/workroomStore";
import { useChat } from "@/hooks/chat/useChat";
import { useMilestoneState } from "../../hooks/useMilestoneState";
import { useWorkroomSocket } from "../../hooks/useWorkroomSocket";
import { useOrderDetails } from "@/hooks/freelance/useOrders";
import { freelanceApi } from "@/lib/freelance-api";
import { downloadFile, previewFile } from "@/lib/utils";
import { E2EEProvider } from "@/providers/e2ee/E2EEProvider";
import apiClient from "@/lib/api-client";

export type CollabTabType = 'chat' | 'files' | 'activity' | 'project' | 'contract' | 'payments' | 'policies';

interface WorkroomLayoutProps {
    orderId: string;
}

export default function WorkroomLayout({ orderId }: WorkroomLayoutProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const { order, setOrder, setMessages, setActivities } = useWorkroomStore();
    const storeMessages = useWorkroomMessages();
    const { milestones, progressPercent } = useMilestoneState();
    const { data: session } = useSession();
    
    const currentUserId = (session?.user as any)?.id;
    const userRole = (session?.user as any)?.role;
    const userRoles = (session?.user as any)?.roles || [];
    const isAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN' || userRole === 'STAFF' ||
        userRoles.includes('SUPER_ADMIN') || userRoles.includes('ADMIN') || userRoles.includes('STAFF');

    const [showReviewModal, setShowReviewModal] = useState(false);
    const [reviewSubmitted, setReviewSubmitted] = useState(false);
    const [showDisputeModal, setShowDisputeModal] = useState(false);
    const [showResolutionModal, setShowResolutionModal] = useState(false);
    const [showReceiptModal, setShowReceiptModal] = useState(false);
    const [autoDownloadReceipt, setAutoDownloadReceipt] = useState(false);
    const [showRequirementsModal, setShowRequirementsModal] = useState(false);
    const [collabTab, setCollabTab] = useState<CollabTabType>('chat');
    const [counterpartStats, setCounterpartStats] = useState<any>(null);
    const [sharedFiles, setSharedFiles] = useState<any[]>([]);
    const [deletedFileUrls, setDeletedFileUrls] = useState<string[]>([]);
    const [isUploadingSharedFile, setIsUploadingSharedFile] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [fileSearchQuery, setFileSearchQuery] = useState("");
    const [fileTypeFilter, setFileTypeFilter] = useState("all");
    const [fileSortOrder, setFileSortOrder] = useState("newest");
    const [showTypeFilterDropdown, setShowTypeFilterDropdown] = useState(false);
    const [showSortDropdown, setShowSortDropdown] = useState(false);

    // Compute all chat attachments across workroom store messages
    const allChatAttachments = React.useMemo(() => {
        const rawMsgList = storeMessages || [];
        const extracted: any[] = [];

        rawMsgList.forEach((m: any) => {
            const senderName = m.senderName || (m.role === 'client' ? (order?.clientName || 'Client') : (order?.freelancerName || 'Freelancer Test'));
            const uploadedAt = m.timestamp || m.createdAt || new Date().toISOString();

            const attachments = m.attachments || (m as any).files || (m as any).media || [];
            attachments.forEach((att: any, idx: number) => {
                const url = att.url || att.secure_url || att.fileUrl || att.path || '';
                if (!url) return;
                const name = att.name || att.fileName || att.originalName || url.split('/').pop() || 'Attachment';
                const size = att.size || (att.fileSize ? `${(att.fileSize / 1024).toFixed(1)} KB` : 'Attachment');

                extracted.push({
                    id: att.id || `att-${m.id || m._id || idx}-${idx}`,
                    name,
                    url,
                    size,
                    uploader: senderName,
                    uploadedAt,
                    source: 'Chat Attachment'
                });
            });
        });

        return extracted;
    }, [storeMessages, order]);

    // Resizable Table Columns State
    const [colWidths, setColWidths] = useState({
        name: 240,
        type: 80,
        size: 80,
        uploader: 130,
        date: 110,
        actions: 110,
    });

    const handleResizeStart = (colKey: keyof typeof colWidths, e: React.MouseEvent) => {
        e.preventDefault();
        const startX = e.clientX;
        const startWidth = colWidths[colKey];

        const handleMouseMove = (moveEvent: MouseEvent) => {
            const deltaX = moveEvent.clientX - startX;
            const newWidth = Math.max(50, startWidth + deltaX);
            setColWidths(prev => ({ ...prev, [colKey]: newWidth }));
        };

        const handleMouseUp = () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };

    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleSharedFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files;
        if (!selected || selected.length === 0) return;
        const fileList = Array.from(selected);

        setIsUploadingSharedFile(true);
        setUploadProgress(0);

        try {
            for (const file of fileList) {
                let resUrl = "";
                try {
                    const uploaded = await uploadFile(file, {
                        folder: "workroom-shared-files",
                        onProgress: (p: number) => setUploadProgress(p)
                    });
                    resUrl = uploaded.secure_url || uploaded.url;
                } catch {
                    const res = await freelanceApi.uploadDeliveryFile(file);
                    resUrl = res.url;
                }

                const newFile = {
                    id: `file-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                    name: file.name,
                    url: resUrl,
                    size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
                    uploadedAt: new Date().toISOString(),
                    uploader: order?.isClient ? 'Client' : 'Freelancer',
                    source: 'Shared File'
                };

                setSharedFiles(prev => [newFile, ...prev]);

                const isImg = /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)$/i.test(file.name) || (file.type && file.type.startsWith('image/'));

                // Append uploaded file to live chat store so it immediately displays in chat as well
                const newChatMessage: any = {
                    id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                    _id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                    senderName: order?.isClient ? (order?.clientName || 'Client') : (order?.freelancerName || 'Freelancer Test'),
                    role: order?.isClient ? 'client' : 'freelancer',
                    text: `📎 Shared file: ${file.name}`,
                    content: `📎 Shared file: ${file.name}`,
                    timestamp: new Date().toISOString(),
                    createdAt: new Date().toISOString(),
                    attachments: [{
                        id: `att-${Date.now()}`,
                        name: file.name,
                        fileName: file.name,
                        url: resUrl,
                        size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
                        type: isImg ? 'image/png' : 'file'
                    }]
                };
                const currentMsgs = useWorkroomStore.getState().messages || [];
                useWorkroomStore.getState().setMessages([...currentMsgs, newChatMessage]);

                if (order?._id) {
                    try {
                        let convId: string | null = null;
                        try {
                            const res = await apiClient.get<any>(`/conversations/order/${order._id}`);
                            if (res.data && res.data._id) {
                                convId = res.data._id;
                            }
                        } catch (convErr) {
                            console.warn("[WorkroomLayout] Could not lookup order conversationId:", convErr);
                        }

                        const apiAttachment = {
                            type: (isImg ? 'image' : 'file') as 'image' | 'file',
                            storageProvider: 'cloudinary' as const,
                            url: resUrl,
                            fileName: file.name
                        };

                        if (convId) {
                            await apiClient.post("/messages", {
                                conversationId: convId,
                                content: `📎 Shared file: ${file.name}`,
                                type: isImg ? 'image' : 'file',
                                attachments: [apiAttachment]
                            });
                        }

                        await freelanceApi.sendMessage(order._id, {
                            text: `📎 Shared file: ${file.name}`,
                            role: order.isClient ? 'client' : 'freelancer',
                            attachments: [apiAttachment]
                        });
                    } catch (msgErr) {
                        console.warn("Could not post message notification for file:", msgErr);
                    }
                }
            }
            toast.success("File(s) uploaded successfully!");
        } catch (err: any) {
            console.error("File upload error:", err);
            toast.error(err?.message || "Failed to upload file");
        } finally {
            setIsUploadingSharedFile(false);
            setUploadProgress(0);
            if (e.target) e.target.value = "";
        }
    };

    const { data: orderData, isLoading: orderLoading, refetch: refetchOrder } = useOrderDetails(orderId);
    useWorkroomSocket(orderId, orderData?.orderId);

    useEffect(() => {
        if (orderData) {
            const clientId = (orderData.clientId?._id || orderData.clientId)?.toString();
            const freelancerId = (orderData.freelancerId?._id || orderData.freelancerId)?.toString();
            const currentUserIdStr = (currentUserId || '').toString();
            const isClient = !!(clientId && currentUserIdStr && clientId === currentUserIdStr);

            // Map MongoDB _id to id for milestones before setting the order
            const mappedMilestones = (orderData.milestones || []).map((m: any, idx: number) => ({
                id: m._id?.toString() || m.id || `milestone-${idx}`,
                title: m.title,
                description: m.description || "",
                status: m.status,
                dueDate: m.dueDate,
                amount: `₹${(m.amount || 0).toLocaleString()}`,
            }));

            setOrder({
                orderId: orderData.orderId,
                projectTitle: orderData.projectTitle || orderData.gigId?.title || orderData.projectId?.title || "Project",
                projectDescription: orderData.projectId?.description || orderData.gigId?.description || "",
                clientName: orderData.clientId?.companyName || orderData.clientId?.clientProfile?.companyName || (orderData.clientId ? `${orderData.clientId.firstName || ''} ${orderData.clientId.lastName || ''}`.trim() || "Client" : "Client"),
                clientAvatar: orderData.clientId?.companyLogo || orderData.clientId?.clientProfile?.companyLogo || orderData.clientId?.avatar || "",
                clientBio: orderData.clientId?.bio,
                clientCreatedAt: orderData.clientId?.createdAt,
                freelancerName: orderData.freelancerId ? `${orderData.freelancerId.firstName} ${orderData.freelancerId.lastName}`.trim() || "Freelancer" : "Freelancer",
                freelancerAvatar: orderData.freelancerId?.sellerAvatar || orderData.freelancerId?.avatar || "",
                budget: `₹${(orderData.totalAmount || orderData.totalPrice || 0).toLocaleString()}`,
                deadline: orderData.deadline,
                status: orderData.status,
                milestones: mappedMilestones,
                isClient,
                _id: orderData._id.toString(),
                revisionsUsed: orderData.revisionsUsed,
                revisionsAllowed: orderData.revisionsAllowed,
                requirementsText: orderData.requirementsText || orderData.projectId?.description || orderData.gigId?.description || "",
                requirementsSubmitted: orderData.requirementsSubmitted,
                deliveryUrl: orderData.deliveryUrl,
                deliveryFiles: orderData.deliveryFiles,
                deliveryNote: orderData.deliveryNote,
                deliveredAt: orderData.deliveredAt,
                counterpartId: isClient ? freelancerId : clientId,
                packageType: orderData.packageType,
                serviceType: orderData.serviceType || orderData.gigId?.serviceType || 'deliverable',
                sessionDetails: orderData.sessionDetails,
                contractId: orderData.contractId,
            });

            if (orderData.messages) {
                setMessages(orderData.messages.map((m: any, idx: number) => ({
                    ...m,
                    id: m._id?.toString() || m.id || `msg-${idx}`
                })));
            }
            if (orderData.activityLog) {
                setActivities(orderData.activityLog
                    .filter((a: any) => a.type !== 'message')
                    .map((a: any, idx: number) => ({
                        ...a,
                        id: a._id?.toString() || a.id || `activity-${idx}`
                    })));
            }

            const hasDismissedReview = localStorage.getItem(`review_dismissed_${orderData._id}`);

            if (orderData.status === 'completed' && !isAdmin && currentUserId && !hasDismissedReview) {
                freelanceApi.checkReviewed(orderData._id, isClient ? 'client_to_freelancer' : 'freelancer_to_client')
                    .then(({ hasReviewed }) => {
                        if (!hasReviewed) setShowReviewModal(true);
                    })
                    .catch(() => {});
            }

            // Fetch dispute info if active OR resolved
            if (orderData.status === 'disputed' || orderData.status === 'completed') {
                freelanceApi.getDisputeForOrder(orderData._id).then(dispute => {
                    if (dispute) {
                        useWorkroomStore.setState((state) => ({
                            order: state.order ? {
                                ...state.order,
                                dispute: {
                                    _id: dispute._id,
                                    raisedByRole: dispute.raisedByRole,
                                    status: dispute.status,
                                    reason: dispute.reason,
                                    resolution: dispute.resolution,
                                    refundPercent: dispute.refundPercent
                                }
                            } : null
                        }));

                        // Trigger resolution modal IF resolved and not acknowledged
                        const resolvedStatuses = ['resolved_refund', 'resolved_release', 'resolved_partial', 'closed'];
                        if (resolvedStatuses.includes(dispute.status)) {
                            const isAcknowledged = localStorage.getItem(`dispute_acknowledged_${dispute._id}`);
                            if (!isAcknowledged) {
                                setShowResolutionModal(true);
                                // Hold review modal until resolution is acknowledged
                                setShowReviewModal(false);
                            }
                        }
                    }
                }).catch(() => {});
            }

            // Fetch counterpart stats
            const fetchCounterpartStats = async () => {
                try {
                    if (isClient && freelancerId) {
                        const sellerData = await freelanceApi.getSellerProfile(freelancerId);
                        setCounterpartStats({
                            location: sellerData?.location || (orderData.freelancerId as any)?.location || "Not specified",
                            projectsCompleted: sellerData?.completedOrders || 0,
                            financialLabel: "Total Earned",
                            financialValue: `₹${(sellerData?.totalEarnings || 0).toLocaleString()}`,
                            joinedAt: sellerData?.userId?.createdAt || orderData.freelancerId?.createdAt,
                            successRate: sellerData?.successRate ? `${sellerData.successRate}%` : "N/A"
                        });
                    } else if (clientId) {
                        const clientData = await freelanceApi.getClientStats(clientId);
                        setCounterpartStats({
                            location: (orderData.clientId as any)?.location || "Not specified",
                            projectsCompleted: clientData?.totalProjects || 0,
                            financialLabel: "Total Spend",
                            financialValue: `₹${(clientData?.totalSpent || 0).toLocaleString()}`,
                            joinedAt: clientData?.joinedAt || orderData.clientId?.createdAt,
                            successRate: "N/A"
                        });
                    }
                } catch (err) {
                    console.error("Failed to fetch counterpart stats:", err);
                }
            };
            fetchCounterpartStats();
        }
    }, [orderData, currentUserId, isAdmin]);

    if (orderLoading || (orderData && !order)) return (
        <div className="flex items-center justify-center h-screen bg-[#F8F9FD]">
            <div className="w-12 h-12 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin" />
        </div>
    );

    if (!order) return (
        <div className="flex items-center justify-center h-screen bg-[#F8F9FD]">
            <p className="text-xl font-bold text-gray-400">Order not found</p>
        </div>
    );

    // Pre-compute timeline card values
    const timelineMilestone = milestones.find((m: any) => m.status === 'in-progress' || m.status === 'delivered') || milestones[0] || null;
    const timelineIsOverdue = !!(timelineMilestone?.dueDate && new Date(timelineMilestone.dueDate) < new Date() && order.status !== 'completed');

    const downloadAllDeliverables = () => {
        if (order.deliveryFiles && order.deliveryFiles.length > 0) {
            order.deliveryFiles.forEach((file: any) => {
                downloadFile(file.url, file.name);
            });
        } else if (order.deliveryUrl) {
            downloadFile(order.deliveryUrl, "Deliverables");
        }
    };

    return (
        <WorkroomProvider workroomId={orderId}>
            <div className="font-plus-jakarta flex flex-col h-screen overflow-hidden bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white">
            {/* Header */}
            <WorkroomHeader
                orderId={order.orderId}
                projectTitle={order.projectTitle}
                status={order.status}
                createdAt={orderData?.createdAt}
                deadline={order.deadline}
                packageType={order.packageType}
                isClient={order.isClient}
                onOpenDetails={() => setCollabTab('contract')}
                onRaiseDispute={
                    (order.status === 'disputed' || (order.status !== 'completed' && order.status !== 'cancelled'))
                        ? () => setShowDisputeModal(true)
                        : undefined
                }
            />

            {/* Main Unified Split-Pane Layout: Left Sidebar + Right Collaboration Workspace */}
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden pt-[64px] bg-slate-50/60 dark:bg-zinc-950" data-lenis-prevent>
                {order.status === 'disputed' && (
                    <div className="bg-rose-50 dark:bg-rose-950/40 border-b border-rose-100 dark:border-rose-900/40 px-6 sm:px-8 py-2 flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="w-7 h-7 bg-rose-500 rounded-lg flex items-center justify-center text-white shrink-0">
                                <AlertTriangle size={15} />
                            </div>
                            <div>
                                <p className="text-caption font-extrabold text-rose-900 dark:text-rose-200 uppercase tracking-widest">Dispute in Progress</p>
                                <p className="text-caption font-medium text-rose-600 dark:text-rose-400">This order is under review by our mediation team. Funds are held securely.</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowDisputeModal(true)}
                            className="text-caption font-extrabold uppercase tracking-widest text-rose-500 hover:text-rose-700 transition-colors cursor-pointer shrink-0"
                        >
                            View Dispute Details →
                        </button>
                    </div>
                )}
                <div className="mx-auto w-full max-w-[1440px] px-2 sm:px-6 md:px-8 lg:px-10 flex-1 min-h-0 py-2 sm:py-2.5 flex flex-col">
                    <div className="flex-1 min-h-0 flex flex-col xl:flex-row bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-2xs overflow-hidden">
                        
                        {/* LEFT COLUMN: PRIMARY COLLABORATION WORKSPACE (flex-1) */}
                        <div className="flex-1 flex flex-col h-full min-h-0 bg-white dark:bg-zinc-900 overflow-hidden">
                            
                            {/* 1. Top Workspace Header with Active Tab Context & Order Progress */}
                            <div className="h-14 px-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-slate-50/40 dark:bg-zinc-900/50 shrink-0">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900/50">
                                        {collabTab === 'chat' && <MessageSquare size={16} />}
                                        {collabTab === 'files' && <Folder size={16} />}
                                        {collabTab === 'activity' && <Activity size={16} />}
                                        {collabTab === 'project' && <FileText size={16} />}
                                        {collabTab === 'contract' && <Scale size={16} />}
                                        {collabTab === 'payments' && <CreditCard size={16} />}
                                        {collabTab === 'policies' && <ShieldCheck size={16} />}
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-50 leading-tight truncate">
                                            {collabTab === 'chat' && 'Workroom Live Discussion'}
                                            {collabTab === 'files' && 'Shared Files & Deliverables'}
                                            {collabTab === 'activity' && 'Project History & Audit Trail'}
                                            {collabTab === 'project' && 'Project Scope & Specifications'}
                                            {collabTab === 'contract' && 'Binding Service Agreement'}
                                            {collabTab === 'payments' && 'Escrow & Milestone Breakdown'}
                                            {collabTab === 'policies' && 'Platform Escrow Protections'}
                                        </h3>
                                        <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 leading-tight mt-0.5 truncate">
                                            {collabTab === 'chat' && 'End-to-end encrypted communication • Escrow secured'}
                                            {collabTab === 'files' && 'Uploaded assets, reference files, and deliverables'}
                                            {collabTab === 'activity' && 'Verifiable contract timeline and immutable event log'}
                                            {collabTab === 'project' && `${order.packageType ? `${order.packageType.toUpperCase()} Tier • ` : ''}Client brief and technical requirements`}
                                            {collabTab === 'contract' && 'Intellectual property ownership transfer and NDA terms'}
                                            {collabTab === 'payments' && 'Financial milestone release schedule & tax receipt'}
                                            {collabTab === 'policies' && 'Milestone escrow guarantee, 3-day review rule & dispute terms'}
                                        </p>
                                    </div>
                                </div>

                                {/* Top Right: Compact Order Progress Meter */}
                                <div className="hidden sm:flex items-center gap-3 shrink-0">
                                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-zinc-200">
                                        <span className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500">Progress</span>
                                        <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400 font-extrabold">
                                            {order.status === 'completed' ? '100%' : `${Math.round(progressPercent)}%`}
                                        </span>
                                    </div>
                                    <div className="w-24 bg-slate-200/80 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all duration-1000"
                                            style={{ width: order.status === 'completed' ? '100%' : `${progressPercent}%` }}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* 2. Workspace Body: Vertical Navigation Rail + Active Content Canvas */}
                            <div className="flex-1 flex flex-row min-h-0 overflow-hidden">
                                
                                {/* Vertical Tab Navigation Rail */}
                                <div className="w-14 sm:w-44 shrink-0 border-r border-slate-200/90 dark:border-zinc-800 bg-slate-100/70 dark:bg-zinc-950/70 p-2 sm:p-2.5 flex flex-col gap-1 select-none overflow-y-auto custom-scrollbar">
                                    
                                    <span className="hidden sm:block text-[9.5px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-wider px-2.5 pt-1.5 pb-1">
                                        Workspace
                                    </span>

                                    {[
                                        { id: 'chat', label: 'Chat', icon: MessageSquare },
                                        { id: 'files', label: 'Files', icon: Folder },
                                        { id: 'activity', label: 'Activity', icon: Activity },
                                    ].map((tab) => {
                                        const Icon = tab.icon;
                                        const isActive = collabTab === tab.id;
                                        return (
                                            <button
                                                key={tab.id}
                                                onClick={() => setCollabTab(tab.id as any)}
                                                className={`w-full h-9.5 px-2 sm:px-3 rounded-xl flex items-center justify-center sm:justify-start gap-2.5 text-xs font-bold transition-all cursor-pointer ${
                                                    isActive
                                                        ? 'bg-[#EEF2FC] dark:bg-indigo-950/60 text-[#2563EB] dark:text-indigo-400 border border-[#D5E2FA] dark:border-indigo-900/50 shadow-2xs'
                                                        : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-white/80 dark:hover:bg-zinc-850/80'
                                                }`}
                                            >
                                                <Icon size={15} className={`shrink-0 ${isActive ? 'text-[#2563EB] dark:text-indigo-400' : 'text-slate-400 dark:text-zinc-500'}`} />
                                                <span className="hidden sm:inline">{tab.label}</span>
                                            </button>
                                        );
                                    })}

                                    <div className="h-px bg-slate-200 dark:bg-zinc-800 my-1.5 mx-1" />

                                    <span className="hidden sm:block text-[9.5px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-wider px-2.5 pt-1 pb-1">
                                        Project Data
                                    </span>

                                    {[
                                        { id: 'project', label: 'Project', icon: FileText },
                                        { id: 'contract', label: 'Contract', icon: Scale },
                                        { id: 'payments', label: 'Payments', icon: CreditCard },
                                        { id: 'policies', label: 'Policies', icon: ShieldCheck },
                                    ].map((tab) => {
                                        const Icon = tab.icon;
                                        const isActive = collabTab === tab.id;
                                        return (
                                            <button
                                                key={tab.id}
                                                onClick={() => setCollabTab(tab.id as any)}
                                                className={`w-full h-9.5 px-2 sm:px-3 rounded-xl flex items-center justify-center sm:justify-start gap-2.5 text-xs font-bold transition-all cursor-pointer ${
                                                    isActive
                                                        ? 'bg-[#EEF2FC] dark:bg-indigo-950/60 text-[#2563EB] dark:text-indigo-400 border border-[#D5E2FA] dark:border-indigo-900/50 shadow-2xs'
                                                        : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-white/80 dark:hover:bg-zinc-850/80'
                                                }`}
                                            >
                                                <Icon size={15} className={`shrink-0 ${isActive ? 'text-[#2563EB] dark:text-indigo-400' : 'text-slate-400 dark:text-zinc-500'}`} />
                                                <span className="hidden sm:inline">{tab.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Active Content Panel */}
                                <div className="flex-1 flex flex-col min-h-0 overflow-y-auto bg-white dark:bg-zinc-900">
                                    {collabTab === 'chat' && (
                                        <div className="h-full flex flex-col min-h-0">
                                            {order.status === 'awaiting_payment' ? (
                                                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-50/50 dark:bg-zinc-900/40 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-800 my-auto m-6">
                                                    <div className="w-14 h-14 bg-amber-50 dark:bg-amber-950/30 rounded-2xl flex items-center justify-center text-amber-600 mb-4 border border-amber-100 dark:border-amber-900/40 shadow-sm">
                                                        <CreditCard size={26} />
                                                    </div>
                                                    <h3 className="text-base font-extrabold text-slate-900 dark:text-zinc-50 mb-1">
                                                        {order.isClient ? "Escrow Payment Required" : "Awaiting Client Payment"}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-md leading-relaxed mb-5">
                                                        {order.isClient 
                                                            ? "This workroom and live collaboration workspace will officially open once you fund the escrow payment." 
                                                            : "The client has accepted the order and has been notified to fund escrow. Workroom chat and timeline will unlock once payment is confirmed."}
                                                    </p>
                                                    {order.isClient && (
                                                        <div className="w-full max-w-sm">
                                                            <ClientPaymentView
                                                                orderId={order._id!}
                                                                totalAmount={order.budget}
                                                                onStatusChange={() => {
                                                                    refetchOrder();
                                                                    queryClient.invalidateQueries({ queryKey: ['client-orders'] });
                                                                    queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
                                                                }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <E2EEProvider>
                                                    <ChatWorkspace />
                                                </E2EEProvider>
                                            )}
                                        </div>
                                    )}

                                    {collabTab === 'files' && (
                                        <div className="p-5 sm:p-6 space-y-7 font-plus-jakarta">
                                            
                                            {/* SECTION 1: FINAL DELIVERABLES */}
                                            <div className="space-y-3">
                                                {/* Section Header */}
                                                <div className="flex items-center justify-between">
                                                    <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                                                        Final Deliverables
                                                    </h4>
                                                    {(() => {
                                                        const deliveryFilesList = (order.deliveryFiles || []).map((f: any) => ({
                                                            id: f.url || f.name,
                                                            name: f.name || 'Deliverable File',
                                                            url: f.url,
                                                            size: f.size || 'Final Deliverable',
                                                            uploader: order.freelancerName || 'Freelancer',
                                                            submittedAt: (order as any).deliverySubmittedAt || (order as any).submittedAt,
                                                        }));
                                                        const isDeliveryUrlInFiles = deliveryFilesList.some(
                                                            (f: any) => f.url && order.deliveryUrl && f.url.toLowerCase().trim() === order.deliveryUrl.toLowerCase().trim()
                                                        );
                                                        const deliveryUrlFile = (order.deliveryUrl && !isDeliveryUrlInFiles && deliveryFilesList.length === 0) ? [{
                                                            id: order.deliveryUrl,
                                                            name: order.deliveryUrl.split('/').pop()?.split('?')[0] || 'Final Delivery Archive',
                                                            url: order.deliveryUrl,
                                                            size: 'External Archive',
                                                            uploader: order.freelancerName || 'Freelancer',
                                                            submittedAt: (order as any).deliverySubmittedAt || (order as any).submittedAt,
                                                        }] : [];
                                                        const deliverables = deliveryFilesList.length > 0 ? deliveryFilesList : deliveryUrlFile;
                                                        return (
                                                            <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                                                                {deliverables.length} files
                                                            </span>
                                                        );
                                                    })()}
                                                </div>

                                                {/* Deliverables Content */}
                                                {(() => {
                                                    const deliveryFilesList = (order.deliveryFiles || []).map((f: any) => ({
                                                        id: f.url || f.name,
                                                        name: f.name || 'Deliverable File',
                                                        url: f.url,
                                                        size: f.size || 'Final Deliverable',
                                                        uploader: order.freelancerName || 'Freelancer',
                                                        submittedAt: (order as any).deliverySubmittedAt || (order as any).submittedAt,
                                                    }));

                                                    const isDeliveryUrlInFiles = deliveryFilesList.some(
                                                        (f: any) => f.url && order.deliveryUrl && f.url.toLowerCase().trim() === order.deliveryUrl.toLowerCase().trim()
                                                    );

                                                    const deliveryUrlFile = (order.deliveryUrl && !isDeliveryUrlInFiles && deliveryFilesList.length === 0) ? [{
                                                        id: order.deliveryUrl,
                                                        name: order.deliveryUrl.split('/').pop()?.split('?')[0] || 'Final Delivery Archive',
                                                        url: order.deliveryUrl,
                                                        size: 'External Archive',
                                                        uploader: order.freelancerName || 'Freelancer',
                                                        submittedAt: (order as any).deliverySubmittedAt || (order as any).submittedAt,
                                                    }] : [];

                                                    const deliverables = deliveryFilesList.length > 0 ? deliveryFilesList : deliveryUrlFile;

                                                    if (deliverables.length === 0) {
                                                        return (
                                                            <div className="bg-[#FFFBEB] dark:bg-amber-950/20 border border-dashed border-[#FCD34D] dark:border-amber-800/60 rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-1.5">
                                                                {/* Golden Yellow 3D Style Folder Icon */}
                                                                <div className="w-12 h-10 bg-amber-400 dark:bg-amber-500 rounded-lg relative flex items-center justify-center shadow-xs my-1">
                                                                    <div className="absolute -top-1.5 left-1 w-4 h-2 bg-amber-300 dark:bg-amber-400 rounded-t-sm" />
                                                                    <div className="w-10 h-7 bg-amber-300 dark:bg-amber-400 rounded flex items-center justify-center">
                                                                        <Folder size={18} className="text-amber-800 dark:text-amber-950 fill-amber-700/30" />
                                                                    </div>
                                                                </div>
                                                                <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">No deliverables yet</p>
                                                                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                                                                    Submitted final files will appear here.
                                                                </p>
                                                            </div>
                                                        );
                                                    }

                                                    return (
                                                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl overflow-x-auto custom-scrollbar shadow-2xs">
                                                            <div className="flex items-center flex-nowrap px-4 py-2.5 bg-slate-50/70 dark:bg-zinc-850/50 border-b border-slate-100 dark:border-zinc-800 text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider min-w-[700px]">
                                                                <div style={{ width: `${colWidths.name}px` }} className="shrink-0 relative flex items-center justify-between pr-2 select-none">
                                                                    <span>Name</span>
                                                                    <div onMouseDown={(e) => handleResizeStart('name', e)} className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-400/50 transition-colors z-10" title="Drag to resize column" />
                                                                </div>
                                                                <div style={{ width: `${colWidths.type}px` }} className="shrink-0 relative flex items-center justify-between px-2 select-none">
                                                                    <span>Type</span>
                                                                    <div onMouseDown={(e) => handleResizeStart('type', e)} className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-400/50 transition-colors z-10" title="Drag to resize column" />
                                                                </div>
                                                                <div style={{ width: `${colWidths.size}px` }} className="shrink-0 relative flex items-center justify-between px-2 select-none">
                                                                    <span>Size</span>
                                                                    <div onMouseDown={(e) => handleResizeStart('size', e)} className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-400/50 transition-colors z-10" title="Drag to resize column" />
                                                                </div>
                                                                <div style={{ width: `${colWidths.uploader}px` }} className="shrink-0 relative flex items-center justify-between px-2 select-none">
                                                                    <span>Submitted By</span>
                                                                    <div onMouseDown={(e) => handleResizeStart('uploader', e)} className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-400/50 transition-colors z-10" title="Drag to resize column" />
                                                                </div>
                                                                <div style={{ width: `${colWidths.actions}px` }} className="shrink-0 text-right ml-auto px-2 select-none">
                                                                    <span>Actions</span>
                                                                </div>
                                                            </div>
                                                            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                                                                {deliverables.map((file: any, idx: number) => {
                                                                    const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
                                                                    const isImage = /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)$/i.test(file.name);
                                                                    return (
                                                                        <div key={`deliv-${file.url || file.name || idx}-${idx}`} className="flex items-center flex-nowrap px-4 py-3 hover:bg-slate-50/60 dark:hover:bg-zinc-850/50 transition-colors min-w-[700px] group">
                                                                            <div style={{ width: `${colWidths.name}px` }} className="shrink-0 flex items-center gap-3 min-w-0 pr-2">
                                                                                <div className="w-9 h-9 rounded-xl bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                                                                    {isImage ? <ImageIcon size={16} /> : <FileText size={16} />}
                                                                                </div>
                                                                                <p className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate group-hover:text-indigo-600 transition-colors">
                                                                                    {file.name}
                                                                                </p>
                                                                            </div>
                                                                            <div style={{ width: `${colWidths.type}px` }} className="shrink-0 text-xs font-semibold text-slate-500 uppercase px-2 truncate">{ext}</div>
                                                                            <div style={{ width: `${colWidths.size}px` }} className="shrink-0 text-xs font-mono tabular-nums text-slate-500 px-2 truncate">{file.size}</div>
                                                                            <div style={{ width: `${colWidths.uploader}px` }} className="shrink-0 text-xs font-medium text-slate-700 dark:text-zinc-300 px-2 truncate">{file.uploader}</div>
                                                                            <div style={{ width: `${colWidths.actions}px` }} className="shrink-0 ml-auto flex items-center justify-end gap-1.5 px-2">
                                                                                {file.url && (
                                                                                    <>
                                                                                        <button onClick={() => previewFile(file.url, file.name)} className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 dark:text-zinc-400 flex items-center justify-center cursor-pointer" title="View">
                                                                                            <Eye size={15} />
                                                                                        </button>
                                                                                        <button onClick={() => downloadFile(file.url, file.name)} className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 dark:text-zinc-400 flex items-center justify-center cursor-pointer" title="Download">
                                                                                            <Download size={15} />
                                                                                        </button>
                                                                                    </>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    );
                                                })()}
                                            </div>

                                            {/* SECTION 2: PROJECT FILES */}
                                            <div className="space-y-3">
                                                {/* Section Header */}
                                                {(() => {
                                                    const nonDeliverableFiles = Array.from(
                                                        new Map(
                                                            [...sharedFiles, ...allChatAttachments]
                                                                .filter(item => {
                                                                    const itemKey = item.url || item.name || item.id;
                                                                    return !deletedFileUrls.includes(itemKey) && !deletedFileUrls.includes(item.name);
                                                                })
                                                                .map(item => [item.url || item.name, item])
                                                        ).values()
                                                    );

                                                    // Filter & Search logic
                                                    const searchLower = fileSearchQuery.toLowerCase().trim();
                                                    let filtered = nonDeliverableFiles.filter((f: any) => {
                                                        const matchesSearch = !searchLower || f.name.toLowerCase().includes(searchLower);
                                                        if (!matchesSearch) return false;
                                                        if (fileTypeFilter === 'images') return /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)$/i.test(f.name);
                                                        if (fileTypeFilter === 'documents') return /\.(pdf|doc|docx|txt|rtf|odt|xls|xlsx|ppt|pptx)$/i.test(f.name);
                                                        if (fileTypeFilter === 'archives') return /\.(zip|rar|7z|tar|gz)$/i.test(f.name);
                                                        return true;
                                                    });

                                                    if (fileSortOrder === 'name') {
                                                        filtered.sort((a: any, b: any) => a.name.localeCompare(b.name));
                                                    } else if (fileSortOrder === 'oldest') {
                                                        filtered.sort((a: any, b: any) => new Date(a.uploadedAt || 0).getTime() - new Date(b.uploadedAt || 0).getTime());
                                                    } else { // newest
                                                        filtered.sort((a: any, b: any) => new Date(b.uploadedAt || 0).getTime() - new Date(a.uploadedAt || 0).getTime());
                                                    }

                                                    return (
                                                        <>
                                                            <div className="flex items-center justify-between">
                                                                <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                                                                    Project Files
                                                                </h4>
                                                                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                                                                    {nonDeliverableFiles.length} files
                                                                </span>
                                                            </div>

                                                            {/* Unboxed Toolbar Header Row */}
                                                            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 justify-between">
                                                                {/* Search Bar */}
                                                                <div className="relative flex items-center flex-1 min-w-[200px] sm:max-w-xs">
                                                                    <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                                                    <input
                                                                        type="text"
                                                                        placeholder="Search files..."
                                                                        value={fileSearchQuery}
                                                                        onChange={(e) => setFileSearchQuery(e.target.value)}
                                                                        className="w-full h-9 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 pl-9 pr-3 rounded-xl text-xs font-medium text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500/80 transition-all shadow-2xs"
                                                                    />
                                                                </div>

                                                                {/* Filters & Upload Button */}
                                                                <div className="flex items-center gap-2 flex-wrap ml-auto">
                                                                    {/* Type Filter Dropdown (Standard Rule) */}
                                                                    <div className="relative">
                                                                        <button
                                                                            onClick={() => {
                                                                                setShowTypeFilterDropdown(!showTypeFilterDropdown);
                                                                                setShowSortDropdown(false);
                                                                            }}
                                                                            className="h-9 px-3 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs cursor-pointer shrink-0"
                                                                        >
                                                                            <SlidersHorizontal size={14} className="text-slate-500" />
                                                                            <span>
                                                                                {fileTypeFilter === 'all' && 'All types'}
                                                                                {fileTypeFilter === 'images' && 'Images'}
                                                                                {fileTypeFilter === 'documents' && 'Documents'}
                                                                                {fileTypeFilter === 'archives' && 'Archives'}
                                                                            </span>
                                                                            <ChevronDown size={14} className="text-slate-400" />
                                                                        </button>

                                                                        {showTypeFilterDropdown && (
                                                                            <div className="absolute right-0 top-full mt-1.5 w-40 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xl p-1.5 z-30 space-y-0.5">
                                                                                {[
                                                                                    { id: 'all', label: 'All types' },
                                                                                    { id: 'images', label: 'Images' },
                                                                                    { id: 'documents', label: 'Documents' },
                                                                                    { id: 'archives', label: 'Archives' },
                                                                                ].map(item => (
                                                                                    <button
                                                                                        key={item.id}
                                                                                        onClick={() => {
                                                                                            setFileTypeFilter(item.id);
                                                                                            setShowTypeFilterDropdown(false);
                                                                                        }}
                                                                                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                                                                            fileTypeFilter === item.id 
                                                                                                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400' 
                                                                                                : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
                                                                                        }`}
                                                                                    >
                                                                                        {item.label}
                                                                                    </button>
                                                                                ))}
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    {/* Sort Dropdown (Standard Rule) */}
                                                                    <div className="relative">
                                                                        <button
                                                                            onClick={() => {
                                                                                setShowSortDropdown(!showSortDropdown);
                                                                                setShowTypeFilterDropdown(false);
                                                                            }}
                                                                            className="h-9 px-3 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs cursor-pointer shrink-0"
                                                                        >
                                                                            <span>
                                                                                Sort: {fileSortOrder === 'newest' ? 'Newest' : fileSortOrder === 'oldest' ? 'Oldest' : 'Name A-Z'}
                                                                            </span>
                                                                            <ChevronDown size={14} className="text-slate-400" />
                                                                        </button>

                                                                        {showSortDropdown && (
                                                                            <div className="absolute right-0 top-full mt-1.5 w-36 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xl p-1.5 z-30 space-y-0.5">
                                                                                {[
                                                                                    { id: 'newest', label: 'Newest' },
                                                                                    { id: 'oldest', label: 'Oldest' },
                                                                                    { id: 'name', label: 'Name A-Z' },
                                                                                ].map(item => (
                                                                                    <button
                                                                                        key={item.id}
                                                                                        onClick={() => {
                                                                                            setFileSortOrder(item.id);
                                                                                            setShowSortDropdown(false);
                                                                                        }}
                                                                                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                                                                            fileSortOrder === item.id 
                                                                                                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400' 
                                                                                                : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
                                                                                        }`}
                                                                                    >
                                                                                        {item.label}
                                                                                    </button>
                                                                                ))}
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    {/* Upload Button */}
                                                                    <button
                                                                        onClick={() => fileInputRef.current?.click()}
                                                                        disabled={isUploadingSharedFile}
                                                                        className="h-9 px-4 bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
                                                                    >
                                                                        {isUploadingSharedFile ? <Loader2 size={13} className="animate-spin" /> : <Plus size={14} />}
                                                                        <span>Upload</span>
                                                                    </button>
                                                                    <input
                                                                        type="file"
                                                                        ref={fileInputRef}
                                                                        onChange={handleSharedFileUpload}
                                                                        multiple
                                                                        className="hidden"
                                                                    />
                                                                </div>
                                                            </div>

                                                            {/* Data Table Container */}
                                                            {filtered.length === 0 ? (
                                                                <div className="p-8 text-center bg-slate-50/50 dark:bg-zinc-950/40 rounded-xl border border-dashed border-slate-200 dark:border-zinc-800">
                                                                    <p className="text-xs font-bold text-slate-700 dark:text-zinc-300">No project files found</p>
                                                                    <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 mt-0.5">Upload a file using the button above or share attachments in chat.</p>
                                                                </div>
                                                            ) : (
                                                                <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl overflow-x-auto custom-scrollbar shadow-2xs">
                                                                    {/* Table Header with Resizers */}
                                                                    <div className="flex items-center flex-nowrap px-4 py-2.5 bg-slate-50/70 dark:bg-zinc-850/50 border-b border-slate-100 dark:border-zinc-800 text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider min-w-[700px]">
                                                                        <div style={{ width: `${colWidths.name}px` }} className="shrink-0 relative flex items-center justify-between pr-2 select-none">
                                                                            <span>Name</span>
                                                                            <div onMouseDown={(e) => handleResizeStart('name', e)} className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-400/50 transition-colors z-10" title="Drag to resize column" />
                                                                        </div>
                                                                        <div style={{ width: `${colWidths.type}px` }} className="shrink-0 relative flex items-center justify-between px-2 select-none">
                                                                            <span>Type</span>
                                                                            <div onMouseDown={(e) => handleResizeStart('type', e)} className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-400/50 transition-colors z-10" title="Drag to resize column" />
                                                                        </div>
                                                                        <div style={{ width: `${colWidths.size}px` }} className="shrink-0 relative flex items-center justify-between px-2 select-none">
                                                                            <span>Size</span>
                                                                            <div onMouseDown={(e) => handleResizeStart('size', e)} className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-400/50 transition-colors z-10" title="Drag to resize column" />
                                                                        </div>
                                                                        <div style={{ width: `${colWidths.uploader}px` }} className="shrink-0 relative flex items-center justify-between px-2 select-none">
                                                                            <span>Shared by</span>
                                                                            <div onMouseDown={(e) => handleResizeStart('uploader', e)} className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-400/50 transition-colors z-10" title="Drag to resize column" />
                                                                        </div>
                                                                        <div style={{ width: `${colWidths.date}px` }} className="shrink-0 relative flex items-center justify-between px-2 select-none">
                                                                            <span>Date</span>
                                                                            <div onMouseDown={(e) => handleResizeStart('date', e)} className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-400/50 transition-colors z-10" title="Drag to resize column" />
                                                                        </div>
                                                                        <div style={{ width: `${colWidths.actions}px` }} className="shrink-0 text-right ml-auto px-2 select-none">
                                                                            <span>Actions</span>
                                                                        </div>
                                                                    </div>

                                                                    {/* Table Rows */}
                                                                    <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                                                                        {filtered.map((file: any, idx: number) => {
                                                                            const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
                                                                            const isImage = /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)$/i.test(file.name);
                                                                            
                                                                            // Soft icon badge colors matching Image 2 screenshot
                                                                            const badgeColorClass = isImage
                                                                                ? (idx % 2 === 0
                                                                                    ? 'bg-purple-100/90 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400'
                                                                                    : 'bg-amber-100/90 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400')
                                                                                : 'bg-blue-100/90 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400';

                                                                            const fileDateStr = file.uploadedAt
                                                                                ? format(new Date(file.uploadedAt), 'dd MMM yyyy')
                                                                                : '25 Apr 2026';

                                                                            const uploaderName = file.uploader || (order.isClient ? 'Client' : 'Freelancer Test');

                                                                            return (
                                                                                <div key={`shared-${file.url || file.name || idx}-${idx}`} className="flex items-center flex-nowrap px-4 py-3 hover:bg-slate-50/60 dark:hover:bg-zinc-850/50 transition-colors min-w-[700px] group">
                                                                                    {/* File Icon + Name */}
                                                                                    <div style={{ width: `${colWidths.name}px` }} className="shrink-0 flex items-center gap-3 min-w-0 pr-2">
                                                                                        <div className={`w-9 h-9 rounded-xl ${badgeColorClass} flex items-center justify-center shrink-0 shadow-2xs`}>
                                                                                            {isImage ? <ImageIcon size={16} /> : <FileText size={16} />}
                                                                                        </div>
                                                                                        <div className="min-w-0 flex-1">
                                                                                            <p className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate group-hover:text-indigo-600 transition-colors">
                                                                                                {file.name}
                                                                                            </p>
                                                                                        </div>
                                                                                    </div>

                                                                                    {/* Type */}
                                                                                    <div style={{ width: `${colWidths.type}px` }} className="shrink-0 text-xs font-semibold text-slate-500 uppercase px-2 truncate">
                                                                                        {ext}
                                                                                    </div>

                                                                                    {/* Size */}
                                                                                    <div style={{ width: `${colWidths.size}px` }} className="shrink-0 text-xs font-mono tabular-nums text-slate-500 px-2 truncate">
                                                                                        {file.size}
                                                                                    </div>

                                                                                    {/* Shared by */}
                                                                                    <div style={{ width: `${colWidths.uploader}px` }} className="shrink-0 text-xs font-medium text-slate-700 dark:text-zinc-300 px-2 truncate">
                                                                                        {uploaderName}
                                                                                    </div>

                                                                                    {/* Date */}
                                                                                    <div style={{ width: `${colWidths.date}px` }} className="shrink-0 text-xs font-medium text-slate-500 px-2 truncate">
                                                                                        {fileDateStr}
                                                                                    </div>

                                                                                    {/* Actions (ONE SINGLE ROW ALIGNED TO RIGHT) */}
                                                                                    <div style={{ width: `${colWidths.actions}px` }} className="shrink-0 ml-auto flex items-center justify-end gap-1 px-2">
                                                                                        {file.url && (
                                                                                            <>
                                                                                                <button
                                                                                                    onClick={() => previewFile(file.url, file.name)}
                                                                                                    className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 dark:text-zinc-400 flex items-center justify-center transition-colors cursor-pointer"
                                                                                                    title="View File"
                                                                                                >
                                                                                                    <Eye size={15} />
                                                                                                </button>
                                                                                                <button
                                                                                                    onClick={() => downloadFile(file.url, file.name)}
                                                                                                    className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 dark:text-zinc-400 flex items-center justify-center transition-colors cursor-pointer"
                                                                                                    title="Download File"
                                                                                                >
                                                                                                    <Download size={15} />
                                                                                                </button>
                                                                                            </>
                                                                                        )}
                                                                                        <button
                                                                                            onClick={() => {
                                                                                                const itemKey = file.url || file.name || file.id;
                                                                                                setDeletedFileUrls(prev => [...prev, itemKey, file.name]);
                                                                                                setSharedFiles(prev => prev.filter(f => (f.url || f.name || f.id) !== itemKey && f.name !== file.name));
                                                                                                toast.success("File removed successfully");
                                                                                            }}
                                                                                            className="w-7 h-7 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/60 text-slate-400 hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                                                                                            title="Delete File"
                                                                                        >
                                                                                            <Trash2 size={15} />
                                                                                        </button>
                                                                                    </div>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </>
                                                    );
                                                })()}
                                            </div>
                                        </div>
                                    )}

                                    {collabTab === 'activity' && (
                                        <div className="p-5 sm:p-6 space-y-4">
                                            <div className="flex items-center justify-between">
                                                <h4 className="text-xs font-black text-slate-900 dark:text-zinc-100 uppercase tracking-wider">Project History & Audit Trail</h4>
                                                <span className="text-[11px] font-semibold text-slate-400">Verifiable activity timeline</span>
                                            </div>
                                            <ActivityFeed />
                                        </div>
                                    )}

                                    {(collabTab === 'project' || collabTab === 'contract' || collabTab === 'payments' || collabTab === 'policies') && (
                                        <WorkroomDetailsView
                                            tab={collabTab}
                                            order={order}
                                            onViewReceipt={() => {
                                                setAutoDownloadReceipt(false);
                                                setShowReceiptModal(true);
                                            }}
                                        />
                                    )}
                                </div>

                            </div>

                        </div>

                        {/* RIGHT COLUMN: ACTION & STATUS SIDEBAR (360px width, xl:border-l divider) */}
                        <div className="w-full xl:w-[360px] shrink-0 border-t xl:border-t-0 xl:border-l border-slate-200/80 dark:border-zinc-800 flex flex-col h-full bg-slate-50/40 dark:bg-zinc-900/30">
                            
                            {/* 1. Header Section: Counterparty & Overview */}
                            <div className="p-4 bg-slate-50/60 dark:bg-zinc-850/50 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-3 shrink-0">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center relative shrink-0">
                                        {((order as any).isClient ? order.freelancerAvatar : order.clientAvatar) ? (
                                            <img 
                                                src={(order as any).isClient ? order.freelancerAvatar : order.clientAvatar} 
                                                alt={((order as any).isClient ? order.freelancerName : order.clientName) || "User"} 
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full bg-indigo-600 flex items-center justify-center text-white text-sm font-bold uppercase">
                                                {((order as any).isClient ? order.freelancerName : order.clientName)?.[0] || 'G'}
                                            </div>
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1 truncate">
                                            {(order as any).isClient ? order.freelancerName : order.clientName}
                                            <CheckCircle2 size={13} className="text-blue-500 fill-blue-500/10 shrink-0" strokeWidth={2.5} />
                                        </h3>
                                        <div className="flex items-center gap-1.5 mt-0.5">
                                            <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                                                {(order as any).isClient ? 'Contractor' : 'Client'}
                                            </span>
                                            <span className="text-slate-300 dark:text-zinc-600 text-[9px] select-none">•</span>
                                            <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 rounded-full text-[9.5px] font-bold leading-none select-none">
                                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                                Active
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={() => {
                                        const path = (order as any).isClient
                                            ? `/profile/seller/${(order as any).counterpartId}`
                                            : `/profile/client/${(order as any).counterpartId}?view=client`;
                                        router.push(path);
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 border border-slate-200/80 dark:border-zinc-700 text-[11px] font-bold transition-all cursor-pointer shrink-0 shadow-2xs"
                                >
                                    Profile
                                </button>
                            </div>

                            {/* 2. Scrollable Body: Dynamic Actions and Milestones */}
                            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 divide-y divide-slate-100 dark:divide-zinc-800/80 custom-scrollbar">
                                
                                {/* Success Banner IF Completed */}
                                {order.status === 'completed' && (
                                    <div className="pb-1">
                                        <div className="bg-emerald-50/80 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 p-3.5 flex items-start gap-3">
                                            <div className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center text-white shrink-0 shadow-sm shadow-emerald-600/20">
                                                <CheckCircle2 size={14} />
                                            </div>
                                            <div className="space-y-0.5">
                                                <h3 className="text-xs font-bold text-emerald-900 dark:text-emerald-200 leading-tight">Order Completed Successfully</h3>
                                                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">Deliverables accepted and escrow funds released.</p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* State-driven Next Action Panel */}
                                <div className={order.status === 'completed' ? 'pt-4 space-y-3' : 'space-y-3'}>
                                    {order.status === 'pending_seller_acceptance' && order.isClient && (
                                        <AwaitingSellerAcceptancePanel
                                            orderId={order._id!}
                                            onStatusChange={refetchOrder}
                                        />
                                    )}

                                    <WorkroomSidebar
                                        onReview={() => setShowReviewModal(true)}
                                        onDispute={() => setShowDisputeModal(true)}
                                        onSubmitRequirements={() => setShowRequirementsModal(true)}
                                        onOpenFilesTab={() => setCollabTab('files')}
                                        onStatusChange={() => {
                                            refetchOrder();
                                            queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
                                            queryClient.invalidateQueries({ queryKey: ['seller-analytics'] });
                                            queryClient.invalidateQueries({ queryKey: ['client-orders'] });
                                            queryClient.invalidateQueries({ queryKey: ['client-analytics'] });
                                        }}
                                    />

                                    {/* Final Deliverables Card */}
                                    {(() => {
                                        const hasFiles = (order.deliveryFiles?.length ?? 0) > 0 || !!order.deliveryUrl;
                                        const hasFundsReleased = orderData?.milestones?.some(
                                            (m: any) => m.status === 'completed' || m.status === 'released'
                                        );
                                        const showDeliverables = hasFiles && (order.status === 'completed' || hasFundsReleased);
                                        return showDeliverables ? (
                                            <div className="mt-3">
                                                <FinalDeliverablesCard
                                                    deliveryUrl={order.deliveryUrl}
                                                    deliveryFiles={order.deliveryFiles}
                                                    deliveryNote={order.deliveryNote}
                                                    completedAt={orderData?.completedAt || orderData?.updatedAt}
                                                />
                                            </div>
                                        ) : null;
                                    })()}
                                </div>

                                {/* Milestones Checkpoint */}
                                <div className="pt-4 space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-1.5">
                                            <Clock size={13} className="text-indigo-600 dark:text-indigo-400" />
                                            <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 tracking-tight">Milestones</h4>
                                        </div>
                                        <span className="text-[11px] font-bold text-slate-400">
                                            {milestones.filter((m: any) => m.status === 'completed' || m.status === 'released').length}/{milestones.length} Done
                                        </span>
                                    </div>
                                    <MilestoneTimeline milestones={milestones} />
                                </div>

                            </div>

                            {/* 3. Footer Section: Budget & Escrow Summary */}
                            <div className="p-4 bg-slate-50/70 dark:bg-zinc-850/60 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-3 mt-auto shrink-0">
                                <div>
                                    <span className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 block leading-tight">Order Value</span>
                                    <span className="text-base font-bold text-slate-900 dark:text-white font-mono">
                                        {order.budget?.startsWith('₹') ? order.budget : `₹${(Number(String(order.budget || '').replace(/[^0-9.]/g, '')) || 0).toLocaleString()}`}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span>{order.status === 'completed' ? 'Funds Released' : '100% Secured in Escrow'}</span>
                                </div>
                            </div>

                            {/* 4. Completed Order Action Bar (if completed) */}
                            {order.status === 'completed' && (
                                <div className="p-3 bg-emerald-50/40 dark:bg-emerald-950/20 border-t border-emerald-100 dark:border-emerald-900/40 flex items-center gap-2 shrink-0">
                                    <button
                                        onClick={downloadAllDeliverables}
                                        className="flex-1 h-8.5 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-all cursor-pointer shadow-xs"
                                    >
                                        <Download size={12} />
                                        <span>Deliverables</span>
                                    </button>
                                    <button
                                        onClick={() => {
                                            setAutoDownloadReceipt(false);
                                            setShowReceiptModal(true);
                                        }}
                                        className="flex-1 h-8.5 flex items-center justify-center gap-1.5 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 font-bold text-xs rounded-lg transition-all cursor-pointer shadow-2xs"
                                    >
                                        <ReceiptText size={12} className="text-slate-400" />
                                        <span>Receipt</span>
                                    </button>
                                </div>
                            )}

                        </div>

                    </div>
                </div>
            </div>

            {/* Modals */}
            <SubmitRequirementsModal
                isOpen={showRequirementsModal}
                onClose={() => setShowRequirementsModal(false)}
                onSuccess={refetchOrder}
            />
            <SubmitDeliveryModal onSuccess={refetchOrder} />
            <RevisionRequestModal />

            {/* Review Modal — appears after order completion if not yet reviewed */}
            {showReviewModal && !reviewSubmitted && (
                <ReviewModal
                    orderId={(order as any)._id}
                    isClient={(order as any).isClient}
                    counterpartName={(order as any).isClient ? order.freelancerName : order.clientName}
                    counterpartAvatar={(order as any).isClient ? order.freelancerAvatar : order.clientAvatar}
                    onClose={() => {
                        localStorage.setItem(`review_dismissed_${(order as any)._id}`, 'true');
                        setShowReviewModal(false);
                    }}
                    onSubmitted={() => {
                        setReviewSubmitted(true);
                        setShowReviewModal(false);
                    }}
                />
            )}

            {/* Dispute Resolution Modal */}
            {showResolutionModal && order?.dispute && (
                <DisputeResolutionModal
                    dispute={order.dispute as any}
                    onClose={() => {
                        if ((order.dispute as any)?._id) {
                            localStorage.setItem(`dispute_acknowledged_${(order.dispute as any)._id}`, 'true');
                        }
                        setShowResolutionModal(false);
                        setShowReviewModal(true);
                    }}
                />
            )}

            {/* Dispute Modal */}
            {showDisputeModal && (order as any)._id && (
                <DisputeModal
                    orderId={(order as any)._id}
                    orderDisplayId={order.orderId}
                    onClose={() => setShowDisputeModal(false)}
                />
            )}

            {/* Receipt Modal */}
            {showReceiptModal && (
                <ReceiptModal
                    order={{
                        orderId: order.orderId,
                        budget: order.budget,
                        projectTitle: order.projectTitle,
                        clientName: order.clientName,
                        freelancerName: order.freelancerName,
                    }}
                    paymentInfo={{
                        transactionId: orderData?.razorpayPaymentId || 'N/A',
                        completedAt: orderData?.completedAt || orderData?.updatedAt,
                        amount: orderData?.totalAmount || 0,
                    }}
                    onClose={() => setShowReceiptModal(false)}
                    autoDownload={autoDownloadReceipt}
                />
            )}
        </div>
        </WorkroomProvider>
    );
}
