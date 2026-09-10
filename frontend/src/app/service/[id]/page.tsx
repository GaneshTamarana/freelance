"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import HeaderAvatarSidebar from "@/app/_shared/HeaderAvatarSidebar";
import {
    Search,
    Bell,
    Mail,
    Bookmark,
    ChevronLeft,
    ChevronRight,
    CheckCircle2,
    Star,
    Upload,
    Play,
    Video,
    Clock,
    RotateCw,
    Check,
    Briefcase,
    MoreHorizontal,
    X,
    AlertTriangle,
    MessageSquare,
    ArrowRight,
    Share2,
    BarChart3,
    Send,
    ArrowLeft,
    Pencil,
    Rocket,
    Shield,
    TrendingUp,
    Users,
    Award,
    Layers,
    Code2,
    Zap,
    Globe2,
    MapPin,
    Calendar,
    ChevronDown,
    Loader2,
    Tag,
    ClipboardList,
    Plus
} from "lucide-react";
import dynamic from "next/dynamic";
import { useChat } from "@/hooks/chat/useChat";
import { useChatMessages } from "@/hooks/chat/useChatMessages";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { isContactInfoBlocked } from "@/utils/messageModeration";
import { ServiceDetailSkeleton } from "@/components/skeletons/variants/ServiceDetailSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import PricingPackagesCard from "@/app/_shared/components/service/PricingPackagesCard";
import SellerProfileCard from "@/app/_shared/components/service/SellerProfileCard";

const ProjectRequestModal = dynamic(() => import("@/app/client/components/ProjectRequestModal"), { ssr: false });
const ShareModal = dynamic(() => import("@/components/Common/ShareModal"), { ssr: false });
// Slug helper (mirrors categoryDatabase)
function nameToSlug(name: string): string {
    const map: Record<string, string> = {
        "Graphics & Design": "graphics-design",
        "Programming & Tech": "programming-tech",
        "Digital Marketing": "digital-marketing",
        "Video & Animation": "video-animation",
        "Writing & Translation": "writing-translation",
        "Music & Audio": "music-audio",
        "Business": "business",
        "Finance": "finance",
        "AI Services": "ai-services",
        "Personal Growth": "personal-growth",
        "Consulting": "consulting",
        "Data": "data",
        "Photography": "photography",
    };
    return map[name] ?? name.toLowerCase().replace(/[&\s]+/g, '-').replace(/[^a-z0-9-]/g, '');
}

import { freelanceApi } from "@/lib/freelance-api";
import { useOrders } from "@/hooks/freelance/useOrders";
import { Gig } from "@/types/freelance";

function formatDisplayName(name?: string): string {
    if (!name) return "Freelancer";
    const cleaned = name.replace(/\s+User$/i, "").trim();
    return cleaned || name;
}

export default function ServiceDetailPage() {
    // ── Resolve gig from API ───────────────────────────────────────────────
    const params = useParams();
    const gigId = params.id as string;
    const searchParams = useSearchParams();
    const fromSeller = searchParams.get('from') === 'seller';
    const router = useRouter();
    const { data: session, status } = useSession();

    // Check if client has an active ongoing order for this gig (until completed, cancelled, or refunded)
    const { data: clientOrders } = useOrders('client', { enabled: !fromSeller && !!session?.user });
    const hasSubmittedOrder = React.useMemo(() => {
        if (!clientOrders || !gigId) return false;

        const ordersList = Array.isArray(clientOrders) ? clientOrders : clientOrders.data || [];

        return ordersList.some((order: any) => {
            const isMatch = (
                order.serviceId?._id === gigId ||
                order.serviceId === gigId ||
                order.gigId === gigId ||
                order.gigId?._id === gigId ||
                order.gig === gigId
            );
            if (!isMatch) return false;

            // Only mark as submitted if the order is still ongoing / active
            const status = String(order.status || '').toLowerCase();
            const isTerminal = ['completed', 'cancelled', 'rejected', 'refunded'].includes(status);
            return !isTerminal;
        });
    }, [clientOrders, gigId]);

    const [activePackageTab, setActivePackageTab] = useState<'basic' | 'standard' | 'premium'>('basic');
    const [isPackageExpanded, setIsPackageExpanded] = useState<boolean>(true);
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [isRequirementsModalOpen, setIsRequirementsModalOpen] = useState(false);
    const [faqOpenIndex, setFaqOpenIndex] = useState<number | null>(null);
    const [isRequirementsExpanded, setIsRequirementsExpanded] = useState(false);

    // Dynamic Gig State
    const [gigData, setGigData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const fetchGig = async () => {
        setLoading(true);
        try {
            const data = await freelanceApi.getGig(gigId) as any;

            // Fetch Reviews
            let testimonials: any[] = [];
            try {
                let fetchedReviews = await freelanceApi.getReviewsForGig(gigId);

                // If no gig-specific reviews, try fetching all reviews for this seller
                if (!fetchedReviews || fetchedReviews.length === 0) {
                    const sellerId = (data.sellerId as any)?._id || (data.sellerId as any)?.userId || data.sellerId;
                    fetchedReviews = await freelanceApi.getReviewsForUser(sellerId);
                }

                if (fetchedReviews && fetchedReviews.length > 0) {
                    testimonials = fetchedReviews.map((r: any) => {
                        const reviewer = r.reviewerId || {};
                        const name = formatDisplayName(reviewer.firstName ? `${reviewer.firstName} ${reviewer.lastName || ""}` : (reviewer.name || "Verified Client"));

                        // Relative time helper
                        const date = new Date(r.createdAt);
                        const now = new Date();
                        const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 3600 * 24));
                        let timeStr = "recently";
                        if (diffDays > 0) timeStr = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
                        if (diffDays > 30) timeStr = `${Math.floor(diffDays / 30)} month${Math.floor(diffDays / 30) > 1 ? 's' : ''} ago`;

                        return {
                            id: r._id,
                            name: name,
                            avatar: reviewer.avatar || "",
                            role: r.reviewType === 'client_to_freelancer' ? "Verified Client" : "Platform Member",
                            rating: r.rating || 5,
                            date: timeStr,
                            text: r.comment
                        };
                    });
                }
            } catch (err) {
                console.error("Error fetching testimonials:", err);
            }

            const rawSellerName = (data.sellerId as any)?.firstName
                ? `${(data.sellerId as any).firstName} ${(data.sellerId as any).lastName || ""}`
                : ((data.sellerId as any).name || "Freelancer");
            const cleanSellerName = formatDisplayName(rawSellerName);
            const sessionAvatar = (session?.user as any)?.image || (session?.user as any)?.avatar;
            const sellerAvatar = (data.sellerId as any)?.avatar || (session?.user?.id === ((data.sellerId as any)?._id || (data.sellerId as any)?.userId) ? sessionAvatar : undefined);

            // Map backend Gig to frontend expected structure
            const mappedData = {
                id: data._id,
                title: data.title,
                valueProposition: data.description.substring(0, 150) + (data.description.length > 150 ? "..." : ""),
                category: data.category,
                subCategory: data.subCategory || "",
                tags: Array.isArray(data.tags) ? data.tags : [],
                requirements: (() => {
                    if (!data.requirements) return [];
                    if (Array.isArray(data.requirements)) return data.requirements.map((r: any) => String(r).trim()).filter(Boolean);
                    if (typeof data.requirements === 'string') {
                        return data.requirements.split('\n').map((r: string) => r.trim()).filter(Boolean);
                    }
                    return [];
                })(),
                rating: data.rating || 5.0,
                reviews: data.reviewCount || 0,
                ordersInQueue: data.orderCount ? Math.max(1, Math.round(data.orderCount / 10)) : 0,
                images: data.images?.length > 0 ? data.images : [
                    "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80",
                    "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=80"
                ],
                videoUrl: data.videoUrl || data.video || null,
                coverMediaType: (data.coverMediaType === 'video' && (data.videoUrl || data.video)) ? 'video' : 'image',
                seller: {
                    id: (data.sellerId as any)?._id || (data.sellerId as any)?.userId,
                    name: cleanSellerName,
                    avatar: sellerAvatar,
                    initials: (cleanSellerName[0] || 'C').toUpperCase(),
                    level: "New Seller", // Fallback
                    joined: (data.sellerId as any)?.createdAt ? new Date((data.sellerId as any).createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : "Jan 2022",
                    memberSinceYear: (data.sellerId as any)?.createdAt ? new Date((data.sellerId as any).createdAt).getFullYear().toString().slice(-2) : "22",
                    country: "India", // Fallback
                    avgResponse: "1 hour", // Fallback
                    languages: ["English"], // Fallback
                    description: (data.sellerId as any)?.bio || "Professional freelancer.",
                    successScore: (data.sellerId as any)?.successScore ?? 99,
                    repeatClientRate: (data.sellerId as any)?.repeatClientRate ?? 73,
                },
                packages: {
                    basic: {
                        title: data.basicPackage?.name || "Basic",
                        desc: data.basicPackage?.description || "Standard service delivery",
                        price: `₹${data.basicPackage?.price || 0}`,
                        delivery: `${data.basicPackage?.deliveryDays || 1} Days Delivery`,
                        revisions: (() => { const r = String(data.basicPackage?.revisions ?? '1'); const s = r.replace(/\s*revisions?\s*/gi, '').trim(); return s || '1'; })(),
                        features: Array.isArray(data.basicPackage?.features) ? data.basicPackage.features : [],
                    },
                    standard: {
                        title: data.standardPackage?.name || "Standard",
                        desc: data.standardPackage?.description || `${data.basicPackage?.description || "Standard service delivery"} with enhanced assets and faster support.`,
                        price: `₹${data.standardPackage?.price || Math.round((data.basicPackage?.price || 0) * 1.5 + 150)}`,
                        delivery: `${data.standardPackage?.deliveryDays || Math.max(1, (data.basicPackage?.deliveryDays || 2) - 1)} Days Delivery`,
                        revisions: (() => { const r = String(data.standardPackage?.revisions ?? '3'); const s = r.replace(/\s*revisions?\s*/gi, '').trim(); return s || '3'; })(),
                        features: Array.isArray(data.standardPackage?.features) ? data.standardPackage.features : (Array.isArray(data.basicPackage?.features) ? data.basicPackage.features : []),
                    },
                    premium: {
                        title: data.premiumPackage?.name || "Premium",
                        desc: data.premiumPackage?.description || `Full prioritized VIP service. ${data.basicPackage?.description || "Standard service delivery"} including source files and unlimited iterations.`,
                        price: `₹${data.premiumPackage?.price || Math.round((data.basicPackage?.price || 0) * 2.5 + 400)}`,
                        delivery: `${data.premiumPackage?.deliveryDays || Math.max(1, (data.basicPackage?.deliveryDays || 3) - 2)} Days Delivery`,
                        revisions: (() => { const r = String(data.premiumPackage?.revisions ?? 'Unlimited'); const s = r.replace(/\s*revisions?\s*/gi, '').trim(); return s || 'Unlimited'; })(),
                        features: Array.isArray(data.premiumPackage?.features) ? data.premiumPackage.features : (Array.isArray(data.basicPackage?.features) ? data.basicPackage.features : []),
                    },
                },
                sections: {
                    about: { title: "About This Service", desc: data.description },
                    deliverables: data.tags || [],
                    process: [
                        { step: 1, title: "Requirement Discussion", desc: "We chat about your business goals and requirements." },
                        { step: 2, title: "Draft & Feedback", desc: "I provide an initial draft for your review." },
                        { step: 3, title: "Final Refinement", desc: "I polish the results based on your feedback." },
                        { step: 4, title: "Delivery", desc: "Final files are delivered to you." },
                    ],
                    faqs: (Array.isArray(data.faqs) && data.faqs.length > 0)
                        ? data.faqs.map((f: any) => ({
                            q: f.question || f.q || "",
                            a: f.answer || f.a || ""
                        }))
                        : (Array.isArray(data.faq) && data.faq.length > 0)
                            ? data.faq.map((f: any) => ({
                                q: f.question || f.q || "",
                                a: f.answer || f.a || ""
                            }))
                            : [
                                {
                                    q: `What is included in the Basic package for "${data.title}"?`,
                                    a: `${data.basicPackage?.description || "Comprehensive service delivery"} with a ${data.basicPackage?.deliveryDays || 1}-day turnaround time.`
                                },
                                {
                                    q: "How are revisions handled for this service?",
                                    a: `Revisions are structured by package tier: ${data.basicPackage?.revisions || '1'} revision(s) for Basic, ${data.standardPackage?.revisions || '3'} for Standard, and ${data.premiumPackage?.revisions || 'Unlimited'} for Premium.`
                                },
                                {
                                    q: "What format will the final deliverables be provided in?",
                                    a: `Deliverables for this ${data.category || "freelance"} service include all raw source files, exported production assets, and full seller handoff notes.`
                                },
                                {
                                    q: `How can I communicate special requirements with ${cleanSellerName}?`,
                                    a: "You can message the seller directly before ordering via the 'Contact Seller' button, or submit detailed project requirements right after placing your order."
                                }
                            ],
                    testimonials: testimonials,
                },
            };

            setGigData(mappedData);

            // Fetch seller's full profile to get portfolio and meta
            if (mappedData.seller.id) {
                try {
                    const sellerProfile = await freelanceApi.getSellerProfile(mappedData.seller.id);

                    if (sellerProfile) {
                        // Format joined date
                        const joinedDate = sellerProfile.createdAt ? new Date(sellerProfile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : "Recently";

                        // Format level
                        const levelMap: Record<string, string> = {
                            'new_seller': 'New Seller',
                            'level_1': 'Level 1 Seller',
                            'level_2': 'Level 2 Seller',
                            'top_rated': 'Top Rated Seller'
                        };

                        const completed = sellerProfile.completedOrders || 0;
                        const cancelled = sellerProfile.cancelledOrders || 0;
                        const total = completed + cancelled;
                        const successScore = total > 0 ? Math.round((completed / total) * 100) : 100;

                        setGigData((prev: any) => ({
                            ...prev,
                            seller: {
                                ...prev.seller,
                                level: (sellerProfile.level && levelMap[String(sellerProfile.level)]) || prev.seller.level,
                                joined: joinedDate,
                                languages: (sellerProfile.languages && sellerProfile.languages.length > 0) ? sellerProfile.languages : prev.seller.languages,
                                avgResponse: sellerProfile.responseTimeHours ? `${sellerProfile.responseTimeHours} hour${sellerProfile.responseTimeHours > 1 ? 's' : ''}` : prev.seller.avgResponse,
                                description: sellerProfile.description || prev.seller.description,
                                headline: sellerProfile.professionalTitle || (data.sellerId as any)?.professionalHeadline,
                                successScore: successScore,
                            },
                            sellerPortfolio: sellerProfile.portfolio || []
                        }));
                    }
                } catch (e) {
                    console.error("Error fetching seller profile:", e);
                }
            }
        } catch (error) {
            console.error("Error fetching gig:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchGig();
    }, [gigId]);

    // Top Nav State
    const [searchQuery, setSearchQuery] = useState("");
    const [isOnline, setIsOnline] = useState(true);
    const [activeNav, setActiveNav] = useState("Home");
    const [hoveredNavItem, setHoveredNavItem] = useState<string | null>(null);

    // Related Gigs State
    const [relatedGigs, setRelatedGigs] = useState<any[]>([]);
    const relatedContainerRef = React.useRef<HTMLDivElement>(null);

    const scrollRelated = (direction: "left" | "right") => {
        if (relatedContainerRef.current) {
            const { scrollLeft, clientWidth } = relatedContainerRef.current;
            const scrollAmount = clientWidth * 0.75;
            relatedContainerRef.current.scrollTo({
                left: direction === "left" ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
                behavior: "smooth"
            });
        }
    };

    useEffect(() => {
        if (!gigData?.category) return;

        const fetchRelated = async () => {
            try {
                const res = await freelanceApi.getGigs({
                    category: gigData.category,
                    limit: 10
                });

                if (res && res.gigs) {
                    // Filter out the current gig
                    const targetId = gigData.id || gigData._id;
                    const filtered = res.gigs.filter((g: any) => g._id !== targetId);
                    setRelatedGigs(filtered);
                }
            } catch (err) {
                console.error("Failed to fetch related gigs", err);
            }
        };

        fetchRelated();
    }, [gigData?.category, gigData?.id]);

    // Actions State
    const [showMoreMenu, setShowMoreMenu] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [sharingGig, setSharingGig] = useState<any>(null);

    // Real Messaging Backend Integration State
    const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
    const [chatInput, setChatInput] = useState("");
    const [isInitializingChat, setIsInitializingChat] = useState(false);
    const [isLimitReachedState, setIsLimitReachedState] = useState(false);
    const chatScrollRef = React.useRef<HTMLDivElement>(null);

    const { createChat, sendMessage } = useChat();
    const { messages: realMessages, isLoading: isMessagesLoading } = useChatMessages(activeConversationId || "");
    const currentUserId = (session?.user as any)?.id || (session?.user as any)?._id || (session?.user as any)?.userId;

    // Calculate count of non-system messages sent by the current user in this conversation
    const mySentMessagesCount = React.useMemo(() => {
        if (!currentUserId || !realMessages) return 0;
        return realMessages.filter((msg) => {
            const senderObj = typeof msg.senderId === 'object' ? msg.senderId : null;
            const senderIdStr = senderObj?._id || (senderObj as any)?.id || (typeof msg.senderId === 'string' ? msg.senderId : '');
            const isMe = senderIdStr === 'me' || (currentUserId && senderIdStr ? String(senderIdStr) === String(currentUserId) : false);
            return isMe && msg.type !== 'call_log' && msg.type !== 'system' && msg.status !== 'error';
        }).length;
    }, [realMessages, currentUserId]);

    const isMessageLimitReached = isLimitReachedState || mySentMessagesCount >= 20;
    const remainingMessages = Math.max(0, 20 - mySentMessagesCount);

    const handleOpenChat = async (e?: React.MouseEvent) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (status !== "authenticated") {
            toast.info("Please log in to chat with the seller.");
            router.push("/login");
            return;
        }

        setIsChatOpen(true);
        const sellerId = GIG_DATA.seller.id || GIG_DATA.seller._id;
        if (!sellerId) {
            toast.error("Seller details are unavailable.");
            return;
        }

        if (!activeConversationId) {
            setIsInitializingChat(true);
            try {
                const conv = await createChat(sellerId);
                if (conv?._id) {
                    setActiveConversationId(conv._id);
                } else {
                    toast.error("Could not initialize chat session with seller.");
                }
            } catch (err) {
                console.error("Failed to initialize conversation", err);
                toast.error("Failed to start chat session.");
            } finally {
                setIsInitializingChat(false);
            }
        }
    };

    const scrollToChatBottom = () => {
        // Small delay to ensure DOM is updated
        setTimeout(() => {
            if (chatScrollRef.current) {
                chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
            }
        }, 50);
    };

    // Scroll to bottom when chat opens or new messages arrive
    useEffect(() => {
        if (isChatOpen && realMessages.length > 0) {
            scrollToChatBottom();
        }
    }, [isChatOpen, realMessages.length]);

    // Lock background page scroll & pause Lenis when chat drawer is open
    useBodyScrollLock(isChatOpen);

    const MAX_MSG_LIMIT = 290;

    const handleSendMessage = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const trimmed = chatInput.trim();
        if (!trimmed) return;

        if (status !== "authenticated") {
            toast.error("Please log in to send messages.");
            router.push("/login");
            return;
        }

        // Check if pre-hire limit already reached
        if (isMessageLimitReached) {
            toast.error("Pre-hire message limit reached (20/20). Please start an order request to continue.", {
                duration: 6000,
                action: {
                    label: "Start Order",
                    onClick: () => {
                        setIsChatOpen(false);
                        setIsRequirementsModalOpen(true);
                    }
                }
            });
            return;
        }

        // 1. Enforce 290 character limit
        if (trimmed.length > MAX_MSG_LIMIT) {
            toast.error(`Message exceeds ${MAX_MSG_LIMIT} character limit (${trimmed.length}/${MAX_MSG_LIMIT}).`);
            return;
        }

        // 2. Off-Platform Moderation Leakage Check
        if (isContactInfoBlocked(trimmed)) {
            toast.error("For your security, sharing contact details (emails, phone numbers, WhatsApp, Telegram, or off-platform links) is not allowed before a contract begins.");
            return;
        }

        if (!activeConversationId) {
            toast.error("Connecting to chat... Please try sending your message again in a moment.");
            return;
        }

        try {
            setChatInput("");
            await sendMessage({
                conversationId: activeConversationId,
                content: trimmed
            });
            scrollToChatBottom();
        } catch (err: any) {
            console.error("Failed to send message", err);
            const errMsg = err?.response?.data?.message || err?.message || "";
            if (errMsg.toLowerCase().includes("limit reached") || errMsg.toLowerCase().includes("message limit")) {
                setIsLimitReachedState(true);
                toast.error("Pre-hire message limit reached (20/20). Please start an order request to continue.", {
                    duration: 6000,
                    action: {
                        label: "Start Order",
                        onClick: () => {
                            setIsChatOpen(false);
                            setIsRequirementsModalOpen(true);
                        }
                    }
                });
            } else {
                toast.error(errMsg || "Failed to send message.");
            }
        }
    };

    const handleShare = () => {
        if (gigData) {
            const gigToShare = {
                _id: gigData.id,
                title: gigData.title,
                description: gigData.sections.about.desc,
                images: gigData.images,
                rating: gigData.rating,
                basicPackage: {
                    price: gigData.packages.basic.price.replace('₹', '')
                },
                sellerId: {
                    firstName: gigData.seller.name.split(' ')[0],
                    lastName: gigData.seller.name.split(' ').slice(1).join(' '),
                    avatar: gigData.seller.avatar
                }
            };
            setSharingGig(gigToShare);
            if (navigator.share) navigator.share({ title: gigData.title, url: window.location.href }).catch(console.error);
            else { navigator.clipboard.writeText(window.location.href); alert("Link copied!"); }
        }
    };

    const handleContinueOrder = () => {
        const paymentUrl = `/client/payments?serviceId=${gigId}&package=${activePackageTab}`;
        if (!session?.user) {
            router.push(`/login?callbackUrl=${encodeURIComponent(paymentUrl)}`);
        } else {
            router.push(paymentUrl);
        }
    };

    // Skeletal Loading UI for a premium transition
    if (loading) {
        return <ServiceDetailSkeleton />;
    }

    if (!gigData) {
        return (
            <div className="min-h-screen bg-[#FBFCFF] flex flex-col items-center justify-center p-6">
                <EmptyState
                    icon={AlertTriangle}
                    title="Service Not Found"
                    description="We couldn't find the service you're looking for. It may have been removed or the link is incorrect."
                    actionLabel="Back to Marketplace"
                    actionHref="/"
                />
            </div>
        );
    }

    const GIG_DATA = gigData;
    const gigSellerId = (GIG_DATA.seller?.id) || 
                        (GIG_DATA.sellerId?._id) || 
                        (GIG_DATA.sellerId?.id) || 
                        (typeof GIG_DATA.sellerId === 'string' ? GIG_DATA.sellerId : null);
    const isOwner = Boolean(currentUserId && gigSellerId && String(currentUserId) === String(gigSellerId));
    const isSellerPreview = Boolean(fromSeller && isOwner);
    const activePackage = GIG_DATA.packages[activePackageTab];

    const isVideoCover = GIG_DATA.coverMediaType === 'video' && GIG_DATA.videoUrl;
    const mediaItems: Array<{ type: 'video' | 'image'; url: string }> = isVideoCover
        ? [
            { type: 'video' as const, url: GIG_DATA.videoUrl },
            ...(GIG_DATA.images && GIG_DATA.images.length > 0 ? GIG_DATA.images.map((img: string) => ({ type: 'image' as const, url: img })) : [])
        ]
        : [
            ...(GIG_DATA.images && GIG_DATA.images.length > 0 ? GIG_DATA.images.map((img: string) => ({ type: 'image' as const, url: img })) : [{ type: 'image' as const, url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80" }]),
            ...(GIG_DATA.videoUrl ? [{ type: 'video' as const, url: GIG_DATA.videoUrl }] : [])
        ];

    const nextImage = () => setActiveImageIndex((prev) => (prev + 1) % mediaItems.length);
    const prevImage = () => setActiveImageIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);

    return (
        <div className="w-full font-plus-jakarta font-sans text-slate-900 dark:text-zinc-100 bg-[#F4F6F9] dark:bg-zinc-950 min-h-screen">
            {/* ── Seller Preview Banner (Only for actual owner previewing from seller portal) ── */}
            {isSellerPreview && (
                <div className="bg-slate-900 text-white border-b border-slate-800 py-3 px-2 sm:px-6 md:px-8 lg:px-10 shadow-md">
                    <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-body-sm font-semibold text-slate-200">
                                Seller Preview Mode
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => router.push("/seller/gigs")}
                                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 text-body-sm font-semibold hover:bg-slate-700 hover:text-white transition-colors"
                            >
                                <ChevronLeft size={16} />
                                Back to My Gigs
                            </button>
                            <button
                                onClick={() => router.push(`/seller/edit-gig/${gigId}`)}
                                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-body-sm font-semibold transition-colors shadow-sm"
                            >
                                <Pencil size={14} />
                                Edit Gig
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <div className="py-2">

                <main className="max-w-[1440px] mx-auto pt-6 sm:pt-8 pb-16 px-2 sm:px-6 md:px-8 lg:px-10">
                    {/* Minimal Breadcrumb Header Removed Per Design */}
                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-5 lg:gap-6 items-start w-full min-w-0">
                        <div className="space-y-5 sm:space-y-6 min-w-0">
                            {/* Top Hero Section — Unboxed on Page Background */}
                            <div className="space-y-4 relative">
                                <div className="absolute top-0 right-0 w-96 h-96 bg-blue-50/50 dark:bg-blue-950/20 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none"></div>

                                <div className="relative z-10 space-y-4">
                                    {/* Category Breadcrumb Pill */}
                                    <div className="flex items-center gap-2">
                                        <span className="bg-slate-100 dark:bg-zinc-800/80 text-slate-600 dark:text-zinc-300 font-semibold px-3 py-1 rounded-full text-xs border border-slate-200/60 dark:border-zinc-700/60">
                                            {GIG_DATA.category} {GIG_DATA.subCategory ? `› ${GIG_DATA.subCategory}` : ''}
                                        </span>
                                    </div>

                                    {/* Header Row: Title on Left, Heart & Share Actions on Right */}
                                    <div className="flex items-start justify-between gap-4">
                                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight leading-snug">
                                            {GIG_DATA.title}
                                        </h1>

                                        {/* Action Buttons (Share) */}
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                onClick={handleShare}
                                                className="w-10 h-10 bg-slate-50 dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 border border-slate-200/80 dark:border-zinc-800 rounded-full flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-xs"
                                                aria-label="Share gig"
                                            >
                                                <Share2 size={18} strokeWidth={2} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Seller Row */}
                                    <div className="flex items-center gap-3.5">
                                        <Link
                                            href={`/profile/seller/${GIG_DATA.seller.id}`}
                                            onClick={(e) => e.stopPropagation()}
                                            className="relative shrink-0 cursor-pointer hover:ring-2 hover:ring-indigo-400 hover:ring-offset-2 rounded-full transition-all"
                                        >
                                            {GIG_DATA.seller.avatar ? (
                                                <img src={GIG_DATA.seller.avatar} alt={GIG_DATA.seller.name} className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-md" />
                                            ) : (
                                                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm border-2 border-white shadow-md">
                                                    {GIG_DATA.seller.initials || GIG_DATA.seller.name?.[0]?.toUpperCase() || 'S'}
                                                </div>
                                            )}
                                            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full"></div>
                                        </Link>
                                        <div className="flex flex-col justify-center">
                                            <div className="flex items-center gap-2.5">
                                                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 leading-tight">{GIG_DATA.seller.name}</h3>
                                                <span className="inline-flex items-center justify-center bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide">
                                                    {GIG_DATA.seller.level}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-1">
                                                <div className="flex items-center gap-0.5">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star key={i} size={12} className={i < Math.round(GIG_DATA.rating) ? "fill-amber-400 text-amber-400" : "text-gray-200 fill-gray-200"} />
                                                    ))}
                                                </div>
                                                <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 font-mono tabular-nums">{GIG_DATA.rating}</span>
                                                <span className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium">({GIG_DATA.reviews || 847})</span>
                                                <span className="text-slate-300 mx-0.5">•</span>
                                                <span className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium">{GIG_DATA.seller.headline || "Professional Service Partner"}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Showcase Media Viewer Frame */}
                                    <div className="relative w-full aspect-[16/9] max-h-[460px] rounded-xl overflow-hidden bg-slate-950 group/showcase border border-slate-200/80 shadow-md flex items-center justify-center">
                                        {mediaItems[activeImageIndex]?.type === 'video' ? (
                                            <video
                                                key={mediaItems[activeImageIndex].url}
                                                src={mediaItems[activeImageIndex].url}
                                                controls
                                                playsInline
                                                className="w-full h-full object-contain bg-black"
                                            />
                                        ) : (
                                            <img
                                                src={mediaItems[activeImageIndex]?.url}
                                                className="w-full h-full object-cover transition-all duration-500"
                                                alt={`Showcase Slide ${activeImageIndex + 1}`}
                                            />
                                        )}

                                        {/* Showcase Navigation Side Arrows */}
                                        {mediaItems.length > 1 && (
                                            <>
                                                <button
                                                    onClick={prevImage}
                                                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md text-slate-800 dark:text-zinc-100 border border-white/40 shadow-xl flex items-center justify-center hover:scale-110 hover:bg-white active:scale-95 transition-all z-20 cursor-pointer"
                                                    aria-label="Previous media"
                                                >
                                                    <ChevronLeft size={20} strokeWidth={2.5} />
                                                </button>
                                                <button
                                                    onClick={nextImage}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md text-slate-800 dark:text-zinc-100 border border-white/40 shadow-xl flex items-center justify-center hover:scale-110 hover:bg-white active:scale-95 transition-all z-20 cursor-pointer"
                                                    aria-label="Next media"
                                                >
                                                    <ChevronRight size={20} strokeWidth={2.5} />
                                                </button>
                                            </>
                                        )}

                                        {/* Slide Counter Overlay */}
                                        {mediaItems.length > 1 && (
                                            <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-full border border-white/10 select-none flex items-center gap-1.5 z-10 pointer-events-none">
                                                {mediaItems[activeImageIndex]?.type === 'video' && <Play size={10} className="fill-white" />}
                                                {activeImageIndex + 1} / {mediaItems.length}
                                            </div>
                                        )}
                                    </div>

                                    {/* Thumbnails Row */}
                                    {mediaItems.length > 1 && (
                                        <div className="flex flex-wrap gap-2.5 pt-1">
                                            {mediaItems.map((item, i: number) => (
                                                <button
                                                    key={i}
                                                    onClick={() => setActiveImageIndex(i)}
                                                    className={`w-[84px] h-[56px] rounded-xl overflow-hidden border-2 transition-all cursor-pointer relative ${i === activeImageIndex
                                                            ? 'border-indigo-600 shadow-md scale-105'
                                                            : 'border-transparent opacity-75 hover:opacity-100 hover:border-slate-300'
                                                        }`}
                                                >
                                                    {item.type === 'video' ? (
                                                        <div className="w-full h-full bg-slate-900 relative flex items-center justify-center group">
                                                            {GIG_DATA.images?.[0] ? (
                                                                <img src={GIG_DATA.images[0]} className="w-full h-full object-cover opacity-60" alt="Video thumbnail" />
                                                            ) : (
                                                                <div className="w-full h-full bg-slate-950" />
                                                            )}
                                                            <div className="absolute inset-0 flex items-center justify-center">
                                                                <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                                                                    <Play size={11} className="fill-white ml-0.5" />
                                                                </div>
                                                            </div>
                                                            <span className="absolute bottom-1 right-1 bg-black/80 text-[8px] font-bold text-white px-1 py-0.5 rounded leading-none">
                                                                VIDEO
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <img src={item.url} className="w-full h-full object-cover bg-gray-50" alt={`Thumbnail ${i + 1}`} />
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* About the Service & Buyer Requirements Section */}
                            <div className="bg-white dark:bg-zinc-950 rounded-xl p-4 sm:p-5 border border-slate-300/70 shadow-sm space-y-4 break-all">
                                <section className="space-y-4">
                                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">About This Service</h2>
                                    <div className="text-sm sm:text-base text-slate-700 dark:text-zinc-300 leading-relaxed font-normal whitespace-pre-wrap">
                                        {GIG_DATA.sections.about.desc || "High-quality, end-to-end product design and front-end development for web applications, SaaS platforms, and freelancing marketplaces. Every deliverable is pixel-perfect, responsive, and production-ready — built with modern component systems and developer handoff in mind."}
                                    </div>

                                    {/* Gig Tags & Skills */}
                                    {((GIG_DATA.tags && GIG_DATA.tags.length > 0) || (GIG_DATA.sections.deliverables && GIG_DATA.sections.deliverables.length > 0)) && (
                                        <div className="pt-3 border-t border-slate-100 dark:border-zinc-800/80">
                                            <h4 className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-2.5">
                                                Related Skills &amp; Tags
                                            </h4>
                                            <div className="flex flex-wrap gap-2">
                                                {(GIG_DATA.tags && GIG_DATA.tags.length > 0 ? GIG_DATA.tags : GIG_DATA.sections.deliverables).map((tag: string, idx: number) => (
                                                    <span
                                                        key={idx}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-zinc-800/80 text-slate-700 dark:text-zinc-300 border border-slate-200/80 dark:border-zinc-700/60 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition-colors"
                                                    >
                                                        <Tag size={12} className="text-indigo-500 dark:text-indigo-400 shrink-0" />
                                                        <span>{tag}</span>
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Buyer Requirements Expandable Subsection */}
                                    {(() => {
                                        const reqList: string[] = GIG_DATA.requirements && GIG_DATA.requirements.length > 0
                                            ? GIG_DATA.requirements
                                            : [
                                                "Project Type — Tell me whether you're designing a website, SaaS platform, dashboard, mobile app, or another product.",
                                                "Design Requirements — Describe the screens and features that need to be designed.",
                                                "Brand Guidelines — Upload your logo, colors, typography, and existing brand guidelines.",
                                                "References — Share websites or applications whose design style you like.",
                                                "Content — Provide the text, images, icons, and other content that should appear in the design.",
                                                "Target Audience — Describe your target users and the primary goal of the product."
                                            ];

                                        return (
                                            <div className="pt-4 border-t border-slate-100 dark:border-zinc-800/80">
                                                <div className="flex items-center justify-between gap-3">
                                                    <div>
                                                        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                                                            Buyer Requirements &amp; Prerequisites
                                                        </h3>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setIsRequirementsExpanded(!isRequirementsExpanded)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-zinc-200 bg-slate-100 hover:bg-slate-200/70 dark:bg-zinc-800 dark:hover:bg-zinc-700 transition-all cursor-pointer shrink-0"
                                                    >
                                                        <span>{isRequirementsExpanded ? "Hide Requirements" : "View Requirements"}</span>
                                                        <ChevronDown
                                                            size={14}
                                                            className={`transition-transform duration-300 ${isRequirementsExpanded ? 'rotate-180' : ''}`}
                                                        />
                                                    </button>
                                                </div>

                                                <AnimatePresence>
                                                    {isRequirementsExpanded && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: "auto", opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            transition={{ duration: 0.25 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <ul className="space-y-2.5 pt-3.5 mt-2.5 border-t border-slate-100 dark:border-zinc-800/80">
                                                                {reqList.map((reqItem: string, reqIdx: number) => (
                                                                    <li
                                                                        key={reqIdx}
                                                                        className="flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-zinc-200 font-medium leading-relaxed"
                                                                    >
                                                                        <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 font-bold text-xs font-mono flex items-center justify-center shrink-0 mt-0.5 border border-slate-200/80 dark:border-zinc-700/60">
                                                                            {reqIdx + 1}
                                                                        </span>
                                                                        <span className="pt-0.5">{reqItem}</span>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    })()}
                                </section>
                            </div>

                            {/* How We Work Together Section — Horizontal Step Progress Timeline */}
                            <div className="bg-white dark:bg-zinc-950 rounded-xl p-5 sm:p-6 border border-slate-300/70 shadow-sm space-y-6">
                                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                                    How We Work Together
                                </h3>

                                {/* Connected Horizontal Step Progress Bar */}
                                <div className="relative pt-1 pb-1">
                                    {/* Horizontal Connected Track Line */}
                                    <div className="absolute top-4.5 left-[12.5%] right-[12.5%] h-0.5 bg-slate-200 dark:bg-zinc-800 z-0 hidden sm:block" />

                                    {/* 4 Centered Step Nodes */}
                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 sm:gap-4 relative z-10">
                                        {[
                                            { stepNum: "1", title: "Requirements", desc: "Share goals, scope & brand assets", badgeColor: "bg-blue-50 text-blue-600 dark:bg-blue-950/80 dark:text-blue-400 border-blue-200 dark:border-blue-800" },
                                            { stepNum: "2", title: "Draft & Review", desc: "Receive initial draft for feedback", badgeColor: "bg-purple-50 text-purple-600 dark:bg-purple-950/80 dark:text-purple-400 border-purple-200 dark:border-purple-800" },
                                            { stepNum: "3", title: "Refinements", desc: "Iterate until matching your vision", badgeColor: "bg-amber-50 text-amber-600 dark:bg-amber-950/80 dark:text-amber-400 border-amber-200 dark:border-amber-800" },
                                            { stepNum: "4", title: "Final Delivery", desc: "Get all source files & assets", badgeColor: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800" }
                                        ].map((step, i) => (
                                            <div key={i} className="flex flex-col items-center text-center group">
                                                {/* Step Circle Node Sitting on Horizontal Line */}
                                                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm border ${step.badgeColor} bg-white dark:bg-zinc-950 shadow-2xs z-10 transition-transform group-hover:scale-110 mb-2.5`}>
                                                    {step.stepNum}
                                                </div>

                                                {/* Centered Step Title & Description */}
                                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 leading-snug">
                                                    {step.title}
                                                </h4>
                                                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium leading-relaxed mt-1 max-w-[180px]">
                                                    {step.desc}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* About the Seller */}
                            <div id="about-seller" className="bg-white dark:bg-zinc-950 rounded-xl p-4 sm:p-5 border border-slate-300/70 shadow-sm scroll-mt-24">
                                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 mb-4 tracking-tight">About the Seller</h2>

                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                                    <div className="flex items-center gap-4 sm:gap-5">
                                        <div className="relative shrink-0">
                                            {GIG_DATA.seller.avatar ? (
                                                <img src={GIG_DATA.seller.avatar} alt={GIG_DATA.seller.name} className="w-18 h-18 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-slate-100 shadow-md" />
                                            ) : (
                                                <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-slate-100 dark:bg-zinc-800 border-2 border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-700 dark:text-zinc-200 font-extrabold text-xl shadow-md">
                                                    {GIG_DATA.seller.initials || GIG_DATA.seller.name?.[0]?.toUpperCase() || 'S'}
                                                </div>
                                            )}
                                            <div className="absolute bottom-0.5 right-0.5 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full"></div>
                                        </div>

                                        <div className="flex flex-col justify-center">
                                            <div className="flex items-center gap-2.5">
                                                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-zinc-100">{formatDisplayName(GIG_DATA.seller.name)}</h3>
                                                <span className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-bold px-3 py-1 rounded-full text-xs">
                                                    {GIG_DATA.seller.level || "Top Rated Seller"}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1 mt-1 text-xs sm:text-sm">
                                                {[...Array(5)].map((_, i) => (
                                                    <Star key={i} size={14} className={i < Math.round(GIG_DATA.rating) ? "fill-amber-400 text-amber-400" : "text-gray-200 fill-gray-200"} />
                                                ))}
                                                <span className="font-bold text-slate-900 dark:text-zinc-100 ml-1 font-mono tabular-nums">{GIG_DATA.rating}</span>
                                                <span className="text-slate-400 font-medium ml-0.5">({GIG_DATA.reviews || 847})</span>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-4 mt-2 text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium">
                                                <div className="flex items-center gap-1.5">
                                                    <MapPin size={14} className="text-slate-400" />
                                                    <span>{GIG_DATA.seller.location || GIG_DATA.seller.country || "San Francisco, USA"}</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <Calendar size={14} className="text-slate-400" />
                                                    <span>Member since {GIG_DATA.seller.joined || "Jan 2020"}</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <Clock size={14} className="text-slate-400" />
                                                    <span>{GIG_DATA.seller.avgResponse || "Usually responds in 1 hour"}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {!isOwner && (
                                        <button
                                            onClick={handleOpenChat}
                                            className="px-6 py-2.5 rounded-full border border-blue-500 text-[#0066FF] hover:bg-blue-50 text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
                                        >
                                            <MessageSquare size={16} /> Contact
                                        </button>
                                    )}
                                </div>

                                <p className="text-sm sm:text-base text-slate-700 dark:text-zinc-300 font-normal leading-relaxed mb-6">
                                    {GIG_DATA.seller.description || "Product designer and front-end engineer with 5+ years shipping high-quality digital products. Specialized in marketplace platforms, SaaS dashboards, and consumer apps. I believe great design is invisible — it just works."}
                                </p>

                                <div className="flex flex-wrap items-center gap-2.5">
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800 text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-300">
                                        <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                                        <span><strong className="font-bold text-slate-900 dark:text-zinc-100 font-mono tabular-nums">{(GIG_DATA.seller.completedCount ?? 2341).toLocaleString()}</strong> Completed</span>
                                    </div>
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800 text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-300">
                                        <Star size={15} className="fill-amber-400 text-amber-400 shrink-0" />
                                        <span><strong className="font-bold text-slate-900 dark:text-zinc-100 font-mono tabular-nums">{(GIG_DATA.reviews || 847).toLocaleString()}</strong> Reviews</span>
                                    </div>
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800 text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-300">
                                        <Award size={15} className="text-blue-500 shrink-0" />
                                        <span><strong className="font-bold text-slate-900 dark:text-zinc-100 font-mono tabular-nums">{GIG_DATA.seller.satisfactionRate || "99%"}</strong> Satisfaction</span>
                                    </div>
                                </div>



                                {/* Integrated My Portfolio Section inside About the Seller card */}
                                {(() => {
                                    const portfolio: any[] = GIG_DATA.sellerPortfolio || [
                                        {
                                            _id: "p1",
                                            title: "E-Commerce Website",
                                            category: "Design",
                                            imageUrl: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80"
                                        },
                                        {
                                            _id: "p2",
                                            title: "Smart Project Management Platform",
                                            category: "Development",
                                            imageUrl: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&q=80"
                                        }
                                    ];

                                    const displayPortfolio = portfolio.slice(0, 3);

                                    return (
                                        <>
                                            <div className="w-full h-[1px] bg-slate-100 dark:bg-zinc-800/80 my-5" />

                                            <div>
                                                <div className="flex items-center justify-between gap-4 mb-4">
                                                    <div>
                                                        <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">My Portfolio</h3>
                                                        <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">A curated selection of recent case studies</p>
                                                    </div>
                                                    <Link
                                                        href={`/profile/seller/${GIG_DATA.seller.id}?tab=portfolio`}
                                                        className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors shrink-0 cursor-pointer"
                                                    >
                                                        View All
                                                    </Link>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-4">
                                                    {displayPortfolio.map((item: any, idx: number) => {
                                                        const imgUrl = item.imageUrl || item.image || item.coverImage;
                                                        return (
                                                            <Link
                                                                key={item._id || idx}
                                                                href={`/profile/seller/${GIG_DATA.seller.id}/portfolio/${item._id}`}
                                                                className="relative group/port aspect-[16/10] rounded-xl overflow-hidden border border-slate-200/80 dark:border-zinc-800 shadow-xs block hover:shadow-md hover:border-slate-300 dark:hover:border-zinc-700 transition-all"
                                                            >
                                                                <img
                                                                    src={imgUrl}
                                                                    className="w-full h-full object-cover group-hover/port:scale-105 transition-transform duration-500"
                                                                    alt={item.title || "Portfolio Project"}
                                                                />
                                                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent p-3.5 flex flex-col justify-end">
                                                                    {item.category && (
                                                                        <div className="text-[10px] font-bold uppercase tracking-wider text-blue-400 mb-0.5 truncate">
                                                                            {item.category}
                                                                        </div>
                                                                    )}
                                                                    <h4 className="text-xs sm:text-sm font-bold text-white tracking-tight line-clamp-1">{item.title}</h4>
                                                                </div>
                                                            </Link>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </>
                                    );
                                })()}
                            </div>

                            {/* FAQ Section Card */}
                            <section className="bg-white dark:bg-zinc-950 rounded-xl p-4 sm:p-5 border border-slate-300/70 shadow-sm space-y-4">
                                <div>
                                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">Frequently Asked Questions</h3>
                                    <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Everything you need to know before placing an order.</p>
                                </div>

                                <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 border-t border-slate-100 dark:border-zinc-800/80">
                                    {GIG_DATA.sections.faqs?.map((faq: any, index: number) => {
                                        const isOpen = faqOpenIndex === index;
                                        return (
                                            <div key={index} className="py-3.5 transition-colors">
                                                <button
                                                    onClick={() => setFaqOpenIndex(isOpen ? null : index)}
                                                    className="w-full flex items-center justify-between text-left font-semibold text-xs sm:text-sm text-slate-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer group"
                                                >
                                                    <span className="pr-4 font-bold">{faq.q}</span>
                                                    <Plus size={18} className={`text-slate-400 group-hover:text-blue-600 dark:text-zinc-500 dark:group-hover:text-blue-400 shrink-0 transform transition-transform duration-200 ${isOpen ? 'rotate-45 text-blue-600 dark:text-blue-400' : ''}`} />
                                                </button>
                                                <AnimatePresence>
                                                    {isOpen && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: "auto", opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            transition={{ duration: 0.2, ease: "easeInOut" }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="pt-2 pb-1 text-xs sm:text-sm text-slate-600 dark:text-zinc-300 font-normal leading-relaxed">
                                                                {faq.a}
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>

                            {/* Related Gigs Shelf Section */}
                            <section className="pt-2">
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">Similar Premium Services</h3>
                                        <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Explore more top-rated gigs in this category</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => scrollRelated("left")}
                                            aria-label="Previous services"
                                            className="w-9 h-9 rounded-full border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center justify-center transition-all shadow-xs cursor-pointer active:scale-95"
                                        >
                                            <ChevronLeft size={18} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => scrollRelated("right")}
                                            aria-label="Next services"
                                            className="w-9 h-9 rounded-full border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center justify-center transition-all shadow-xs cursor-pointer active:scale-95"
                                        >
                                            <ChevronRight size={18} />
                                        </button>
                                    </div>
                                </div>

                                <div
                                    ref={relatedContainerRef}
                                    className="flex gap-4 sm:gap-5 overflow-x-auto pb-4 pt-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth snap-x snap-mandatory"
                                >
                                    {(relatedGigs.length > 0 ? relatedGigs : [
                                        {
                                            _id: "similar-1",
                                            title: "I will design a modern SaaS dashboard UI in Figma",
                                            basicPackage: { price: 85, deliveryDays: 3 },
                                            images: ["https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80"],
                                            rating: 4.9,
                                            reviewCount: 312,
                                            badge: "Top Rated",
                                            sellerId: { firstName: "designpro_alex", avatar: "https://i.pravatar.cc/150?u=12" }
                                        },
                                        {
                                            _id: "similar-2",
                                            title: "I will build a full-stack React web application",
                                            basicPackage: { price: 120, deliveryDays: 5 },
                                            images: ["https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=800&q=80"],
                                            rating: 5.0,
                                            reviewCount: 189,
                                            badge: "Pro",
                                            sellerId: { firstName: "devmaster_sarah", avatar: "https://i.pravatar.cc/150?u=2" }
                                        },
                                        {
                                            _id: "similar-3",
                                            title: "I will create a stunning mobile app UI/UX design",
                                            basicPackage: { price: 65, deliveryDays: 3 },
                                            images: ["https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&q=80"],
                                            rating: 4.8,
                                            reviewCount: 445,
                                            badge: "Level 2",
                                            sellerId: { firstName: "ux_crafters", avatar: "https://i.pravatar.cc/150?u=22" }
                                        },
                                        {
                                            _id: "similar-4",
                                            title: "I will develop a pixel-perfect landing page",
                                            basicPackage: { price: 95, deliveryDays: 2 },
                                            images: ["https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80"],
                                            rating: 4.9,
                                            reviewCount: 278,
                                            badge: "Top Rated",
                                            sellerId: { firstName: "webcraft_nina", avatar: "https://i.pravatar.cc/150?u=33" }
                                        },
                                        {
                                            _id: "similar-5",
                                            title: "I will integrate AI features and LLM APIs into your web application",
                                            basicPackage: { price: 150, deliveryDays: 4 },
                                            images: ["https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80"],
                                            rating: 4.9,
                                            reviewCount: 140,
                                            badge: "Top Rated",
                                            sellerId: { firstName: "ai_expert", avatar: "https://i.pravatar.cc/150?u=44" }
                                        },
                                        {
                                            _id: "similar-6",
                                            title: "I will optimize website performance and SEO",
                                            basicPackage: { price: 75, deliveryDays: 2 },
                                            images: ["https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80"],
                                            rating: 4.7,
                                            reviewCount: 96,
                                            badge: "Level 2",
                                            sellerId: { firstName: "speed_guru", avatar: "https://i.pravatar.cc/150?u=55" }
                                        }
                                    ]).map((relatedGig, idx) => {
                                        const relatedSeller = relatedGig.sellerId || {};
                                        const sellerName = relatedSeller.firstName
                                            ? `${relatedSeller.firstName} ${relatedSeller.lastName || ""}`.trim()
                                            : (relatedSeller.name || "Freelancer");
                                        const rating = relatedGig.rating || 4.9;
                                        const reviews = relatedGig.reviewCount || relatedGig.reviews || (100 + idx * 45);
                                        const badge = relatedGig.badge || (idx % 2 === 0 ? "Top Rated" : "Level 2");
                                        const price = relatedGig.basicPackage?.price ?? (50 + idx * 30);

                                        return (
                                            <Link
                                                key={relatedGig._id || relatedGig.id || idx}
                                                href={`/service/${relatedGig._id || relatedGig.id}`}
                                                className="group flex flex-col bg-white dark:bg-zinc-950 rounded-xl overflow-hidden border border-slate-200/80 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 hover:shadow-md transition-all duration-300 w-[260px] sm:w-[280px] md:w-[300px] shrink-0 snap-start"
                                            >
                                                <div className="aspect-[16/10] w-full overflow-hidden bg-gray-100 relative">
                                                    <img src={relatedGig.images?.[0] || "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80"} alt={relatedGig.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                                </div>
                                                <div className="p-4 flex flex-col flex-1">
                                                    <div className="flex items-center justify-between gap-2 mb-2">
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            {relatedSeller.avatar ? (
                                                                <img src={relatedSeller.avatar} alt="Seller" className="w-5 h-5 rounded-full object-cover shrink-0" />
                                                            ) : (
                                                                <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[9px] font-bold text-slate-700 shrink-0">
                                                                    {sellerName.charAt(0).toUpperCase()}
                                                                </div>
                                                            )}
                                                            <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 truncate">{sellerName}</span>
                                                        </div>
                                                        <span className="bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                                                            {badge}
                                                        </span>
                                                    </div>

                                                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 leading-snug line-clamp-2 mb-3 min-h-[36px] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                                        {relatedGig.title}
                                                    </h4>

                                                    <div className="mt-auto pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between">
                                                        <div className="flex items-center gap-1 text-xs">
                                                            {[...Array(5)].map((_, i) => (
                                                                <Star key={i} size={12} className={i < Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-gray-200 fill-gray-200"} />
                                                            ))}
                                                            <span className="font-bold text-slate-900 dark:text-zinc-100 ml-0.5">{rating}</span>
                                                            <span className="text-slate-400 text-[11px]">({reviews})</span>
                                                        </div>
                                                        <div className="flex flex-col items-end">
                                                            <span className="text-[10px] font-semibold text-slate-400 leading-none">From</span>
                                                            <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-zinc-50 font-mono tabular-nums leading-tight">₹{price}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </section>
                        </div>

                        {/* Right Sidebar Column */}
                        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start z-20">
                            {/* Vertical Accordion Stack Package Selection Card */}
                            <div className="bg-white dark:bg-zinc-950 rounded-xl border border-slate-300/70 dark:border-zinc-800 p-4 sm:p-5 shadow-sm space-y-4">
                                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                                    Select a Package
                                </h3>

                                <div className="space-y-3">
                                    {(['basic', 'standard', 'premium'] as const).map((pkgKey) => {
                                        const pkg = GIG_DATA.packages[pkgKey];
                                        const isSelected = activePackageTab === pkgKey;
                                        const isExpanded = isSelected && isPackageExpanded;

                                        const pkgSubtitle = pkgKey === 'basic'
                                            ? "Good for simple needs"
                                            : pkgKey === 'standard'
                                                ? "Best for most projects"
                                                : "For advanced & complex needs";

                                        const deliveryClean = pkg.delivery?.replace(/Delivery/gi, '').trim() || (pkgKey === 'basic' ? '3 days' : pkgKey === 'standard' ? '5 days' : '7 days');

                                        return (
                                            <div
                                                key={pkgKey}
                                                onClick={() => {
                                                    if (isSelected) {
                                                        setIsPackageExpanded(!isPackageExpanded);
                                                    } else {
                                                        setActivePackageTab(pkgKey);
                                                        setIsPackageExpanded(true);
                                                    }
                                                }}
                                                className={`rounded-xl transition-all cursor-pointer overflow-hidden ${isSelected
                                                        ? 'border-2 border-[#6941C6] dark:border-[#6941C6] bg-purple-50/30 dark:bg-purple-950/20 p-3.5 sm:p-4 shadow-2xs'
                                                        : 'border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900 p-3.5 sm:p-4 shadow-2xs'
                                                    }`}
                                            >
                                                {/* Header Row */}
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex items-start gap-3 min-w-0">
                                                        {/* Radio Circle */}
                                                        <div className="mt-0.5 shrink-0">
                                                            {isSelected ? (
                                                                <div className="w-5 h-5 rounded-full border-2 border-[#6941C6] flex items-center justify-center bg-white dark:bg-zinc-900">
                                                                    <div className="w-2.5 h-2.5 rounded-full bg-[#6941C6]" />
                                                                </div>
                                                            ) : (
                                                                <div className="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900" />
                                                            )}
                                                        </div>

                                                        {/* Package Title & Subtitle */}
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-2">
                                                                <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-zinc-100 capitalize">
                                                                    {pkg.title || pkgKey}
                                                                </h4>
                                                                {pkgKey === 'standard' && (
                                                                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300">
                                                                        Popular
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                                                                {pkgSubtitle}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    {/* Price & Delivery + Chevron */}
                                                    <div className="flex items-start gap-2 shrink-0 text-right">
                                                        <div>
                                                            <div className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-zinc-50 font-mono tabular-nums leading-tight">
                                                                {pkg.price}
                                                            </div>
                                                            <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 mt-0.5">
                                                                {deliveryClean}
                                                            </div>
                                                        </div>
                                                        <ChevronDown
                                                            size={18}
                                                            className={`text-slate-400 dark:text-zinc-500 mt-0.5 transition-transform duration-200 ${isSelected ? 'rotate-180 text-[#6941C6]' : ''
                                                                }`}
                                                        />
                                                    </div>
                                                </div>

                                                {/* Expanded Body Content */}
                                                <AnimatePresence>
                                                    {isExpanded && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: "auto", opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-zinc-800 space-y-3">
                                                                {pkg.desc && (
                                                                    <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 font-normal leading-relaxed">
                                                                        {pkg.desc}
                                                                    </p>
                                                                )}

                                                                {/* Features & Revisions Check List */}
                                                                {(() => {
                                                                    const rawFeatures: string[] = Array.isArray(pkg.features) ? pkg.features : [];
                                                                    const revText = pkg.revisions
                                                                        ? (pkg.revisions.toString().toLowerCase().includes('revision')
                                                                            ? pkg.revisions
                                                                            : `${pkg.revisions} Revision${pkg.revisions === '1' ? '' : 's'}`)
                                                                        : null;

                                                                    const featureList = [...rawFeatures];
                                                                    if (revText && !featureList.some(f => f.toLowerCase().includes('revision'))) {
                                                                        featureList.unshift(revText);
                                                                    }

                                                                    if (featureList.length === 0) return null;

                                                                    return (
                                                                        <div className="space-y-2">
                                                                            {featureList.map((feat: string, idx: number) => (
                                                                                <div key={idx} className="flex items-center gap-2.5">
                                                                                    <Check size={14} strokeWidth={3} className="text-[#6941C6] shrink-0" />
                                                                                    <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-200">
                                                                                        {feat}
                                                                                    </span>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    );
                                                                })()}
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Action Buttons */}
                                <div className="flex flex-col gap-2.5 pt-2">
                                    {isOwner ? (
                                        <button
                                            className="w-full bg-[#6941C6] hover:bg-[#5932B6] text-white rounded-xl h-11 py-2.5 font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                                            onClick={() => router.push(`/seller/edit-gig/${gigId}`)}
                                        >
                                            <Pencil size={16} /> Edit Gig
                                        </button>
                                    ) : hasSubmittedOrder ? (
                                        <button
                                            className="w-full bg-[#6941C6] text-white rounded-xl h-11 py-2.5 font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 shadow-sm cursor-default"
                                            disabled
                                        >
                                            <CheckCircle2 size={18} /> Submitted
                                        </button>
                                    ) : (
                                        <button
                                            className="w-full bg-[#6941C6] hover:bg-[#5932B6] text-white rounded-xl h-11 py-2.5 font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-[0.98]"
                                            onClick={handleContinueOrder}
                                        >
                                            <span>Continue to Order ({activePackage.price})</span> <ArrowRight size={16} />
                                        </button>
                                    )}
                                    {!isOwner && (
                                        <button
                                            onClick={handleOpenChat}
                                            className="w-full bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-800 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700 rounded-xl h-11 py-2.5 font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                                        >
                                            <MessageSquare size={16} /> Contact Seller
                                        </button>
                                    )}
                                </div>
                            </div>

                            {GIG_DATA.sections.testimonials.length > 0 ? (
                                <div className="bg-white dark:bg-zinc-950 rounded-xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs relative group overflow-hidden">
                                    <div className="absolute top-4 right-4 flex gap-1">
                                        <div className="w-1 h-1 rounded-full bg-blue-600"></div>
                                        <div className="w-1 h-1 rounded-full bg-blue-300"></div>
                                        <div className="w-1 h-1 rounded-full bg-blue-100"></div>
                                    </div>
                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-6">Client Feedback</h4>
                                    <div className="relative mb-6">
                                        <span className="absolute -left-2 -top-2 text-3xl font-black text-blue-50/80 leading-none">“</span>
                                        <p className="text-gray-500 font-medium text-[9px] md:text-[10px] leading-relaxed relative z-10 italic">{GIG_DATA.sections.testimonials[0].text}</p>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <img src={GIG_DATA.sections.testimonials[0].avatar} className="w-10 h-10 rounded-full object-cover border border-black/5 shadow-sm" alt="Client" />
                                            <div>
                                                <div className="text-[10px] font-black text-[#0A0A0A] uppercase tracking-widest">{GIG_DATA.sections.testimonials[0].name}</div>
                                                <div className="text-[8px] font-black text-gray-400 uppercase tracking-widest">{GIG_DATA.sections.testimonials[0].role}</div>
                                            </div>
                                        </div>
                                        <div className="flex gap-0.5">
                                            {[...Array(5)].map((_, i) => (
                                                <Star key={i} size={10} className={i < GIG_DATA.sections.testimonials[0].rating ? "fill-amber-400 text-amber-400" : "text-gray-200"} />
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-white rounded-xl md:rounded-2xl p-6 border border-black/5 shadow-xl shadow-blue-500/5 relative overflow-hidden flex flex-col items-center text-center py-8">
                                    <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 mb-4">
                                        <MessageSquare size={20} />
                                    </div>
                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-[#0A0A0A] mb-2">No feedback yet</h4>
                                    <p className="text-[9px] font-medium text-gray-400 uppercase tracking-widest max-w-[200px]">Be the first to collaborate with {GIG_DATA.seller.name.split(' ')[0]} on this service!</p>
                                </div>
                            )}
                        </div>
                    </div>
                </main>

                {/* Mobile Bottom Bar */}
                <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-black/5 p-4 flex items-center justify-between z-50 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] rounded-t-3xl">
                    <div className="flex flex-col pl-2">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Starting at</span>
                        <span className="text-lg font-black text-slate-900 tracking-tight">{activePackage.price}</span>
                    </div>
                    {!isOwner && (
                        hasSubmittedOrder ? (
                            <button
                                disabled
                                className="bg-emerald-600 text-white px-8 py-3.5 rounded-full text-sm font-bold shadow-md flex items-center gap-2 cursor-default"
                            >
                                <CheckCircle2 size={16} /> Submitted
                            </button>
                        ) : (
                            <button
                                onClick={handleContinueOrder}
                                className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-3.5 rounded-full text-sm font-bold shadow-md active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                            >
                                Continue
                            </button>
                        )
                    )}
                </div>

                {/* Slide-in Chat Panel */}
                <AnimatePresence>
                    {isChatOpen && (
                        <>
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 bg-black/40 z-[105] backdrop-blur-xs"
                                onClick={() => setIsChatOpen(false)}
                            />
                            <motion.div
                                initial={{ x: "100%" }}
                                animate={{ x: 0 }}
                                exit={{ x: "100%" }}
                                transition={{ type: "spring", damping: 30, stiffness: 300 }}
                                className="fixed top-0 right-0 bottom-0 w-full sm:w-[420px] bg-white dark:bg-zinc-950 shadow-2xl z-[110] border-l border-slate-200 dark:border-zinc-800 flex flex-col"
                                data-lenis-prevent
                            >
                                <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-zinc-800 flex items-center justify-between bg-white dark:bg-zinc-950">
                                    <Link href={`/profile/seller/${GIG_DATA.seller.id}`} className="flex items-center gap-3 group/chat-seller">
                                        <div className="relative">
                                            {GIG_DATA.seller.avatar ? (
                                                <img src={GIG_DATA.seller.avatar} alt={GIG_DATA.seller.name} className="w-10 h-10 rounded-full object-cover border border-slate-100 group-hover/chat-seller:scale-105 transition-transform" />
                                            ) : (
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                                                    {GIG_DATA.seller.initials || GIG_DATA.seller.name?.[0]?.toUpperCase() || 'S'}
                                                </div>
                                            )}
                                            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></div>
                                        </div>
                                        <div>
                                            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-zinc-100 group-hover/chat-seller:text-indigo-600 transition-colors">{formatDisplayName(GIG_DATA.seller.name)}</h3>
                                            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5">
                                                <span>Online • Responds in {GIG_DATA.seller.avgResponse || "1 hour"}</span>
                                            </p>
                                        </div>
                                    </Link>
                                    <div className="flex items-center gap-2">
                                        {isMessageLimitReached ? (
                                            <span className="px-2.5 py-1 rounded-full bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-bold border border-amber-500/20">
                                                Limit Reached
                                            </span>
                                        ) : remainingMessages <= 5 ? (
                                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 text-[10px] font-medium">
                                                {remainingMessages} left
                                            </span>
                                        ) : null}
                                        <button onClick={() => setIsChatOpen(false)} className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors cursor-pointer">
                                            <X size={18} />
                                        </button>
                                    </div>
                                </div>

                                <div ref={chatScrollRef} data-lenis-prevent className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-3.5 bg-[#F8F9FA] dark:bg-zinc-900/50">
                                    <div className="text-center text-xs font-semibold text-slate-400 my-1">Today</div>

                                    {isInitializingChat || isMessagesLoading ? (
                                        <div className="flex items-center justify-center py-12 text-slate-400 text-xs font-medium gap-2">
                                            <Loader2 size={16} className="animate-spin text-blue-600" />
                                            <span>Connecting to chat...</span>
                                        </div>
                                    ) : realMessages.length === 0 ? (
                                        <div className="bg-white dark:bg-zinc-950 p-4 rounded-2xl rounded-tl-xs shadow-xs border border-slate-200/80 dark:border-zinc-800 self-start max-w-[85%]">
                                            <p className="text-xs sm:text-sm text-slate-700 dark:text-zinc-200 leading-relaxed font-normal">
                                                Hi there! Thanks for checking out &quot;{GIG_DATA.title}&quot;. Do you have any questions about the {activePackageTab} package?
                                            </p>
                                            <span className="text-[10px] font-mono text-slate-400 mt-1.5 block text-right">
                                                {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                    ) : (
                                        realMessages.map((msg) => {
                                            const senderObj = typeof msg.senderId === 'object' ? msg.senderId : null;
                                            const senderIdStr = senderObj?._id || (senderObj as any)?.id || (typeof msg.senderId === 'string' ? msg.senderId : '');
                                            const isMe = senderIdStr === 'me' || (currentUserId && senderIdStr ? String(senderIdStr) === String(currentUserId) : false);
                                            const isError = msg.status === 'error';
                                            const isSending = msg.status === 'sending';
                                            const textContent = msg.content || (msg as any).plaintext || '';
                                            const msgTime = msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

                                            return (
                                                <div
                                                    key={msg._id}
                                                    className={`max-w-[85%] p-3.5 rounded-2xl shadow-xs text-xs sm:text-sm font-normal leading-relaxed ${isMe
                                                        ? isError
                                                            ? 'bg-rose-600 text-white self-end rounded-br-xs'
                                                            : isSending
                                                                ? 'bg-blue-600/80 text-white self-end rounded-br-xs'
                                                                : 'bg-blue-600 text-white self-end rounded-br-xs'
                                                        : 'bg-white dark:bg-zinc-950 text-slate-800 dark:text-zinc-100 border border-slate-200/80 dark:border-zinc-800 self-start rounded-bl-xs'
                                                        }`}
                                                >
                                                    <p className="whitespace-pre-wrap break-words">{textContent}</p>
                                                    <div className="flex flex-col items-end gap-1 mt-1.5">
                                                        {isError && (
                                                            <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1 border-t border-rose-500/30 w-full">
                                                                <span className="text-[10px] text-rose-200 font-semibold flex items-center gap-0.5">
                                                                    <AlertTriangle size={11} className="shrink-0" />
                                                                    <span>{msg.errorMessage || 'Pre-hire message limit reached'}</span>
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setIsChatOpen(false);
                                                                        setIsRequirementsModalOpen(true);
                                                                    }}
                                                                    className="text-[10px] font-bold text-amber-200 hover:text-white underline inline-flex items-center gap-0.5 cursor-pointer ml-1 transition-colors"
                                                                >
                                                                    <span>Start Order</span>
                                                                    <ArrowRight size={10} />
                                                                </button>
                                                            </div>
                                                        )}
                                                        {isSending && (
                                                            <span className="text-[10px] text-blue-200 font-medium">
                                                                Sending...
                                                            </span>
                                                        )}
                                                        <span className={`text-[10px] font-mono font-medium block ${isMe ? 'text-blue-100' : 'text-slate-400'}`}>
                                                            {msgTime}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>

                                {isMessageLimitReached ? (
                                    <div className="p-4 sm:p-5 bg-gradient-to-b from-amber-50/90 to-amber-100/50 dark:from-amber-950/40 dark:to-zinc-950 border-t border-amber-200/80 dark:border-amber-900/50 space-y-3">
                                        <div className="flex items-start gap-3">
                                            <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                                                <Shield size={16} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                                                    Pre-Hire Message Limit Reached (20/20)
                                                </h4>
                                                <p className="text-[11px] text-slate-600 dark:text-zinc-400 leading-relaxed mt-0.5">
                                                    To protect community safety and initiate official milestones, please start an order request to continue collaborating.
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsChatOpen(false);
                                                setIsRequirementsModalOpen(true);
                                            }}
                                            className="w-full h-11 bg-[#0066FF] hover:bg-[#0055D4] text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            <Rocket size={14} />
                                            <span>Send Order Request · ₹{activePackage.price ? activePackage.price.toLocaleString('en-IN') : '0'}</span>
                                            <ArrowRight size={14} />
                                        </button>
                                    </div>
                                ) : (
                                    <form onSubmit={handleSendMessage} className="p-4 bg-white dark:bg-zinc-950 border-t border-slate-200/80 dark:border-zinc-800">
                                        <div className="flex items-center justify-between mb-1.5 px-1">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[11px] font-medium text-slate-400">Direct Message</span>
                                                {remainingMessages <= 5 && (
                                                    <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                                        {remainingMessages} msgs left
                                                    </span>
                                                )}
                                            </div>
                                            <span className={`text-[10px] font-mono font-bold ${chatInput.length > 290 ? 'text-red-500' : chatInput.length > 240 ? 'text-amber-500' : 'text-slate-400'}`}>
                                                {chatInput.length}/290
                                            </span>
                                        </div>
                                        <div className="relative flex items-center">
                                            <input
                                                type="text"
                                                maxLength={290}
                                                value={chatInput}
                                                autoFocus={true}
                                                onChange={(e) => setChatInput(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && !e.shiftKey) {
                                                        e.preventDefault();
                                                        handleSendMessage();
                                                    }
                                                }}
                                                placeholder="Type a message (max 290 chars)..."
                                                className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-full py-3 pl-4 pr-12 text-xs sm:text-sm font-normal text-slate-800 dark:text-zinc-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white dark:focus:bg-zinc-900 transition-all shadow-xs"
                                            />
                                            <button
                                                type="submit"
                                                disabled={!chatInput.trim() || chatInput.length > 290}
                                                className="absolute right-1.5 w-8 h-8 flex items-center justify-center bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-40 disabled:hover:bg-blue-600 transition-all shadow-xs cursor-pointer"
                                            >
                                                <Send size={15} />
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </motion.div>
                        </>
                    )}
                </AnimatePresence>

                <ProjectRequestModal
                    isOpen={isRequirementsModalOpen}
                    onClose={() => setIsRequirementsModalOpen(false)}
                    gigId={gigId}
                    gigTitle={GIG_DATA.title}
                    packageName={activePackageTab}
                    price={activePackage.price}
                    sellerName={GIG_DATA.seller.name}
                />

                <ShareModal
                    isOpen={!!sharingGig}
                    onClose={() => setSharingGig(null)}
                    item={sharingGig}
                    type="gig"
                />
            </div>
        </div>
    );
}
