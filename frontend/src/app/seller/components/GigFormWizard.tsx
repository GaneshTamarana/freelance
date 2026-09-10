"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Globe, Zap, Shield, Sparkles, Heart, ArrowLeft, Bell, Mail, Briefcase, Wallet,
    Info, IndianRupee, FileText, List, ImageIcon, Check, Upload, Plus, X, HelpCircle,
    ChevronLeft, ChevronRight, Star, Layers, Monitor, ChevronDown, MessageSquare, TrendingUp, ArrowRight, Eye,
    Play, GripVertical, Move, Crop, ZoomIn, ZoomOut, RotateCcw
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { freelanceApi } from "@/lib/freelance-api";
import SellerWorkspaceHeader from "@/app/seller/components/layout/SellerWorkspaceHeader";
import { CATEGORIES, MEGA_MENUS } from "@/app/_shared/constants";
import { useSession } from "next-auth/react";
import { useCreateGig, useUpdateGig } from "@/hooks/freelance/useGigs";
import CreateGigSkeleton from "../create-gig/components/CreateGigSkeleton";

const STEPS = [
    { id: 1, title: "Overview", icon: Info },
    { id: 2, title: "Pricing", icon: IndianRupee },
    { id: 3, title: "Description", icon: FileText },
    { id: 4, title: "Requirements", icon: List },
    { id: 5, title: "Gallery", icon: ImageIcon },
    { id: 6, title: "Publish", icon: Zap }
];

export interface GigFormWizardProps {
    mode: "create" | "edit";
    gigId?: string;
}

export default function GigFormWizard({ mode, gigId }: GigFormWizardProps) {
    const router = useRouter();
    const { data: session } = useSession();
    const isEdit = mode === "edit";

    const createGigMutation = useCreateGig();
    const updateGigMutation = useUpdateGig(gigId || "");

    const [isMounted, setIsMounted] = useState(false);
    const [currentStep, setCurrentStep] = useState(1);
    const [selectedPackageLevel, setSelectedPackageLevel] = useState<'basic' | 'standard' | 'premium'>('basic');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isFetchingInitialData, setIsFetchingInitialData] = useState(isEdit);

    const clearError = (key: string) => {
        setErrors(prev => {
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
        });
    };

    const [formData, setFormData] = useState({
        title: "",
        category: "",
        subCategory: "",
        tags: [] as string[],
        serviceType: "deliverable" as "deliverable" | "session",
        packages: {
            basic: { name: "Basic", description: "", deliveryDays: 3, revisions: "1", price: 45, features: [] as string[], sessionDurationMinutes: 60, sessionsCount: 1 },
            standard: { name: "Standard", description: "", deliveryDays: 2, revisions: "3", price: 95, features: [] as string[], sessionDurationMinutes: 60, sessionsCount: 3 },
            premium: { name: "Premium", description: "", deliveryDays: 1, revisions: "Unlimited", price: 195, features: [] as string[], sessionDurationMinutes: 90, sessionsCount: 5 }
        },
        description: "",
        faqs: [] as { question: string, answer: string }[],
        requirements: [] as string[],
        instructions: "",
        images: [] as string[],
        video: "",
        coverMediaType: "image" as "image" | "video",
        media: [] as Array<{ id: string; type: 'image' | 'video'; url: string }>
    });

    const [isLoading, setIsLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isUploadingVideo, setIsUploadingVideo] = useState(false);
    const [uploadVideoProgress, setUploadVideoProgress] = useState(0);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    // Load initial data for edit mode
    useEffect(() => {
        if (isEdit && gigId) {
            setIsFetchingInitialData(true);
            freelanceApi.getGig(gigId)
                .then((gigData: any) => {
                    if (gigData) {
                        const rawImages = gigData.images || [];
                        const rawVideo = gigData.videoUrl || gigData.video || "";
                        const rawCoverType = (gigData.coverMediaType === 'video' && rawVideo) ? 'video' : 'image';

                        const initialMedia: Array<{ id: string; type: 'image' | 'video'; url: string }> = [];
                        if (rawCoverType === 'video' && rawVideo) {
                            initialMedia.push({ id: `vid-${Date.now()}`, type: 'video', url: rawVideo });
                            rawImages.forEach((img: string, i: number) => {
                                initialMedia.push({ id: `img-${i}-${Date.now()}`, type: 'image', url: img });
                            });
                        } else {
                            rawImages.forEach((img: string, i: number) => {
                                initialMedia.push({ id: `img-${i}-${Date.now()}`, type: 'image', url: img });
                            });
                            if (rawVideo) {
                                initialMedia.push({ id: `vid-${Date.now()}`, type: 'video', url: rawVideo });
                            }
                        }

                        setFormData({
                            title: gigData.title || "",
                            category: gigData.category || "",
                            subCategory: gigData.subCategory || "",
                            tags: gigData.tags || [],
                            serviceType: gigData.serviceType || "deliverable",
                            packages: {
                                basic: {
                                    name: gigData.basicPackage?.name || "Basic",
                                    description: gigData.basicPackage?.description || "",
                                    deliveryDays: gigData.basicPackage?.deliveryDays || 3,
                                    revisions: String(gigData.basicPackage?.revisions ?? "1"),
                                    price: gigData.basicPackage?.price || 45,
                                    features: gigData.basicPackage?.features || [],
                                    sessionDurationMinutes: 60,
                                    sessionsCount: 1
                                },
                                standard: {
                                    name: gigData.standardPackage?.name || "Standard",
                                    description: gigData.standardPackage?.description || "",
                                    deliveryDays: gigData.standardPackage?.deliveryDays || 2,
                                    revisions: String(gigData.standardPackage?.revisions ?? "3"),
                                    price: gigData.standardPackage?.price || 95,
                                    features: gigData.standardPackage?.features || [],
                                    sessionDurationMinutes: 60,
                                    sessionsCount: 3
                                },
                                premium: {
                                    name: gigData.premiumPackage?.name || "Premium",
                                    description: gigData.premiumPackage?.description || "",
                                    deliveryDays: gigData.premiumPackage?.deliveryDays || 1,
                                    revisions: String(gigData.premiumPackage?.revisions ?? "Unlimited"),
                                    price: gigData.premiumPackage?.price || 195,
                                    features: gigData.premiumPackage?.features || [],
                                    sessionDurationMinutes: 90,
                                    sessionsCount: 5
                                }
                            },
                            description: gigData.description || "",
                            faqs: gigData.faqs || [],
                            requirements: typeof gigData.requirements === 'string'
                                ? gigData.requirements.split('\n').filter(Boolean)
                                : (Array.isArray(gigData.requirements) ? gigData.requirements : []),
                            instructions: gigData.instructions || "",
                            images: rawImages,
                            video: rawVideo,
                            coverMediaType: rawCoverType,
                            media: initialMedia
                        });
                    }
                })
                .catch((err) => {
                    toast.error("Failed to load gig for editing");
                })
                .finally(() => {
                    setIsFetchingInitialData(false);
                });
        }
    }, [isEdit, gigId]);

    if (!isMounted || isFetchingInitialData) {
        return <CreateGigSkeleton step={currentStep} />;
    }

    const updateMediaList = (newMedia: Array<{ id: string; type: 'image' | 'video'; url: string }>) => {
        const images = newMedia.filter(m => m.type === 'image').map(m => m.url);
        const video = newMedia.find(m => m.type === 'video')?.url || "";
        const coverMediaType: "image" | "video" = newMedia[0]?.type === 'video' ? 'video' : 'image';

        setFormData(prev => ({
            ...prev,
            media: newMedia,
            images,
            video,
            coverMediaType,
        }));
    };

    const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const currentMedia = formData.media || [];
        const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov|avi|mkv|ogg)$/i.test(file.name);
        const isImage = file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(file.name);

        if (!isImage && !isVideo) {
            toast.error("Please upload a valid image (PNG, JPG, WEBP) or video (MP4, WEBM, MOV).");
            e.target.value = '';
            return;
        }

        if (isVideo) {
            const hasVideoAlready = currentMedia.some(m => m.type === 'video');
            if (hasVideoAlready) {
                toast.error("Only 1 video is allowed per gig. Please remove the existing video first.");
                e.target.value = '';
                return;
            }
            if (file.size > 50 * 1024 * 1024) {
                toast.error("Video exceeds 50MB maximum size limit.");
                e.target.value = '';
                return;
            }

            setIsUploadingVideo(true);
            setUploadVideoProgress(0);
            const toastId = toast.loading("Uploading video — 0%");
            try {
                const result = await freelanceApi.uploadVideo(file, (pct) => {
                    setUploadVideoProgress(pct);
                    toast.loading(`Uploading video — ${pct}%`, { id: toastId });
                });
                const newMediaItem = { id: `vid-${Date.now()}`, type: 'video' as const, url: result.url };
                updateMediaList([...currentMedia, newMediaItem]);
                toast.success("Video added to gallery!", { id: toastId });
            } catch (error: any) {
                toast.error(error?.message || "Video upload failed. Please try again.", { id: toastId });
            } finally {
                setIsUploadingVideo(false);
                setUploadVideoProgress(0);
                e.target.value = '';
            }
        } else {
            const imageCount = currentMedia.filter(m => m.type === 'image').length;
            if (imageCount >= 3) {
                toast.error("Maximum 3 images allowed in the gallery.");
                e.target.value = '';
                return;
            }

            setIsUploading(true);
            const toastId = toast.loading("Uploading image...");
            try {
                const result = await freelanceApi.uploadImage(file);
                const newMediaItem = { id: `img-${Date.now()}`, type: 'image' as const, url: result.url };
                updateMediaList([...currentMedia, newMediaItem]);
                toast.success("Image added to gallery!", { id: toastId });
            } catch (error: any) {
                toast.error("Upload failed", { id: toastId });
            } finally {
                setIsUploading(false);
                e.target.value = '';
            }
        }
    };

    const removeMediaItem = (indexToRemove: number) => {
        const updated = (formData.media || []).filter((_, idx) => idx !== indexToRemove);
        updateMediaList(updated);
    };

    const handleDragStart = (index: number) => {
        setDraggedIndex(index);
    };

    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
    };

    const handleDrop = (targetIndex: number) => {
        if (draggedIndex === null || draggedIndex === targetIndex) {
            setDraggedIndex(null);
            return;
        }

        const items = [...(formData.media || [])];
        const [draggedItem] = items.splice(draggedIndex, 1);
        items.splice(targetIndex, 0, draggedItem);

        updateMediaList(items);
        setDraggedIndex(null);
        toast.success(targetIndex === 0 ? `Set ${draggedItem.type === 'video' ? 'video' : 'image'} as main gig cover!` : "Gallery reordered");
    };

    const makeMain = (index: number) => {
        if (index === 0) return;
        const items = [...(formData.media || [])];
        const [item] = items.splice(index, 1);
        items.unshift(item);
        updateMediaList(items);
        toast.success(`Set ${item.type === 'video' ? 'video' : 'image'} as main gig cover!`);
    };

    const renderGigPreviewCard = () => {
        const level = selectedPackageLevel;
        const pkg = (formData.packages as any)[level] || formData.packages.basic;
        const sellerName = session?.user?.name || "Alex Rivera";
        const sellerImage = session?.user?.image || null;
        const sellerInitial = (sellerName[0] || "A").toUpperCase();

        const firstMedia = formData.media?.[0];
        const isVideoMain = firstMedia ? firstMedia.type === 'video' : (formData.coverMediaType === 'video' && formData.video);

        return (
            <div className="bg-white rounded-2xl overflow-hidden border border-slate-300/70 shadow-sm group/preview">
                <div className="relative aspect-[16/9] w-full bg-gray-900 overflow-hidden">
                    {isVideoMain && formData.video ? (
                        <HoverPreviewVideo src={formData.video} />
                    ) : (
                        <>
                            <div className="absolute top-2 left-2 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 px-2 py-0.5 rounded text-overline font-bold z-10 select-none">Featured</div>
                            {(formData.images?.length ?? 0) > 0 ? (
                                <div className="w-full h-full flex items-center justify-center bg-slate-950">
                                    <img
                                        src={formData.images[0]}
                                        alt="Preview"
                                        className="w-full h-full object-contain select-none"
                                    />
                                </div>
                            ) : (
                                <div className="w-full h-full bg-gradient-to-br from-amber-200 via-orange-300 to-emerald-400 opacity-80" />
                            )}
                        </>
                    )}
                </div>
                <div className="p-3.5">
                    <div className="flex items-center gap-1.5 mb-1.5">
                        {sellerImage ? (
                            <img src={sellerImage} alt={sellerName} className="w-5 h-5 rounded-full object-cover shrink-0" />
                        ) : (
                            <div className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center text-[9px] font-bold shrink-0">
                                {sellerInitial}
                            </div>
                        )}
                        <span className="text-caption font-medium text-slate-600 dark:text-zinc-400 truncate max-w-[170px]">{sellerName}</span>
                    </div>
                    <p className="text-body-sm font-semibold text-slate-900 dark:text-zinc-100 leading-snug mb-1.5 line-clamp-2">
                        {formData.title || "I will design a minimalist brand identity for your startup"}
                    </p>
                    <div className="flex items-center gap-1 mb-3">
                        {[1, 2, 3, 4, 5].map(s => <Star key={s} size={10} className="fill-amber-400 text-amber-400" />)}
                        <span className="text-caption font-semibold font-mono tabular-nums text-slate-700 dark:text-zinc-300 ml-0.5">5.0</span>
                        <span className="text-caption text-slate-400 dark:text-zinc-500">(42)</span>
                    </div>
                    <div className="flex items-end justify-between">
                        <div>
                            <p className="text-overline font-semibold text-slate-400 dark:text-zinc-500">{level.toUpperCase()} PACK</p>
                            <p className="text-caption text-slate-400 dark:text-zinc-500">Starting at</p>
                            <p className="text-heading-h6 text-slate-900 dark:text-zinc-100 font-mono tabular-nums">₹{pkg.price || "0"}</p>
                        </div>
                        <p className="text-caption text-slate-400 dark:text-zinc-500 font-mono tabular-nums">
                            {formData.serviceType === 'session'
                                ? `${pkg.sessionsCount} session${pkg.sessionsCount !== 1 ? 's' : ''}`
                                : `${pkg.deliveryDays} day delivery`}
                        </p>
                    </div>
                </div>
            </div>
        );
    };

    const buildPackage = (pkg: typeof formData.packages.basic) => {
        const isSession = formData.serviceType === 'session';
        return {
            name: pkg.name || "Basic Package",
            description: (isSession
                ? `[Session: ${pkg.sessionDurationMinutes}min × ${pkg.sessionsCount}] ${pkg.description}`
                : pkg.description).trim() || "Package description",
            price: Number(pkg.price) || 0,
            deliveryDays: isSession
                ? Math.max(1, Math.ceil(Number(pkg.sessionDurationMinutes) / 60))
                : Math.max(1, Number(pkg.deliveryDays)),
            revisions: isSession ? "1" : (pkg.revisions || "1"),
            features: pkg.features || [],
        };
    };

    const validateStep = (step: number): boolean => {
        const newErrors: Record<string, string> = {};

        if (step === 1) {
            if (!formData.title || formData.title.trim().length < 5) {
                newErrors.title = "Gig Title is required (minimum 5 characters).";
            }
            if (!formData.category) {
                newErrors.category = "Category is required.";
            }
            if (!formData.subCategory) {
                newErrors.subCategory = "Sub-category is required.";
            }
        }
        if (step === 2) {
            const basic = formData.packages.basic;
            if (!basic.name || !basic.name.trim()) {
                newErrors.basic_name = "Package Name is required.";
            }
            if (!basic.description || !basic.description.trim()) {
                newErrors.basic_description = "Package Description is required.";
            }
            if (!basic.price || Number(basic.price) <= 0) {
                newErrors.basic_price = "Package Price must be greater than 0.";
            }
        }
        if (step === 3) {
            if (!formData.description || formData.description.trim().length < 20) {
                newErrors.description = "Gig Description is required (minimum 20 characters).";
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSaveDraft = async () => {
        const newErrors: Record<string, string> = {};
        if (!formData.title || !formData.title.trim()) {
            newErrors.title = "Gig Title is required to save a draft.";
        }
        if (!formData.category) {
            newErrors.category = "Category is required to save a draft.";
        }
        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            setCurrentStep(1);
            return;
        }

        setIsLoading(true);
        try {
            const std = formData.packages.standard;
            const prem = formData.packages.premium;
            const payload: any = {
                ...formData,
                title: formData.title.trim(),
                description: formData.description?.trim() || "Draft gig description",
                status: 'draft',
                basicPackage: buildPackage(formData.packages.basic),
                ...(std.price > 0 || std.description ? { standardPackage: buildPackage(std) } : {}),
                ...(prem.price > 0 || prem.description ? { premiumPackage: buildPackage(prem) } : {}),
                requirements: formData.requirements.filter(r => r.trim()).join('\n'),
                coverMediaType: formData.coverMediaType || (formData.media?.[0]?.type || 'image'),
                ...(formData.video ? { videoUrl: formData.video } : {}),
            };
            delete payload.packages;
            delete payload.serviceType;
            delete payload.instructions;
            delete payload.video; // local key, DB uses videoUrl
            delete payload.media; // local state


            if (isEdit && gigId) {
                await updateGigMutation.mutateAsync(payload);
            } else {
                await createGigMutation.mutateAsync(payload);
            }

            toast.success("Draft saved successfully!");
            router.push("/seller/profile?tab=services");
        } catch (err: any) {
            const errMsg = err.response?.data?.message || err.message || "Something went wrong";
            toast.error("Failed to save draft", {
                description: Array.isArray(errMsg) ? errMsg.join(", ") : String(errMsg)
            });
        } finally {
            setIsLoading(false);
        }
    };

    const nextStep = () => {
        if (!validateStep(currentStep)) return;
        setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
    };

    const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

    const handlePublish = async () => {
        for (let s = 1; s <= 3; s++) {
            if (!validateStep(s)) {
                setCurrentStep(s);
                return;
            }
        }

        setIsLoading(true);
        try {
            const std = formData.packages.standard;
            const prem = formData.packages.premium;
            const payload: any = {
                title: formData.title.trim(),
                description: formData.description.trim(),
                category: formData.category,
                subCategory: formData.subCategory,
                tags: formData.tags,
                basicPackage: buildPackage(formData.packages.basic),
                ...(std.price > 0 || std.description ? { standardPackage: buildPackage(std) } : {}),
                ...(prem.price > 0 || prem.description ? { premiumPackage: buildPackage(prem) } : {}),
                faqs: formData.faqs,
                requirements: formData.requirements.filter(r => r.trim()).join('\n'),
                images: formData.images.length > 0 ? formData.images : ["https://placehold.co/1200x800/6366f1/ffffff?text=Gig+Preview"],
                coverMediaType: formData.coverMediaType || (formData.media?.[0]?.type || 'image'),
                ...(formData.video ? { videoUrl: formData.video } : {}),
                status: 'active'
            };

            if (isEdit && gigId) {
                await updateGigMutation.mutateAsync(payload);
                toast.success("Gig updated successfully!", {
                    description: "Your changes are now live.",
                    duration: 4000,
                });
            } else {
                await createGigMutation.mutateAsync(payload);
                toast.success("Gig published successfully!", {
                    description: "Your service is now live and visible to buyers worldwide.",
                    duration: 5000,
                });
            }

            setCurrentStep(7);
        } catch (err: any) {
            const errMsg = err.response?.data?.message || err.message || "Please check all required fields.";
            toast.error(isEdit ? "Failed to update gig" : "Failed to publish gig", {
                description: Array.isArray(errMsg) ? errMsg.join(", ") : String(errMsg)
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F4F6F9] font-plus-jakarta font-sans text-slate-900 overflow-x-hidden">
            {/* ── Main Content Grid ── */}
            <main className={`max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start ${currentStep <= STEPS.length ? 'pt-6 pb-28' : 'pt-24 pb-12'}`}>

                {/* Left Column — Stepper + Step Form Card */}
                <div className="min-w-0 space-y-4">
                    {/* Stepper Breadcrumb Header */}
                    {currentStep <= STEPS.length && (
                        <div className="flex items-center justify-center overflow-x-auto hide-scrollbar py-2">
                            <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-1 overflow-x-auto hide-scrollbar">
                                {STEPS.map((step, i) => {
                                    const active = i + 1 === currentStep;
                                    const completed = i + 1 < currentStep;
                                    const isClickable = completed;

                                    return (
                                        <React.Fragment key={step.id}>
                                            <button
                                                type="button"
                                                disabled={!isClickable}
                                                onClick={() => {
                                                    if (completed) setCurrentStep(step.id);
                                                }}
                                                className={`flex items-center gap-2 transition-all shrink-0 outline-none ${isClickable ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
                                                    }`}
                                                title={step.title}
                                            >
                                                {/* Circle Indicator */}
                                                <div
                                                    className={`w-6.5 h-6.5 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold shrink-0 transition-colors ${active
                                                            ? 'bg-blue-600 text-white shadow-xs'
                                                            : completed
                                                                ? 'bg-blue-500 text-white'
                                                                : 'bg-slate-200 text-slate-500'
                                                        }`}
                                                >
                                                    {step.id}
                                                </div>

                                                {/* Step Title */}
                                                <span
                                                    className={`text-sm sm:text-base whitespace-nowrap transition-colors ${active
                                                            ? 'font-bold text-slate-900'
                                                            : completed
                                                                ? 'font-bold text-slate-800'
                                                                : 'font-semibold text-slate-400'
                                                        }`}
                                                >
                                                    {step.title}
                                                </span>
                                            </button>

                                            {/* Arrow Separator */}
                                            {i < STEPS.length - 1 && (
                                                <ChevronRight size={16} className="text-slate-400 shrink-0 mx-1 sm:mx-1.5" />
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Mobile Preview */}
                    <div className="lg:hidden mb-4">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Live Gig Preview</span>
                        </div>
                        {renderGigPreviewCard()}
                    </div>

                    {/* Form Card */}
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentStep}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.25 }}
                            className="bg-white border border-slate-300/70 rounded-md p-6 sm:p-8 shadow-sm"
                        >
                            {currentStep === 1 && <StepOverview formData={formData} setFormData={setFormData} errors={errors} clearError={clearError} />}
                            {currentStep === 2 && (
                                <StepPricing
                                    formData={formData}
                                    setFormData={setFormData}
                                    selectedPackageLevel={selectedPackageLevel}
                                    setSelectedPackageLevel={setSelectedPackageLevel}
                                    errors={errors}
                                    clearError={clearError}
                                />
                            )}
                            {currentStep === 3 && <StepDescription formData={formData} setFormData={setFormData} errors={errors} clearError={clearError} />}
                            {currentStep === 4 && <StepRequirements formData={formData} setFormData={setFormData} />}
                            {currentStep === 5 && (
                                <StepGallery
                                    formData={formData}
                                    setFormData={setFormData}
                                    updateMediaList={updateMediaList}
                                    handleMediaUpload={handleMediaUpload}
                                    removeMediaItem={removeMediaItem}
                                    handleDragStart={handleDragStart}
                                    handleDragOver={handleDragOver}
                                    handleDrop={handleDrop}
                                    makeMain={makeMain}
                                    draggedIndex={draggedIndex}
                                    isUploading={isUploading}
                                    isUploadingVideo={isUploadingVideo}
                                    uploadVideoProgress={uploadVideoProgress}
                                />
                            )}
                            {currentStep === 6 && <StepPublish formData={formData} setFormData={setFormData} setCurrentStep={setCurrentStep} isEdit={isEdit} />}
                            {currentStep === 7 && <StepSuccess isEdit={isEdit} />}
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Right Sidebar — Always aligned with top of grid / Stepper */}
                <div className="hidden lg:block space-y-4 lg:sticky lg:top-6 lg:self-start">
                    {/* Preview Card */}
                    {renderGigPreviewCard()}

                    {/* Expert Advice */}
                    <div className="bg-white border border-slate-300/70 rounded-md p-4 shadow-sm">
                        <div className="flex items-center gap-2 mb-3">
                            <Star size={14} className="fill-amber-400 text-amber-400" />
                            <h3 className="text-overline font-bold text-slate-800 dark:text-zinc-200">Expert Advice</h3>
                        </div>
                        <div className="space-y-2.5">
                            <Tip title="Be Descriptive" desc="Gig titles with 80 characters or more have 30% higher conversion." />
                            <Tip title="Use High-Res Images" desc="Buyers click on high-quality thumbnails first. Use 1600×1200px." />
                            <Tip title="Set Clear Expectations" desc="Detailed package descriptions reduce 90% of initial revision requests." />
                        </div>
                    </div>
                </div>
            </main>

            {/* ── Sticky Bottom Bar ── */}
            {currentStep <= STEPS.length && (
                <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-40 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
                    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-3 flex items-center justify-between gap-4">
                        {/* Cancel */}
                        <button
                            onClick={() => router.push("/seller/gigs")}
                            className="text-body-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors"
                        >
                            Cancel
                        </button>

                        {/* Progress dots */}
                        <div className="hidden sm:flex items-center gap-1.5">
                            {STEPS.map((_, i) => (
                                <div
                                    key={i}
                                    className={`h-1.5 rounded-full transition-all duration-300 ${i + 1 === currentStep
                                            ? 'w-5 bg-blue-600'
                                            : i + 1 < currentStep
                                                ? 'w-3 bg-emerald-500'
                                                : 'w-3 bg-slate-200'
                                        }`}
                                />
                            ))}
                        </div>

                        {/* Right actions — rounded-md matching client-side search bar curvature */}
                        <div className="flex items-center gap-2.5">
                            <button
                                disabled={isLoading}
                                onClick={handleSaveDraft}
                                className="h-10 px-5 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-md text-body-sm font-semibold transition-all disabled:opacity-50 flex items-center justify-center cursor-pointer shadow-2xs"
                            >
                                {isLoading ? "Saving..." : "Save Draft"}
                            </button>
                            <button
                                onClick={currentStep === STEPS.length ? handlePublish : nextStep}
                                disabled={isLoading}
                                className="h-10 px-5 border border-blue-600 bg-blue-600 hover:bg-blue-700 hover:border-blue-700 text-white rounded-md text-body-sm font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm shadow-blue-500/20 cursor-pointer"
                            >
                                {isLoading ? (
                                    <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        {currentStep === STEPS.length ? (isEdit ? "Save Changes →" : "Publish Gig →") : "Continue"}
                                        {currentStep !== STEPS.length && <ChevronRight size={16} />}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Shared Subcomponents ───

function HoverPreviewVideo({ src }: { src: string }) {
    const videoRef = useRef<HTMLVideoElement>(null);

    const handleMouseEnter = () => {
        if (videoRef.current) {
            videoRef.current.play().catch(() => { });
        }
    };

    const handleMouseLeave = () => {
        if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0;
        }
    };

    return (
        <video
            ref={videoRef}
            src={src}
            className="w-full h-full object-cover"
            muted
            loop
            playsInline
            preload="metadata"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        />
    );
}

function Tip({ title, desc }: { title: string; desc: string }) {
    return (
        <div>
            <p className="text-body-sm font-semibold text-slate-800 dark:text-zinc-200 leading-snug">• {title}</p>
            <p className="text-caption text-slate-500 dark:text-zinc-400 leading-relaxed pl-3">{desc}</p>
        </div>
    );
}

function FieldError({ error }: { error?: string }) {
    if (!error) return null;
    return (
        <p className="text-body-sm text-red-500 font-medium mt-1.5 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-red-500 rounded-full shrink-0" />
            {error}
        </p>
    );
}

function NativeSelect({ label, value, onChange, options, placeholder, error }: {
    label: string;
    value: string;
    onChange: (val: string) => void;
    options: { label: string; value: string }[];
    placeholder: string;
    error?: string;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [dropDirection, setDropDirection] = useState<"down" | "up">("down");
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const toggleDropdown = () => {
        if (!isOpen && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            if (spaceBelow < 250 && rect.top > 250) {
                setDropDirection("up");
            } else {
                setDropDirection("down");
            }
        }
        setIsOpen(!isOpen);
    };

    const selectedOption = options.find(o => o.value === value);

    return (
        <div className="space-y-1.5 w-full">
            <label className="text-body-reg font-semibold text-slate-800 dark:text-zinc-200">{label}</label>
            <div className="relative w-full" ref={containerRef}>
                <button
                    type="button"
                    onClick={toggleDropdown}
                    className={`w-full h-10 px-3.5 dark:bg-zinc-950 border rounded-[9px] text-sm font-medium outline-none cursor-pointer flex items-center justify-between transition-all hover:border-slate-300 dark:hover:border-zinc-700 ${error ? 'border-red-500 focus:border-red-500 text-red-900' : 'border-slate-200 dark:border-zinc-800'
                        }`}
                >
                    <span className={`truncate ${value ? 'text-slate-700 dark:text-zinc-200' : 'text-slate-400'}`}>
                        {selectedOption ? selectedOption.label : (placeholder || "Select...")}
                    </span>
                    <ChevronDown size={15} className={`text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>

                {isOpen && (
                    <div className={`absolute z-50 w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg shadow-lg overflow-hidden ${dropDirection === "up" ? "bottom-full mb-1" : "mt-1"}`}>
                        <div className="max-h-60 overflow-y-auto custom-scrollbar py-1">
                            {options.map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                        onChange(opt.value);
                                        setIsOpen(false);
                                    }}
                                    className={`w-full text-left px-3.5 py-2 text-sm transition-colors ${value === opt.value
                                            ? "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold"
                                            : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                                        }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
            <FieldError error={error} />
        </div>
    );
}

const SERVICE_TYPE_OPTIONS = [
    {
        value: "deliverable",
        label: "Deliverable",
        icon: "📦",
        desc: "Fixed-scope work with file delivery — design, code, writing, etc."
    },
    {
        value: "session",
        label: "Live Session",
        icon: "🎥",
        desc: "1-on-1 video sessions — tutoring, consultation, coaching, classes"
    }
] as const;

function StepOverview({ formData, setFormData, errors, clearError }: any) {
    const subCategories = formData.category && (MEGA_MENUS as any)[formData.category]
        ? (MEGA_MENUS as any)[formData.category]
            .flatMap((col: any) => col.flatMap((section: any) => section.items))
            .map((item: string) => item.split('|')[0])
        : [];

    const [tagInput, setTagInput] = useState("");

    const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const val = tagInput.trim().replace(/[^a-zA-Z0-9]/g, '');
            if (val && formData.tags.length < 5 && !formData.tags.includes(val)) {
                setFormData({ ...formData, tags: [...formData.tags, val] });
                setTagInput("");
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl sm:text-[22px] font-bold tracking-tight text-slate-900 dark:text-zinc-100">Gig Overview</h2>
                <div className="flex items-baseline font-mono tabular-nums select-none shrink-0">
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-zinc-100">1</span>
                    <span className="text-sm font-semibold text-slate-400 dark:text-zinc-500">/6</span>
                </div>
            </div>

            <div>
                <label className="block text-body-reg font-semibold text-slate-800 dark:text-zinc-200 mb-1">Gig Title</label>
                <p className="text-body-sm text-slate-500 dark:text-zinc-400 mb-2.5">Your title is your storefront — include the most important keywords</p>
                <input
                    type="text"
                    maxLength={80}
                    placeholder="design a minimalist brand identity for your startup"
                    className={`w-full h-11 px-4 rounded-md border bg-white text-body-reg text-slate-800 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none transition-colors ${errors?.title ? 'border-red-500 focus:border-red-500' : 'border-slate-300/70 focus:border-blue-400'
                        }`}
                    value={formData.title}
                    onChange={(e) => {
                        setFormData({ ...formData, title: e.target.value });
                        clearError?.('title');
                    }}
                />
                <div className="flex items-center justify-between">
                    <FieldError error={errors?.title} />
                    <p className="text-right text-body-sm text-slate-400 dark:text-zinc-500 mt-1.5 font-mono tabular-nums ml-auto">{formData.title.length} / 80</p>
                </div>
            </div>


            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <NativeSelect
                    label="Category"
                    value={formData.category}
                    onChange={(val) => {
                        setFormData({ ...formData, category: val, subCategory: "" });
                        clearError?.('category');
                    }}
                    options={CATEGORIES.map(cat => ({ label: cat, value: cat }))}
                    placeholder="Select a category"
                    error={errors?.category}
                />
                <NativeSelect
                    label="Sub-Category"
                    value={formData.subCategory}
                    onChange={(val) => {
                        setFormData({ ...formData, subCategory: val });
                        clearError?.('subCategory');
                    }}
                    options={subCategories.map((sub: string) => ({ label: sub, value: sub }))}
                    placeholder={formData.category ? "Select sub-category" : "Please select category first"}
                    error={errors?.subCategory}
                />
            </div>

            <div>
                <label className="block text-body-reg font-semibold text-slate-800 dark:text-zinc-200 mb-1">Search Tags</label>
                <p className="text-body-sm text-slate-500 dark:text-zinc-400 mb-2.5">Add up to 5 tags. Press Enter to add. Letters and numbers only.</p>
                <div className="w-full min-h-11 px-3.5 py-2.5 rounded-md border border-slate-300/70 bg-white focus-within:border-blue-400 transition-colors flex flex-wrap gap-2 items-center">
                    {formData.tags.map((tag: string) => (
                        <span key={tag} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-md text-body-sm font-medium break-all">
                            #{tag}
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, tags: formData.tags.filter((t: string) => t !== tag) })}
                                className="text-slate-400 hover:text-slate-700 transition-colors"
                            >
                                <X size={12} />
                            </button>
                        </span>
                    ))}
                    <input
                        type="text"
                        placeholder={formData.tags.length < 5 ? "#yourtaghere" : ""}
                        className="flex-1 min-w-[140px] outline-none text-body-sm text-slate-700 dark:text-zinc-200 placeholder-slate-400 dark:placeholder-zinc-500 bg-transparent"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleAddTag}
                        disabled={formData.tags.length >= 5}
                    />
                </div>
                <p className="text-body-sm text-slate-400 dark:text-zinc-500 mt-1.5 font-mono tabular-nums">{formData.tags.length} / 5 tags</p>
            </div>
        </div>
    );
}

const SESSION_DURATIONS = [
    { label: "30 minutes", value: 30 },
    { label: "45 minutes", value: 45 },
    { label: "60 minutes (1 hr)", value: 60 },
    { label: "90 minutes (1.5 hr)", value: 90 },
    { label: "120 minutes (2 hr)", value: 120 },
];

const PACKAGE_STYLES = {
    basic: {
        label: "BASIC PACK",
        labelColor: "text-slate-600 dark:text-zinc-400",
        bg: "bg-white",
        border: "border-slate-300/80 dark:border-zinc-700",
    },
    standard: {
        label: "STANDARD PACK",
        labelColor: "text-blue-600 dark:text-blue-400",
        bg: "bg-blue-50/40",
        border: "border-blue-200/80 dark:border-blue-800/60",
    },
    premium: {
        label: "PREMIUM PACK",
        labelColor: "text-purple-600 dark:text-purple-400",
        bg: "bg-purple-50/40",
        border: "border-purple-200/80 dark:border-purple-800/60",
    },
};

function DeliveryStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
    return (
        <div className="flex items-center gap-3">
            <button
                type="button"
                onClick={() => onChange(Math.max(1, value - 1))}
                className="w-6 h-6 rounded border border-slate-300 flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors text-sm font-bold"
            >
                −
            </button>
            <span className="w-8 text-center text-body-sm font-bold text-slate-800">{value}</span>
            <button
                type="button"
                onClick={() => onChange(value + 1)}
                className="w-6 h-6 rounded border border-slate-300 flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors text-sm font-bold"
            >
                +
            </button>
        </div>
    );
}

function StepPricing({ formData, setFormData, selectedPackageLevel, setSelectedPackageLevel, errors, clearError }: any) {
    const isSession = formData.serviceType === 'session';

    const [featureInputs, setFeatureInputs] = useState<Record<string, string>>({
        basic: "",
        standard: "",
        premium: ""
    });

    const PRESET_FEATURES = [
        "Source Files",
        "Responsive Layout",
        "Commercial Use",
        "High Resolution",
        "Vector Graphics",
        "Priority Support"
    ];

    const togglePresetFeature = (level: 'basic' | 'standard' | 'premium', feature: string) => {
        const currentFeatures: string[] = (formData.packages as any)[level].features || [];
        const isPresent = currentFeatures.includes(feature);
        const updated = isPresent
            ? currentFeatures.filter(f => f !== feature)
            : [...currentFeatures, feature];
        updatePkg(level, 'features', updated);
    };

    const addCustomFeature = (level: 'basic' | 'standard' | 'premium') => {
        const inputVal = (featureInputs[level] || "").trim();
        if (!inputVal) return;
        const currentFeatures: string[] = (formData.packages as any)[level].features || [];
        if (currentFeatures.includes(inputVal)) {
            toast.info("Feature item already added");
            return;
        }
        updatePkg(level, 'features', [...currentFeatures, inputVal]);
        setFeatureInputs(prev => ({ ...prev, [level]: "" }));
    };

    const removeFeature = (level: 'basic' | 'standard' | 'premium', index: number) => {
        const currentFeatures: string[] = (formData.packages as any)[level].features || [];
        const updated = currentFeatures.filter((_, idx) => idx !== index);
        updatePkg(level, 'features', updated);
    };

    const updatePkg = (level: string, field: string, value: any) => {
        setFormData({
            ...formData,
            packages: {
                ...formData.packages,
                [level]: { ...(formData.packages as any)[level], [field]: value }
            }
        });
        if (level === 'basic') {
            clearError?.(`basic_${field}`);
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl sm:text-[22px] font-bold tracking-tight text-slate-900 dark:text-zinc-100">Scope &amp; Pricing</h2>
                <div className="flex items-baseline font-mono tabular-nums select-none shrink-0">
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-zinc-100">2</span>
                    <span className="text-sm font-semibold text-slate-400 dark:text-zinc-500">/6</span>
                </div>
            </div>

            <div>
                <h3 className="text-body-reg font-semibold text-slate-800 dark:text-zinc-200 mb-0.5">Scope &amp; Pricing</h3>
                <p className="text-body-sm text-slate-500 dark:text-zinc-400">Create up to 3 tiers. Standard and Premium are optional.</p>
            </div>

            {isSession && (
                <div className="flex items-center gap-2.5 p-3 bg-indigo-50 border border-indigo-100 rounded-xl">
                    <span className="text-base">🎥</span>
                    <p className="text-[11px] font-medium text-indigo-700">Live Session pricing — no file delivery.</p>
                </div>
            )}

            <div className="md:hidden flex rounded-md border border-slate-200 overflow-hidden">
                {(['basic', 'standard', 'premium'] as const).map(level => (
                    <button
                        key={level}
                        type="button"
                        onClick={() => setSelectedPackageLevel(level)}
                        className={`flex-1 py-2 text-body-sm font-semibold capitalize transition-colors ${selectedPackageLevel === level
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-500 hover:bg-slate-50'
                            }`}
                    >
                        {level}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(['basic', 'standard', 'premium'] as const).map((level) => {
                    const pkg = (formData.packages as any)[level];
                    const style = PACKAGE_STYLES[level];
                    const isVisible = level === selectedPackageLevel;
                    return (
                        <div
                            key={level}
                            className={`rounded-md border p-4 space-y-3 ${style.bg} ${style.border} ${isVisible ? 'block' : 'hidden md:block'}`}
                        >
                            <p className={`text-caption font-bold uppercase tracking-wider ${style.labelColor}`}>{style.label}</p>

                            <div>
                                <input
                                    type="text"
                                    placeholder="Package Name"
                                    readOnly
                                    className={`w-full h-10 px-3 rounded-md border bg-slate-50 text-body-sm font-semibold text-slate-800 placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none cursor-not-allowed transition-colors ${level === 'basic' && errors?.basic_name ? 'border-red-500 focus:border-red-500' : 'border-slate-300/70 focus:border-blue-400'
                                        }`}
                                    value={pkg.name || level.charAt(0).toUpperCase() + level.slice(1)}
                                />
                                {level === 'basic' && <FieldError error={errors?.basic_name} />}
                            </div>

                            <div>
                                <textarea
                                    rows={3}
                                    placeholder={isSession ? "Describe what's included in this session package..." : "Describe the details of your offering in this package..."}
                                    className={`w-full px-3 py-2 rounded-md border bg-white text-body-sm text-slate-700 placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none transition-colors resize-none leading-relaxed ${level === 'basic' && errors?.basic_description ? 'border-red-500 focus:border-red-500' : 'border-slate-300/70 focus:border-blue-400'
                                        }`}
                                    value={pkg.description}
                                    onChange={(e) => updatePkg(level, 'description', e.target.value)}
                                />
                                {level === 'basic' && <FieldError error={errors?.basic_description} />}
                            </div>

                            <div className="space-y-3 pt-1 border-t border-slate-100">
                                {isSession ? (
                                    <>
                                        <div>
                                            <p className="text-caption font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Session Duration</p>
                                            <select
                                                className="w-full h-9 px-2.5 rounded-md border border-slate-300/70 bg-white text-body-sm text-slate-700 focus:outline-none focus:border-blue-400"
                                                value={pkg.sessionDurationMinutes}
                                                onChange={(e) => updatePkg(level, 'sessionDurationMinutes', Number(e.target.value))}
                                            >
                                                {SESSION_DURATIONS.map(d => (
                                                    <option key={d.value} value={d.value}>{d.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <p className="text-caption font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Sessions Included</p>
                                            <input
                                                type="number" min={1} max={20}
                                                className="w-full h-9 px-3 rounded-md border border-slate-300/70 bg-white text-body-sm text-slate-800 focus:outline-none focus:border-blue-400"
                                                value={pkg.sessionsCount}
                                                onChange={(e) => updatePkg(level, 'sessionsCount', Number(e.target.value))}
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div>
                                            <p className="text-caption font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Delivery (Days)</p>
                                            <DeliveryStepper
                                                value={pkg.deliveryDays}
                                                onChange={(v) => updatePkg(level, 'deliveryDays', v)}
                                            />
                                        </div>
                                        <div>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <p className="text-caption font-semibold text-slate-500 uppercase tracking-wider">Revisions</p>
                                                {level === 'premium' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => updatePkg('premium', 'revisions', 'Unlimited')}
                                                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                                                            pkg.revisions === 'Unlimited'
                                                                ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                                                                : 'text-slate-400 hover:text-purple-600'
                                                        }`}
                                                        title="Quick set to Unlimited"
                                                    >
                                                        Unlimited
                                                    </button>
                                                )}
                                            </div>
                                            <input
                                                type="text"
                                                placeholder={level === 'basic' ? "Max 50" : level === 'standard' ? "Max 100" : "e.g. 5 or Unlimited"}
                                                className="w-full h-9 px-3 rounded-md border border-slate-300/70 bg-white text-body-sm text-slate-800 placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-blue-400 transition-colors"
                                                value={pkg.revisions}
                                                onChange={(e) => {
                                                    let val = e.target.value;
                                                    if (level === 'basic' || level === 'standard') {
                                                        val = val.replace(/\D/g, '');
                                                        if (level === 'basic' && Number(val) > 50) val = '50';
                                                        if (level === 'standard' && Number(val) > 100) val = '100';
                                                        updatePkg(level, 'revisions', val);
                                                    } else if (level === 'premium') {
                                                        const trimmed = val.trim();
                                                        if (trimmed === '') {
                                                            updatePkg(level, 'revisions', '');
                                                            return;
                                                        }
                                                        // 1. Only allow numbers (1, 2, 3...)
                                                        if (/^\d+$/.test(trimmed)) {
                                                            updatePkg(level, 'revisions', trimmed);
                                                            return;
                                                        }
                                                        // 2. Only allow alphabets for the text "Unlimited" (no other words)
                                                        const target = "Unlimited";
                                                        if (/^[a-zA-Z]+$/.test(trimmed) && target.toLowerCase().startsWith(trimmed.toLowerCase())) {
                                                            const formatted = target.slice(0, trimmed.length);
                                                            updatePkg(level, 'revisions', formatted);
                                                            return;
                                                        }
                                                        // Disallow any other words or mixed characters
                                                    }
                                                }}
                                                onBlur={() => {
                                                    if (level === 'premium') {
                                                        const current = String(pkg.revisions || '').trim();
                                                        if (current && !/^\d+$/.test(current)) {
                                                            if ("Unlimited".toLowerCase().startsWith(current.toLowerCase())) {
                                                                updatePkg(level, 'revisions', 'Unlimited');
                                                            }
                                                        }
                                                    }
                                                }}
                                            />
                                        </div>

                                        {/* Included Features & Deliverables Section */}
                                        <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
                                            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Included Features</p>

                                            {/* Feature items list */}
                                            {(pkg.features && pkg.features.length > 0) && (
                                                <div className="space-y-2 max-h-44 overflow-y-auto pr-0.5">
                                                    {pkg.features.map((feat: string, fIdx: number) => (
                                                        <div key={fIdx} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-semibold text-slate-800 dark:text-zinc-100 shadow-2xs">
                                                            <div className="flex items-center gap-2 truncate">
                                                                <Check size={14} strokeWidth={3} className="text-emerald-500 shrink-0" />
                                                                <span className="truncate">{feat}</span>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => removeFeature(level, fIdx)}
                                                                className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1 shrink-0"
                                                            >
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Preset Toggles */}
                                            <div className="flex flex-wrap gap-1.5 pt-1">
                                                {PRESET_FEATURES.map(preset => {
                                                    const isAdded = (pkg.features || []).includes(preset);
                                                    return (
                                                        <button
                                                            key={preset}
                                                            type="button"
                                                            onClick={() => togglePresetFeature(level, preset)}
                                                            className={`text-xs font-semibold px-2.5 py-1 rounded-md transition-all border ${isAdded
                                                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                                                                    : 'bg-slate-50 dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300'
                                                                }`}
                                                        >
                                                            {isAdded ? '✓ ' : '+ '}{preset}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {/* Custom Input */}
                                            <div className="flex items-center gap-2 pt-1">
                                                <input
                                                    type="text"
                                                    placeholder="Add custom item..."
                                                    className="flex-1 h-9 px-3 rounded-md border border-slate-300/70 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm text-slate-800 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-blue-400"
                                                    value={featureInputs[level] || ''}
                                                    onChange={(e) => setFeatureInputs(prev => ({ ...prev, [level]: e.target.value }))}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            addCustomFeature(level);
                                                        }
                                                    }}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => addCustomFeature(level)}
                                                    className="h-9 px-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs sm:text-sm font-bold transition-all shrink-0 cursor-pointer"
                                                >
                                                    Add
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                )}
                                <div>
                                    <p className="text-caption font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Price (₹)</p>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-body-reg text-slate-400 font-semibold">₹</span>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            placeholder="Price"
                                            className={`w-full h-9 pl-7 pr-3 rounded-md border bg-white text-body-reg font-semibold text-slate-800 font-mono tabular-nums placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none transition-colors ${level === 'basic' && errors?.basic_price ? 'border-red-500 focus:border-red-500' : 'border-slate-300/70 focus:border-blue-400'
                                                }`}
                                            value={pkg.price === 0 ? "" : pkg.price}
                                            onChange={(e) => {
                                                const valStr = e.target.value.replace(/[^0-9]/g, '');
                                                let val = valStr === "" ? 0 : Number(valStr);
                                                if (val > 100000) val = 100000;
                                                updatePkg(level, 'price', val);
                                            }}
                                        />
                                    </div>
                                    {level === 'basic' && <FieldError error={errors?.basic_price} />}
                                    {isSession && pkg.price > 0 && pkg.sessionsCount > 0 && (
                                        <p className="text-body-sm text-slate-400 dark:text-zinc-500 mt-1 font-mono tabular-nums">
                                            ≈ ₹{Math.round(pkg.price / pkg.sessionsCount).toLocaleString()} per session
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function StepDescription({ formData, setFormData, errors, clearError }: any) {
    const [isFaqModalOpen, setIsFaqModalOpen] = useState(false);
    const [newQuestion, setNewQuestion] = useState("");
    const [newAnswer, setNewAnswer] = useState("");

    const handleAddFaq = () => {
        if (newQuestion.trim() && newAnswer.trim()) {
            setFormData({
                ...formData,
                faqs: [...formData.faqs, { question: newQuestion.trim(), answer: newAnswer.trim() }]
            });
            setNewQuestion("");
            setNewAnswer("");
            setIsFaqModalOpen(false);
        } else {
            toast.error("Please fill in both question and answer");
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl sm:text-[22px] font-bold tracking-tight text-slate-900 dark:text-zinc-100">Description &amp; FAQ</h2>
                <div className="flex items-baseline font-mono tabular-nums select-none shrink-0">
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-zinc-100">3</span>
                    <span className="text-sm font-semibold text-slate-400 dark:text-zinc-500">/6</span>
                </div>
            </div>

            <div>
                <label className="block text-body-reg font-semibold text-slate-800 dark:text-zinc-200 mb-1">Gig Description</label>
                <p className="text-body-sm text-slate-500 dark:text-zinc-400 mb-2.5">Describe your service in detail. Minimum 120 characters. Be specific about what you deliver.</p>
                <textarea
                    rows={10}
                    placeholder="Tell buyers what your gig includes, your experience, and what makes you stand out..."
                    className={`w-full px-4 py-3 bg-white border rounded-md text-body-reg text-slate-700 dark:text-zinc-200 placeholder-slate-400 dark:placeholder-zinc-500 leading-relaxed focus:outline-none transition-colors resize-none ${errors?.description ? 'border-red-500 focus:border-red-500' : 'border-slate-300/70 focus:border-blue-400'
                        }`}
                    value={formData.description}
                    onChange={(e) => {
                        setFormData({ ...formData, description: e.target.value });
                        clearError?.('description');
                    }}
                />
                <div className="flex items-center justify-between">
                    <FieldError error={errors?.description} />
                    <p className="text-right text-body-sm text-slate-400 dark:text-zinc-500 mt-1.5 font-mono tabular-nums ml-auto">{formData.description.length} characters</p>
                </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-zinc-800">
                <div className="flex items-center justify-between mb-1.5">
                    <h3 className="text-body-reg font-semibold text-slate-800 dark:text-zinc-200">Frequently Asked Questions</h3>
                    <button
                        type="button"
                        className="flex items-center gap-1 text-blue-600 text-body-sm font-medium hover:underline"
                        onClick={() => setIsFaqModalOpen(true)}
                    >
                        <Plus size={14} /> Add FAQ
                    </button>
                </div>
                <p className="text-body-sm text-slate-500 dark:text-zinc-400 mb-3">Optional. Help buyers understand your service better.</p>
                <div className="space-y-2.5">
                    {formData.faqs.map((faq: any, idx: number) => (
                        <div key={idx} className="bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md p-4 relative group">
                            <p className="text-body-reg font-semibold text-slate-800 dark:text-zinc-200 mb-1 break-all">Q: {faq.question}</p>
                            <p className="text-body-sm text-slate-600 dark:text-zinc-400 break-all">A: {faq.answer}</p>
                            <button
                                type="button"
                                className="absolute top-3 right-3 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => setFormData({ ...formData, faqs: formData.faqs.filter((_: any, i: number) => i !== idx) })}
                            >
                                <X size={14} />
                            </button>
                        </div>
                    ))}
                    {formData.faqs.length === 0 && (
                        <p className="text-body-sm text-center text-slate-400 dark:text-zinc-500 py-4">No FAQs added yet.</p>
                    )}
                </div>
            </div>

            <AnimatePresence>
                {isFaqModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsFaqModalOpen(false)}
                            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.92, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.92, y: 12 }}
                            className="relative w-full max-w-md bg-white rounded-md shadow-2xl p-6"
                        >
                            <div className="flex justify-between items-start mb-5">
                                <div>
                                    <h3 className="text-heading-h6 text-slate-900 dark:text-zinc-100">Add FAQ</h3>
                                    <p className="text-caption text-slate-400 dark:text-zinc-500 mt-0.5">Add a common question buyers ask</p>
                                </div>
                                <button type="button" onClick={() => setIsFaqModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-700">
                                    <X size={15} />
                                </button>
                            </div>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Question</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Do you provide source files?"
                                        className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-md text-[12px] placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-blue-400 transition-colors"
                                        value={newQuestion}
                                        onChange={(e) => setNewQuestion(e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Answer</label>
                                    <textarea
                                        rows={3}
                                        placeholder="Explain the answer in detail..."
                                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-md text-[12px] placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-blue-400 transition-colors resize-none"
                                        value={newAnswer}
                                        onChange={(e) => setNewAnswer(e.target.value)}
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={handleAddFaq}
                                    className="w-full h-10 bg-slate-900 text-white rounded-md text-[12px] font-semibold hover:bg-blue-600 transition-colors"
                                >
                                    Add FAQ
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

function StepRequirements({ formData, setFormData }: any) {
    const requirements: string[] = formData.requirements.length > 0 ? formData.requirements : [""];

    const updateRequirement = (idx: number, val: string) => {
        const updated = [...requirements];
        updated[idx] = val;
        setFormData({ ...formData, requirements: updated });
    };

    const addRequirement = () => {
        if (requirements.length < 10) {
            setFormData({ ...formData, requirements: [...requirements, ""] });
        }
    };

    const removeRequirement = (idx: number) => {
        const updated = requirements.filter((_, i) => i !== idx);
        setFormData({ ...formData, requirements: updated.length > 0 ? updated : [""] });
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, idx: number) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (requirements[idx].trim() !== "") {
                if (idx === requirements.length - 1 && requirements.length < 10) {
                    addRequirement();
                    setTimeout(() => {
                        document.getElementById(`req-input-${idx + 1}`)?.focus();
                    }, 50);
                } else if (idx < requirements.length - 1) {
                    document.getElementById(`req-input-${idx + 1}`)?.focus();
                }
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl sm:text-[22px] font-bold tracking-tight text-slate-900 dark:text-zinc-100">Buyer Requirements</h2>
                <div className="flex items-baseline font-mono tabular-nums select-none shrink-0">
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-zinc-100">4</span>
                    <span className="text-sm font-semibold text-slate-400 dark:text-zinc-500">/6</span>
                </div>
            </div>

            <div>
                <h3 className="text-body-reg font-semibold text-slate-800 dark:text-zinc-200 mb-0.5">Buyer Requirements</h3>
                <p className="text-body-sm text-slate-500 dark:text-zinc-400 mb-3">What do you need from your buyer to get started? Be clear and specific.</p>
                <div className="space-y-2.5">
                    {requirements.map((req: string, idx: number) => (
                        <div key={idx} className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-body-sm font-semibold font-mono tabular-nums text-slate-600 dark:text-zinc-300 shrink-0">
                                {idx + 1}
                            </div>
                            <input
                                id={`req-input-${idx}`}
                                type="text"
                                placeholder="e.g. Your brand colors and logo files"
                                className="flex-1 h-11 px-3.5 rounded-md border border-slate-300/70 bg-white text-body-reg text-slate-800 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-blue-400 transition-colors"
                                value={req}
                                onChange={(e) => updateRequirement(idx, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(e, idx)}
                            />
                            {requirements.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => removeRequirement(idx)}
                                    className="text-slate-300 hover:text-rose-400 transition-colors"
                                >
                                    <X size={16} />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
                {requirements.length < 10 && (
                    <button
                        type="button"
                        onClick={addRequirement}
                        className="flex items-center gap-1 mt-3 text-blue-600 text-body-sm font-semibold hover:underline"
                    >
                        <Plus size={14} /> Add requirement
                    </button>
                )}
            </div>

            <div>
                <label className="block text-body-sm font-semibold text-slate-800 dark:text-zinc-200 mb-0.5">
                    Instructions for Buyers <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <textarea
                    rows={5}
                    placeholder="Describe in detail what information or files you need from buyers before you begin working..."
                    className="w-full px-4 py-3 bg-white border border-slate-300/70 rounded-md text-body-sm text-slate-700 placeholder-slate-400 dark:placeholder-zinc-500 leading-relaxed focus:outline-none focus:border-blue-400 transition-colors resize-none"
                    value={formData.instructions}
                    onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                />
            </div>
        </div>
    );
}

function StepGallery({
    formData,
    setFormData,
    updateMediaList,
    handleMediaUpload,
    removeMediaItem,
    handleDragStart,
    handleDragOver,
    handleDrop,
    makeMain,
    draggedIndex,
    isUploading,
    isUploadingVideo,
    uploadVideoProgress
}: any) {
    const mediaList: Array<{ id: string; type: 'image' | 'video'; url: string }> = formData.media || [];
    const imageCount = mediaList.filter(m => m.type === 'image').length;
    const hasVideo = mediaList.some(m => m.type === 'video');
    const isFull = mediaList.length >= 4 || (imageCount >= 3 && hasVideo);
    const isBusy = isUploading || isUploadingVideo;

    const [cropItem, setCropItem] = useState<{ index: number; url: string } | null>(null);

    const handleCropComplete = (newUrl: string) => {
        if (!cropItem) return;
        const updated = [...mediaList];
        updated[cropItem.index] = { ...updated[cropItem.index], url: newUrl };
        if (updateMediaList) {
            updateMediaList(updated);
        } else {
            const images = updated.filter(m => m.type === 'image').map(m => m.url);
            const video = updated.find(m => m.type === 'video')?.url || "";
            const coverMediaType: "image" | "video" = updated[0]?.type === 'video' ? 'video' : 'image';
            setFormData((prev: any) => ({
                ...prev,
                media: updated,
                images,
                video,
                coverMediaType,
            }));
        }
        setCropItem(null);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl sm:text-[22px] font-bold tracking-tight text-slate-900 dark:text-zinc-100">Gallery &amp; Media</h2>
                    <p className="text-body-sm text-slate-500 dark:text-zinc-400 mt-0.5">
                        Upload up to 3 images and 1 video in 16:9 ratio. Drag to reorder — the first item will be your main gig cover.
                    </p>
                </div>
                <div className="flex items-baseline font-mono tabular-nums select-none shrink-0">
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-zinc-100">5</span>
                    <span className="text-sm font-semibold text-slate-400 dark:text-zinc-500">/6</span>
                </div>
            </div>

            <div>
                {/* Media Counter & Instructions */}
                <div className="flex items-center justify-between mb-3">
                    <label className="block text-body-reg font-semibold text-slate-800 dark:text-zinc-200">
                        Gig Media ({mediaList.length}/4)
                    </label>
                    <span className="text-caption font-medium text-slate-500 dark:text-zinc-400">
                        {imageCount}/3 Images • {hasVideo ? '1/1 Video' : '0/1 Video'}
                    </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {/* Render existing media items with drag & drop */}
                    {mediaList.map((item, idx: number) => {
                        const isMain = idx === 0;
                        const isBeingDragged = draggedIndex === idx;

                        return (
                            <div
                                key={item.id || `${item.type}-${idx}`}
                                draggable
                                onDragStart={() => handleDragStart(idx)}
                                onDragOver={(e) => handleDragOver(e, idx)}
                                onDrop={() => handleDrop(idx)}
                                className={`aspect-[16/9] bg-slate-900 rounded-lg relative overflow-hidden shadow-sm group transition-all cursor-grab active:cursor-grabbing select-none ${isMain
                                        ? 'ring-2 ring-blue-600'
                                        : 'ring-1 ring-slate-200 dark:ring-zinc-800 hover:ring-slate-400'
                                    } ${isBeingDragged ? 'opacity-90 scale-[0.99] ring-2 ring-blue-500' : 'opacity-100'}`}
                            >
                                {/* Media Content — exact 16:9 full card coverage without gaps */}
                                {item.type === 'video' ? (
                                    <div className="w-full h-full relative flex items-center justify-center bg-black">
                                        <video src={item.url} className="w-full h-full object-cover" muted playsInline />
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 pointer-events-none">
                                            <div className="w-9 h-9 rounded-full bg-blue-600/90 text-white flex items-center justify-center shadow-lg">
                                                <Play size={14} className="fill-white ml-0.5" />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden">
                                        <img
                                            src={item.url}
                                            alt={`Media ${idx + 1}`}
                                            className="w-full h-full object-cover select-none"
                                        />
                                    </div>
                                )}

                                {/* Top Badges Row (always visible) */}
                                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10 pointer-events-none">
                                    {isMain && (
                                        <span className="bg-blue-600 text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shadow-sm flex items-center gap-1 select-none">
                                            ★ Main Cover
                                        </span>
                                    )}
                                    {item.type === 'video' && (
                                        <span className="bg-black/75 backdrop-blur-xs text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shadow-sm flex items-center gap-1 select-none">
                                            <Play size={8} className="fill-white" /> Video
                                        </span>
                                    )}
                                </div>

                                {/* Hover Overlay with Actions — clear view with gentle top/bottom button shading */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2.5 z-20 pointer-events-none">
                                    {/* Top Right: Crop (for images) and Delete */}
                                    <div className="flex items-center justify-end gap-1.5 pointer-events-auto">
                                        {item.type === 'image' && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setCropItem({ index: idx, url: item.url });
                                                }}
                                                className="h-7 px-2.5 bg-white/95 hover:bg-white text-slate-800 hover:text-blue-600 rounded-md flex items-center gap-1 text-xs font-bold shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                                                title="Crop to 16:9"
                                            >
                                                <Crop size={12} className="text-blue-600" />
                                                <span>Crop</span>
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeMediaItem(idx);
                                            }}
                                            className="w-7 h-7 bg-white/95 hover:bg-white text-red-600 rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all cursor-pointer"
                                            title="Delete media"
                                            aria-label="Delete media"
                                        >
                                            <X size={14} strokeWidth={2.5} />
                                        </button>
                                    </div>

                                    {/* Bottom Row: Set as Main on left, Drag handle on right */}
                                    <div className="flex items-center justify-between gap-2 pointer-events-auto">
                                        {!isMain ? (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    makeMain(idx);
                                                }}
                                                className="px-2.5 py-1 bg-white/95 hover:bg-white text-slate-800 text-xs font-bold rounded-md shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                                            >
                                                Set as Main
                                            </button>
                                        ) : (
                                            <span />
                                        )}

                                        <div className="flex items-center gap-1 bg-black/60 backdrop-blur-xs text-white text-[10px] font-semibold px-2 py-1 rounded select-none">
                                            <GripVertical size={12} className="text-white/80" />
                                            <span>Drag to move</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {/* Unified Upload Dropzone Card — 16:9 ratio */}
                    {!isFull && (
                        <div className="relative">
                            <input
                                type="file"
                                id="gig-media-upload-unified"
                                className="hidden"
                                accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,video/mp4,video/webm,video/quicktime,video/x-msvideo,video/x-matroska,video/ogg"
                                onChange={handleMediaUpload}
                                disabled={isBusy}
                            />
                            <label
                                htmlFor="gig-media-upload-unified"
                                className={`aspect-[16/9] bg-slate-50 dark:bg-zinc-900 border-2 border-dashed border-slate-300 dark:border-zinc-700 rounded-lg flex flex-col items-center justify-center p-4 text-center group hover:bg-white dark:hover:bg-zinc-800 hover:border-blue-500 transition-colors cursor-pointer ${isBusy ? 'opacity-50 cursor-not-allowed' : ''
                                    }`}
                            >
                                {isBusy ? (
                                    <div className="flex flex-col items-center gap-2 w-full">
                                        <div className="w-7 h-7 border-2 border-blue-600/20 border-t-blue-600 rounded-full animate-spin" />
                                        <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                                            {isUploadingVideo
                                                ? `Uploading video (${uploadVideoProgress}%)`
                                                : "Uploading image..."}
                                        </span>
                                        {isUploadingVideo && uploadVideoProgress > 0 && (
                                            <div className="w-36 h-1 bg-slate-200 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-blue-600 rounded-full transition-all duration-200"
                                                    style={{ width: `${uploadVideoProgress}%` }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center mb-2 group-hover:scale-110 group-hover:bg-blue-100 transition-all">
                                            <Plus size={20} />
                                        </div>
                                        <span className="text-body-sm font-bold text-slate-800 dark:text-zinc-200 mb-0.5">
                                            Add Image / Video
                                        </span>
                                        <span className="text-caption text-slate-400 dark:text-zinc-500">
                                            16:9 ratio recommended (JPG, PNG) or Video (max 50MB)
                                        </span>
                                    </>
                                )}
                            </label>
                        </div>
                    )}
                </div>
            </div>

            {/* Pro Tip Card */}
            <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 rounded-lg p-4 flex gap-3.5 items-start">
                <Star className="text-amber-500 shrink-0 mt-0.5" size={18} />
                <div>
                    <h4 className="text-body-sm font-bold text-amber-900 dark:text-amber-300 mb-0.5">
                        Pro tip: Set your best visual as Main Cover
                    </h4>
                    <p className="text-caption text-amber-800 dark:text-amber-400">
                        Drag any image or video to the #1 spot to make it your primary cover. Gigs with high-resolution visuals or intro videos get up to 3x more orders.
                    </p>
                </div>
            </div>

            {/* 16:9 Interactive Image Cropper Modal */}
            <ImageCropperModal
                isOpen={!!cropItem}
                imageUrl={cropItem?.url || ""}
                onClose={() => setCropItem(null)}
                onCropComplete={handleCropComplete}
            />
        </div>
    );
}

// ─── 16:9 Image Cropper Modal ───

function ImageCropperModal({
    isOpen,
    imageUrl,
    onClose,
    onCropComplete,
}: {
    isOpen: boolean;
    imageUrl: string;
    onClose: () => void;
    onCropComplete: (newUrl: string) => void;
}) {
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
    const [fitMode, setFitMode] = useState<'contain' | 'cover'>('cover');
    const [localBlobUrl, setLocalBlobUrl] = useState<string>('');

    const dragStartRef = useRef({ x: 0, y: 0 });
    const panStartRef = useRef({ x: 0, y: 0 });
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen || !imageUrl) return;

        setZoom(1);
        setPan({ x: 0, y: 0 });
        setFitMode('cover');
        setIsProcessing(false);

        let active = true;
        let objectUrlToRevoke = '';

        // Fetch as blob to prevent canvas cross-origin taint
        fetch(imageUrl)
            .then(res => res.blob())
            .then(blob => {
                if (!active) return;
                const objUrl = URL.createObjectURL(blob);
                objectUrlToRevoke = objUrl;
                setLocalBlobUrl(objUrl);

                const img = new Image();
                img.onload = () => {
                    if (active) {
                        setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
                    }
                };
                img.src = objUrl;
            })
            .catch(() => {
                if (!active) return;
                setLocalBlobUrl(imageUrl);
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = () => {
                    if (active) {
                        setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
                    }
                };
                img.src = imageUrl;
            });

        return () => {
            active = false;
            if (objectUrlToRevoke) {
                URL.revokeObjectURL(objectUrlToRevoke);
            }
        };
    }, [isOpen, imageUrl]);

    if (!isOpen) return null;

    const getClampedPan = (
        targetPan: { x: number; y: number },
        currentZoom: number,
        currentFitMode: 'contain' | 'cover'
    ) => {
        if (!naturalSize.width || !naturalSize.height || !containerRef.current) {
            return targetPan;
        }
        const cWidth = containerRef.current.clientWidth || 580;
        const cHeight = Math.round(cWidth * (9 / 16));

        const scaleBase = currentFitMode === 'cover'
            ? Math.max(cWidth / naturalSize.width, cHeight / naturalSize.height)
            : Math.min(cWidth / naturalSize.width, cHeight / naturalSize.height);

        const displayW = naturalSize.width * scaleBase * currentZoom;
        const displayH = naturalSize.height * scaleBase * currentZoom;

        if (currentFitMode === 'cover') {
            const maxPanX = Math.max(0, (displayW - cWidth) / 2);
            const maxPanY = Math.max(0, (displayH - cHeight) / 2);
            return {
                x: Math.max(-maxPanX, Math.min(maxPanX, targetPan.x)),
                y: Math.max(-maxPanY, Math.min(maxPanY, targetPan.y)),
            };
        }

        return targetPan;
    };

    const handlePointerDown = (e: React.PointerEvent) => {
        setIsDragging(true);
        dragStartRef.current = { x: e.clientX, y: e.clientY };
        panStartRef.current = { ...pan };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (!isDragging) return;
        const dx = e.clientX - dragStartRef.current.x;
        const dy = e.clientY - dragStartRef.current.y;
        const nextPan = {
            x: panStartRef.current.x + dx,
            y: panStartRef.current.y + dy,
        };
        setPan(getClampedPan(nextPan, zoom, fitMode));
    };

    const handlePointerUp = (e: React.PointerEvent) => {
        if (isDragging) {
            setIsDragging(false);
            try {
                (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
            } catch { }
        }
    };

    const handleZoomChange = (nextZoom: number) => {
        const minZ = fitMode === 'cover' ? 1 : 0.5;
        const clampedZoom = Math.min(3, Math.max(minZ, Number(nextZoom.toFixed(2))));
        setZoom(clampedZoom);
        setPan(prev => getClampedPan(prev, clampedZoom, fitMode));
    };

    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        handleZoomChange(zoom + delta);
    };

    const handleReset = () => {
        setPan({ x: 0, y: 0 });
        setZoom(1);
        setFitMode('cover');
    };

    const handleToggleFit = () => {
        const nextFit = fitMode === 'cover' ? 'contain' : 'cover';
        setFitMode(nextFit);
        setZoom(1);
        setPan({ x: 0, y: 0 });
    };

    const handleApplyCrop = async () => {
        if (!naturalSize.width || !naturalSize.height || !containerRef.current) return;
        setIsProcessing(true);

        try {
            const container = containerRef.current;
            const cWidth = container.clientWidth;
            const cHeight = Math.round(cWidth * (9 / 16));

            // Output resolution: exact 16:9 (1920x1080)
            const targetWidth = 1920;
            const targetHeight = 1080;

            const canvas = document.createElement('canvas');
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error("Canvas context unavailable");

            // Fill canvas
            ctx.fillStyle = '#020617';
            ctx.fillRect(0, 0, targetWidth, targetHeight);

            const scaleBase = fitMode === 'cover'
                ? Math.max(cWidth / naturalSize.width, cHeight / naturalSize.height)
                : Math.min(cWidth / naturalSize.width, cHeight / naturalSize.height);

            const displayW = naturalSize.width * scaleBase * zoom;
            const displayH = naturalSize.height * scaleBase * zoom;

            // Clamped pan guarantees zero gaps
            const safePan = getClampedPan(pan, zoom, fitMode);

            const screenX = (cWidth / 2) + safePan.x - (displayW / 2);
            const screenY = (cHeight / 2) + safePan.y - (displayH / 2);

            const ratioX = targetWidth / cWidth;
            const ratioY = targetHeight / cHeight;

            let canvasX = Math.round(screenX * ratioX);
            let canvasY = Math.round(screenY * ratioY);
            let canvasW = Math.ceil(displayW * ratioX);
            let canvasH = Math.ceil(displayH * ratioY);

            // In cover mode, guarantee exact coverage with 0px black gaps
            if (fitMode === 'cover') {
                if (canvasX > 0) canvasX = 0;
                if (canvasY > 0) canvasY = 0;
                if (canvasX + canvasW < targetWidth) canvasW = targetWidth - canvasX;
                if (canvasY + canvasH < targetHeight) canvasH = targetHeight - canvasY;
            }

            const img = new Image();
            img.crossOrigin = "anonymous";
            await new Promise<void>((resolve, reject) => {
                img.onload = () => resolve();
                img.onerror = reject;
                img.src = localBlobUrl || imageUrl;
            });

            ctx.drawImage(img, canvasX, canvasY, canvasW, canvasH);

            const blob = await new Promise<Blob | null>((resolve) => {
                canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.95);
            });

            if (!blob) throw new Error("Failed to create cropped image blob");

            const croppedFile = new File([blob], `gig-cropped-16-9-${Date.now()}.jpg`, { type: 'image/jpeg' });
            const result = await freelanceApi.uploadImage(croppedFile);

            toast.success("Image cropped to 16:9 successfully!");
            onCropComplete(result.url);
        } catch (error: any) {
            console.error("Crop error:", error);
            toast.error(error?.message || "Failed to crop and upload image");
        } finally {
            setIsProcessing(false);
        }
    };

    const cWidth = containerRef.current?.clientWidth || 580;
    const cHeight = Math.round(cWidth * (9 / 16));
    const scaleBase = naturalSize.width && naturalSize.height
        ? (fitMode === 'cover'
            ? Math.max(cWidth / naturalSize.width, cHeight / naturalSize.height)
            : Math.min(cWidth / naturalSize.width, cHeight / naturalSize.height))
        : 1;

    const displayW = (naturalSize.width || cWidth) * scaleBase * zoom;
    const displayH = (naturalSize.height || cHeight) * scaleBase * zoom;
    const safePan = getClampedPan(pan, zoom, fitMode);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col font-plus-jakarta">
                {/* Modal Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-zinc-800">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center">
                            <Crop size={18} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100">
                                Crop Image to 16:9 Ratio
                            </h3>
                            <p className="text-caption text-slate-500 dark:text-zinc-400">
                                Drag to reposition • Use slider or scroll to zoom
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={isProcessing}
                        className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 transition-colors cursor-pointer border-0"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* 16:9 Cropper Viewport */}
                <div className="p-5 bg-slate-950 flex flex-col items-center justify-center">
                    <div
                        ref={containerRef}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        onWheel={handleWheel}
                        className="aspect-video w-full max-w-[580px] bg-slate-900 rounded-lg overflow-hidden relative cursor-grab active:cursor-grabbing select-none ring-2 ring-blue-500/80 shadow-inner group touch-none"
                    >
                        {localBlobUrl ? (
                            <img
                                src={localBlobUrl}
                                alt="Crop preview"
                                draggable={false}
                                style={{
                                    width: `${displayW}px`,
                                    height: `${displayH}px`,
                                    transform: `translate(calc(-50% + ${safePan.x}px), calc(-50% + ${safePan.y}px))`,
                                    position: 'absolute',
                                    top: '50%',
                                    left: '50%',
                                    maxWidth: 'none',
                                    maxHeight: 'none',
                                    userSelect: 'none',
                                    pointerEvents: 'none',
                                }}
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                                Loading image...
                            </div>
                        )}

                        {/* Rule of thirds grid overlay */}
                        <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 border border-white/15 divide-x divide-y divide-white/15 opacity-60" />

                        {/* 16:9 Target Badge */}
                        <div className="absolute top-2.5 left-2.5 pointer-events-none bg-black/75 backdrop-blur-xs text-white px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase border border-white/10">
                            16 : 9 Target
                        </div>

                        {/* Drag hint */}
                        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 pointer-events-none bg-black/60 backdrop-blur-xs text-white/90 px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                            <Move size={12} />
                            <span>Drag image to position</span>
                        </div>
                    </div>
                </div>

                {/* Cropper Controls */}
                <div className="px-5 py-3.5 bg-slate-50 dark:bg-zinc-900/60 border-t border-slate-200 dark:border-zinc-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        {/* Zoom Control */}
                        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                            <button
                                type="button"
                                onClick={() => handleZoomChange(zoom - 0.1)}
                                className="p-1 rounded text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200 cursor-pointer"
                                title="Zoom out"
                            >
                                <ZoomOut size={16} />
                            </button>
                            <input
                                type="range"
                                min={fitMode === 'cover' ? 1 : 0.5}
                                max="3"
                                step="0.05"
                                value={zoom}
                                onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                                className="flex-1 accent-blue-600 cursor-pointer"
                            />
                            <button
                                type="button"
                                onClick={() => handleZoomChange(zoom + 0.1)}
                                className="p-1 rounded text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200 cursor-pointer"
                                title="Zoom in"
                            >
                                <ZoomIn size={16} />
                            </button>
                            <span className="text-xs font-mono font-semibold text-slate-600 dark:text-zinc-300 w-11 text-right">
                                {Math.round(zoom * 100)}%
                            </span>
                        </div>

                        {/* Mode & Reset Buttons */}
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleToggleFit}
                                className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${fitMode === 'contain'
                                        ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-600'
                                        : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100'
                                    }`}
                                title={fitMode === 'contain' ? "Fit Full Image" : "Fill 16:9 Frame"}
                            >
                                {fitMode === 'contain' ? "Fit: Full Image" : "Fill: 16:9 Frame"}
                            </button>
                            <button
                                type="button"
                                onClick={handleReset}
                                className="px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 flex items-center gap-1 cursor-pointer transition-colors"
                                title="Reset positioning"
                            >
                                <RotateCcw size={12} />
                                <span>Reset</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-end gap-2.5 px-5 py-3 border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isProcessing}
                        className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-md transition-colors cursor-pointer border-0 disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleApplyCrop}
                        disabled={isProcessing}
                        className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-all shadow-sm flex items-center gap-1.5 cursor-pointer border-0 disabled:opacity-50"
                    >
                        {isProcessing ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                                <span>Applying 16:9 Crop...</span>
                            </>
                        ) : (
                            <>
                                <Check size={16} />
                                <span>Save &amp; Apply Crop</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

function StepPublish({ formData, setCurrentStep, isEdit }: any) {
    const summaryItems = [
        {
            id: 1,
            title: "Overview",
            icon: <Info className="text-blue-500" size={16} />,
            desc: formData.title || "No title provided",
        },
        {
            id: 2,
            title: "Pricing",
            icon: <IndianRupee className="text-green-500" size={16} />,
            desc: (
                <span className="font-mono tabular-nums">
                    Basic Pack — ₹{formData.packages.basic?.price || 0} • Standard Pack — ₹{formData.packages.standard?.price || 0} • Premium Pack — ₹{formData.packages.premium?.price || 0}
                </span>
            ),
        },
        {
            id: 3,
            title: "Description",
            icon: <FileText className="text-indigo-500" size={16} />,
            desc: formData.description ? (formData.description.substring(0, 50) + "...") : "No description provided",
        },
        {
            id: 4,
            title: "Requirements",
            icon: <List className="text-orange-500" size={16} />,
            desc: formData.requirements.length > 0 ? `${formData.requirements.length} requirement(s) added` : "No requirements added",
        },
        {
            id: 5,
            title: "Gallery & Media",
            icon: <ImageIcon className="text-blue-400" size={16} />,
            desc: `${formData.images.length} image(s)${formData.video ? ', 1 video' : ''} • Main Cover: ${formData.coverMediaType === 'video' ? 'Video' : 'Image'}`,
        }
    ];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl sm:text-[22px] font-bold tracking-tight text-slate-900 dark:text-zinc-100">{isEdit ? "Review & Update" : "Review & Publish"}</h2>
                <div className="flex items-baseline font-mono tabular-nums select-none shrink-0">
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-zinc-100">6</span>
                    <span className="text-sm font-semibold text-slate-400 dark:text-zinc-500">/6</span>
                </div>
            </div>

            <div>
                <h3 className="text-body-sm font-semibold text-slate-800 dark:text-zinc-200 mb-1">Review your gig details</h3>
                <p className="text-caption text-slate-500 dark:text-zinc-400 mb-6">Please review all information carefully before saving. You can edit any section if needed.</p>

                <div className="bg-white border border-slate-200 rounded-md overflow-hidden divide-y divide-slate-100">
                    {summaryItems.map((item) => (
                        <div key={item.id} className="p-4 sm:p-5 flex items-start gap-4 hover:bg-slate-50/50 transition-colors">
                            <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                                {item.icon}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h4 className="text-body-sm font-bold text-slate-800 dark:text-zinc-200 mb-0.5">{item.title}</h4>
                                <p className="text-caption text-slate-500 dark:text-zinc-400 truncate">{item.desc}</p>
                                <div className="flex items-center gap-1.5 mt-2">
                                    <div className="w-3.5 h-3.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 flex items-center justify-center">
                                        <Check size={9} strokeWidth={3} />
                                    </div>
                                    <span className="text-overline font-bold text-emerald-600 dark:text-emerald-400">Completed</span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setCurrentStep(item.id)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 text-slate-600 text-[11px] font-semibold hover:bg-slate-50 hover:text-slate-900 transition-colors shrink-0"
                            >
                                <FileText size={12} /> Edit
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-indigo-50/50 border border-indigo-100 rounded-md p-3 flex items-center gap-2.5 text-indigo-700">
                <Info size={16} className="shrink-0" />
                <p className="text-[11px] font-medium">Please review all sections above. You can edit any section by clicking the Edit button.</p>
            </div>

            <div className="flex items-center justify-center gap-2 text-[10px] font-medium text-slate-400 mt-6">
                <Shield size={12} /> Institutional-grade security standard • Your gig changes take effect immediately.
            </div>
        </div>
    );
}

function StepSuccess({ isEdit }: { isEdit?: boolean }) {
    return (
        <div className="flex flex-col items-center text-center pb-8 pt-4 animate-in fade-in duration-500">
            <div className="relative mb-8">
                <div className="absolute inset-0 bg-emerald-400/20 blur-[30px] rounded-full" />
                <div className="absolute -top-3 -left-5 animate-pulse">
                    <Star className="text-amber-400 fill-amber-400" size={18} />
                </div>
                <div className="absolute top-2 -right-5 animate-pulse delay-300">
                    <div className="w-2.5 h-2.5 rounded-full bg-indigo-300/80" />
                </div>

                <div className="relative w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center z-10 border border-emerald-100">
                    <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                        <Check size={36} strokeWidth={3} />
                    </div>
                </div>
            </div>

            <h1 className="text-heading-h2 font-black text-slate-900 dark:text-zinc-100 mb-2 tracking-tight">
                {isEdit ? "Gig Updated!" : "Congratulations!"}
            </h1>

            <h2 className="text-heading-h5 text-slate-700 dark:text-zinc-300 mb-5 flex items-center gap-2">
                {isEdit ? "Your changes are now saved 🎉" : "Your gig is now live 🎉"}
            </h2>

            <p className="text-body-sm text-slate-500 dark:text-zinc-400 max-w-[420px] mx-auto leading-relaxed mb-10 font-medium">
                {isEdit
                    ? "Your service updates have been saved successfully and are now visible to buyers."
                    : "Your gig has been published and is now visible to buyers worldwide. You can manage and track your gig performance from your dashboard."}
            </p>

            <div className="w-full max-w-[400px] h-[1px] bg-slate-100 dark:bg-zinc-800 mb-8" />

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-[400px]">
                <Link
                    href="/seller/profile"
                    className="w-full sm:w-1/2 h-12 px-6 bg-white border border-slate-200 text-slate-700 rounded-md font-bold text-[14px] flex items-center justify-center hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-95"
                >
                    Go to Dashboard
                </Link>
                <Link
                    href="/seller/profile?tab=services"
                    className="w-full sm:w-1/2 h-12 px-6 bg-blue-600 text-white rounded-md font-bold text-[14px] flex items-center justify-center hover:bg-blue-700 shadow-sm shadow-blue-500/20 transition-all active:scale-95"
                >
                    View My Gigs
                </Link>
            </div>
        </div>
    );
}
