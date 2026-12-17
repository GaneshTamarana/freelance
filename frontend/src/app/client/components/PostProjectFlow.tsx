"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import {
    ArrowLeft,
    ArrowRight,
    UploadCloud,
    File,
    X,
    CheckCircle2,
    ChevronDown,
    Paperclip,
    Link as LinkIcon,
    Briefcase,
    ShieldCheck,
    Plus,
    Circle,
    Check,
    FileText,
    ClipboardCheck,
    Wallet,
    FolderUp,
    Eye,
    Edit2,
    LayoutGrid,
    Tag,
    IndianRupee,
    User,
    Star,
    Loader2
} from "lucide-react";
import Link from 'next/link';
import { toast } from "sonner";

import { freelanceApi } from "@/lib/freelance-api";
import { CATEGORIES, MEGA_MENUS, nameToSlug } from "@/app/_shared/constants";

function getGroupedSubcategories(categoryName: string): Array<{ groupTitle: string; items: string[] }> {
    if (!categoryName) return [];

    const exactKey = Object.keys(MEGA_MENUS).find(
        key => key.toLowerCase() === categoryName.toLowerCase() || nameToSlug(key) === nameToSlug(categoryName)
    );

    if (!exactKey) return [];

    const columns = (MEGA_MENUS as any)[exactKey];
    if (!Array.isArray(columns)) return [];

    const result: Array<{ groupTitle: string; items: string[] }> = [];

    columns.forEach((col: any) => {
        if (Array.isArray(col)) {
            col.forEach((sec: any) => {
                if (sec && sec.title && Array.isArray(sec.items)) {
                    const cleanItems: string[] = [];
                    sec.items.forEach((item: string) => {
                        const clean = item.split('|')[0].trim();
                        if (clean && !cleanItems.includes(clean)) {
                            cleanItems.push(clean);
                        }
                    });

                    if (cleanItems.length > 0) {
                        result.push({
                            groupTitle: sec.title,
                            items: cleanItems
                        });
                    }
                }
            });
        }
    });

    return result;
}

const STEPS = [
    { title: "Basic Information", subtitle: "Start by giving your project a clear title and category to attract the right talent." },
    { title: "Project Details", subtitle: "Describe what you need and the level of expertise required for this task." },
    { title: "Budget & Timeline", subtitle: "Set your financial expectations and the estimated project duration." },
    { title: "Attachments", subtitle: "Upload any files that might help freelancers understand the project better." },
    { title: "Review Project", subtitle: "Check everything one last time before publishing your project to the world." },
];

export default function PostProjectFlow() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [currentStep, setCurrentStep] = useState(1);
    const [isPublished, setIsPublished] = useState(false);
    const [newProjectId, setNewProjectId] = useState<string | null>(null);

    const searchParams = useSearchParams();
    const editId = searchParams.get('edit');

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    // Form Data State
    const [formData, setFormData] = useState({
        title: "",
        category: "",
        subCategory: "",
        budgetType: "fixed" as "fixed" | "hourly",
        description: "",
        skillsRequired: [] as string[],
        experienceLevel: "Intermediate",
        budgetMin: "" as any,
        budgetMax: "" as any,
        durationDays: 7,
        attachments: [] as any[],
        links: [] as string[]
    });

    useEffect(() => {
        if (editId) {
            const fetchProject = async () => {
                try {
                    setIsLoading(true);
                    const project: any = await freelanceApi.getProject(editId);
                    setFormData({
                        title: project.title || "",
                        category: project.category || "",
                        subCategory: project.subCategory || "",
                        budgetType: (process.env.NEXT_PUBLIC_ENABLE_HOURLY_CONTRACTS === 'true' ? project.budgetType : 'fixed') as any,
                        description: project.description || "",
                        skillsRequired: project.skillsRequired || [],
                        experienceLevel: project.experienceLevel || "Intermediate",
                        budgetMin: project.budgetMin || ("" as any),
                        budgetMax: project.budgetMax || ("" as any),
                        durationDays: project.durationDays || 7,
                        attachments: (project.attachments || []).map((url: string) => ({ name: url.split('/').pop() || 'Attachment', url })),
                        links: project.links || []
                    });
                } catch (error) {
                    toast.error("Failed to load project details");
                } finally {
                    setIsLoading(false);
                }
            };
            fetchProject();
        }
    }, [editId]);

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [skillInput, setSkillInput] = useState("");
    const [linkInput, setLinkInput] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const validateStep = (stepToValidate = currentStep) => {
        const newErrors: Record<string, string> = {};
        let isValid = true;

        if (stepToValidate === 1) {
            if (!formData.title.trim()) {
                newErrors.title = "Project title is required";
                isValid = false;
            }
            if (!formData.category) {
                newErrors.category = "Category is required";
                isValid = false;
            }
            if (!formData.subCategory) {
                newErrors.subCategory = "Subcategory is required";
                isValid = false;
            }
        } else if (stepToValidate === 2) {
            if (!formData.description.trim() || formData.description.length < 30) {
                newErrors.description = "Description must be at least 30 characters";
                isValid = false;
            }
            if (formData.skillsRequired.length === 0) {
                newErrors.skillsRequired = "Please add at least one skill";
                isValid = false;
            }
        } else if (stepToValidate === 3) {
            if (formData.budgetMin < 100 || isNaN(formData.budgetMin)) {
                newErrors.budgetMin = "Minimum budget must be at least ₹100";
                isValid = false;
            }
            if (formData.budgetMax > 100000) {
                newErrors.budgetMax = "Maximum budget cannot exceed ₹100,000 (1 Lakh)";
                isValid = false;
            } else if (formData.budgetMax <= formData.budgetMin || isNaN(formData.budgetMax)) {
                newErrors.budgetMax = "Maximum budget must be greater than minimum budget";
                isValid = false;
            }
        }

        setErrors(prev => ({ ...prev, ...newErrors }));

        // Remove cleared errors
        if (isValid) {
            setErrors(prev => {
                const updated = { ...prev };
                if (stepToValidate === 1) { delete updated.title; delete updated.category; delete updated.subCategory; }
                if (stepToValidate === 2) { delete updated.description; delete updated.skillsRequired; }
                if (stepToValidate === 3) { delete updated.budgetMin; delete updated.budgetMax; }
                return updated;
            });
        }

        return isValid;
    };

    const validateAllSteps = () => {
        const isStep1Valid = validateStep(1);
        const isStep2Valid = validateStep(2);
        const isStep3Valid = validateStep(3);

        if (!isStep1Valid || !isStep2Valid || !isStep3Valid) {
            toast.error("Please fix the highlighted errors before publishing.");
            if (!isStep1Valid) setCurrentStep(1);
            else if (!isStep2Valid) setCurrentStep(2);
            else if (!isStep3Valid) setCurrentStep(3);
            return false;
        }
        return true;
    };

    const handleNext = async () => {
        if (!validateStep()) return;
        if (currentStep < 5) {
            setCurrentStep(prev => prev + 1);
            window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
            await handleSubmit();
        }
    };

    const handleBack = () => {
        if (currentStep > 1) {
            setCurrentStep(prev => prev - 1);
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const ALLOWED_MIME_TYPES = [
            'image/svg+xml', 'image/png', 'image/jpeg', 'application/pdf',
            'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];
        const ext = file.name.split('.').pop()?.toLowerCase();
        const ALLOWED_EXTENSIONS = ['svg', 'png', 'jpg', 'jpeg', 'pdf', 'doc', 'docx'];
        const isAllowed = ALLOWED_MIME_TYPES.includes(file.type) || (ext && ALLOWED_EXTENSIONS.includes(ext));

        if (!isAllowed) {
            toast.error(`File type "${ext || file.type}" is not supported. Permitted: SVG, PNG, JPG, PDF, or DOC.`);
            if (e.target) e.target.value = '';
            return;
        }

        setIsUploading(true);
        try {
            const result = await freelanceApi.uploadImage(file);
            setFormData(prev => ({
                ...prev,
                attachments: [...prev.attachments, { name: file.name, url: result.url }]
            }));
            toast.success("File uploaded successfully");
        } catch (err: any) {
            const serverMsg = err?.response?.data?.message || err?.message;
            toast.error(serverMsg ? `Upload failed: ${serverMsg}` : "File upload failed. Permitted: SVG, PNG, JPG, or PDF.");
        } finally {
            setIsUploading(false);
            if (e.target) e.target.value = '';
        }
    };

    const removeAttachment = (url: string) => {
        setFormData(prev => ({
            ...prev,
            attachments: prev.attachments.filter(a => a.url !== url)
        }));
    };

    const addSkill = () => {
        if (skillInput.trim()) {
            if (!formData.skillsRequired.includes(skillInput.trim())) {
                setFormData(prev => ({ ...prev, skillsRequired: [...prev.skillsRequired, skillInput.trim()] }));
                if (errors.skillsRequired) {
                    setErrors(prev => {
                        const newErrors = { ...prev };
                        delete newErrors.skillsRequired;
                        return newErrors;
                    });
                }
            }
            setSkillInput("");
        }
    };

    const removeSkill = (skill: string) => {
        setFormData(prev => ({ ...prev, skillsRequired: prev.skillsRequired.filter(s => s !== skill) }));
    };

    const addLink = () => {
        if (linkInput.trim()) {
            setFormData(prev => ({ ...prev, links: [...prev.links, linkInput.trim()] }));
            setLinkInput("");
        }
    };

    const removeLink = (indexToRemove: number) => {
        setFormData(prev => ({ ...prev, links: prev.links.filter((_, i) => i !== indexToRemove) }));
    };

    const handleSubmit = async () => {
        if (!validateAllSteps()) return;
        setIsLoading(true);
        setSubmitError("");
        try {
            const projectData = {
                title: formData.title,
                description: formData.description,
                category: formData.category,
                subCategory: formData.subCategory,
                skillsRequired: formData.skillsRequired,
                budgetMin: Number(formData.budgetMin),
                budgetMax: Number(formData.budgetMax),
                budgetType: formData.budgetType,
                durationDays: Number(formData.durationDays),
                experienceLevel: formData.experienceLevel,
                attachments: formData.attachments.map(a => a.url),
                links: formData.links
            };

            if (editId) {
                await freelanceApi.updateProject(editId, projectData);
                setNewProjectId(editId);
                toast.success("Project updated successfully");
            } else {
                const response = await freelanceApi.createProject(projectData);
                setNewProjectId((response as any)._id || (response as any).id);
                toast.success("Project published successfully");
            }
            setIsPublished(true);
        } catch (err: any) {
            setSubmitError(err.response?.data?.message || "Failed to post project. Please check your inputs.");
            toast.error("Submission failed. Please check form details.");
        } finally {
            setIsLoading(false);
        }
    };

    if (isPublished) {
        return (
            <div className="min-h-screen bg-[#F8F9FC] flex items-center justify-center p-4 font-sans">
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white max-w-[540px] w-full rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col items-center py-12 px-6 text-center"
                >
                    <div className="w-14 h-14 bg-emerald-50 text-emerald-500 rounded-xl flex items-center justify-center mb-6">
                        <CheckCircle2 size={28} strokeWidth={2} />
                    </div>
                    <h2 className="text-xl font-bold text-[#0A0A0A] mb-2 tracking-tight">{editId ? 'Project Updated!' : 'Project Published!'}</h2>
                    <p className="text-slate-500 text-[13px] font-medium max-w-sm mb-8 leading-relaxed">
                        {editId ? 'Your project changes have been saved.' : 'Your project is now live on the marketplace. You will receive customized proposals from top talent.'}
                    </p>

                    <div className="flex gap-3">
                        <button
                            onClick={() => router.push(`/client/projects/${newProjectId}`)}
                            className="h-11 px-6 bg-slate-900 text-white rounded-xl font-bold text-xs hover:bg-slate-800 transition-all active:scale-95 cursor-pointer"
                        >
                            View Project
                        </button>
                        <button
                            onClick={() => router.push('/client/projects')}
                            className="h-11 px-6 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold text-xs hover:bg-slate-50 transition-all active:scale-95 cursor-pointer"
                        >
                            Back to Projects
                        </button>
                    </div>
                </motion.div>
            </div>
        );
    }

    const getStepIcon = (step: number) => {
        switch (step) {
            case 1: return <FileText size={24} className="text-brand-primary" />;
            case 2: return <ClipboardCheck size={24} className="text-brand-primary" />;
            case 3: return <Wallet size={24} className="text-brand-primary" />;
            case 4: return <FolderUp size={24} className="text-brand-primary" />;
            case 5: return <Eye size={24} className="text-brand-primary" />;
            default: return <FileText size={24} className="text-brand-primary" />;
        }
    };

    return (
        <div className="min-h-screen bg-[#F8F9FC] py-6 sm:py-10 px-4 sm:px-6 md:px-8 lg:px-10 font-sans flex flex-col justify-between">
            <div className="max-w-[900px] w-full mx-auto flex-1 flex flex-col justify-center">
                <motion.div
                    layout
                    className="bg-white rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 overflow-hidden relative"
                >
                    {/* Progress Bar Header */}
                    <div className="px-6 sm:px-10 pt-8 pb-6">
                        <div className="flex items-start gap-4 mb-8">
                            <div className="w-14 h-14 rounded-2xl bg-brand-primary/10 flex items-center justify-center shrink-0">
                                {getStepIcon(currentStep)}
                            </div>
                            <div className="flex flex-col pt-1">
                                <h1 className="text-xl sm:text-2xl font-bold text-[#0A0A0A] tracking-tight mb-1">
                                    {STEPS[currentStep - 1].title}
                                </h1>
                                <p className="text-slate-500 font-medium text-[13px] leading-relaxed">
                                    {STEPS[currentStep - 1].subtitle}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden relative">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(currentStep / 5) * 100}%` }}
                                    transition={{ duration: 0.8, ease: "circOut" }}
                                    className="h-full bg-brand-primary rounded-full"
                                />
                            </div>
                            <span className="text-[11px] uppercase tracking-wider text-slate-500 whitespace-nowrap self-end sm:self-auto">
                                STEP <strong className="text-slate-800 font-bold">{currentStep}</strong> / 5
                            </span>
                        </div>
                    </div>

                    {/* Step Content */}
                    <div className="px-6 sm:px-8 pb-8">
                        <AnimatePresence mode="wait">
                            {currentStep === 1 && (
                                <motion.div
                                    key="step1"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className="space-y-6"
                                >
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                                <Edit2 size={14} className="text-slate-400" /> Project Title *
                                            </label>
                                        </div>
                                        <div className="flex justify-between">
                                            <p className="text-[11px] font-medium text-slate-500 mb-2">Write a clear and specific title for your project.</p>
                                            <span className="text-[11px] font-medium text-slate-400">
                                                {formData.title.length} / 120
                                            </span>
                                        </div>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder="Build an e-commerce Website"
                                                value={formData.title}
                                                maxLength={120}
                                                onChange={e => {
                                                    setFormData({ ...formData, title: e.target.value });
                                                    if (errors.title) {
                                                        setErrors(prev => {
                                                            const newErrors = { ...prev };
                                                            delete newErrors.title;
                                                            return newErrors;
                                                        });
                                                    }
                                                }}
                                                className={`w-full h-12 px-4 bg-white border ${errors.title ? 'border-red-500 focus:ring-red-500/10' : 'border-slate-200 focus:border-brand-primary focus:ring-brand-primary/10'} rounded-xl text-[14px] font-medium text-slate-800 focus:ring-4 transition-all outline-none placeholder:text-slate-300 pr-10`}
                                            />
                                            {formData.title.length >= 5 && !errors.title && (
                                                <Check size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-500" strokeWidth={3} />
                                            )}
                                        </div>
                                        {errors.title && <span className="text-[12px] font-medium text-red-500">{errors.title}</span>}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                                <LayoutGrid size={14} className="text-slate-400" /> Category
                                            </label>
                                            <p className="text-[11px] font-medium text-slate-500 mb-2">Choose the main category that best fits your project.</p>
                                            <div className="relative">
                                                {formData.category && (
                                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-brand-primary">
                                                        <LayoutGrid size={16} />
                                                    </div>
                                                )}
                                                <select
                                                    value={formData.category}
                                                    onChange={e => {
                                                        setFormData({ ...formData, category: e.target.value, subCategory: "" });
                                                        if (errors.category) {
                                                            setErrors(prev => {
                                                                const newErrors = { ...prev };
                                                                delete newErrors.category;
                                                                return newErrors;
                                                            });
                                                        }
                                                    }}
                                                    className={`w-full h-12 ${formData.category ? 'pl-10 text-slate-800' : 'pl-4 text-slate-500'} pr-10 bg-white border ${errors.category ? 'border-red-500' : 'border-slate-200 focus:border-brand-primary'} rounded-xl text-[14px] font-medium transition-all outline-none appearance-none cursor-pointer`}
                                                >
                                                    <option value="" disabled>Select Category</option>
                                                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                                </select>
                                                <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                            </div>
                                            {errors.category && <span className="text-[12px] font-medium text-red-500">{errors.category}</span>}
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                                <Tag size={14} className="text-slate-400" /> Subcategory
                                            </label>
                                            <p className="text-[11px] font-medium text-slate-500 mb-2">Select a subcategory to help experts find your project.</p>
                                            <div className="relative">
                                                {formData.subCategory && (
                                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-brand-primary">
                                                        <Tag size={16} />
                                                    </div>
                                                )}
                                                <select
                                                    value={formData.subCategory}
                                                    onChange={e => {
                                                        setFormData({ ...formData, subCategory: e.target.value });
                                                        if (errors.subCategory) {
                                                            setErrors(prev => {
                                                                const newErrors = { ...prev };
                                                                delete newErrors.subCategory;
                                                                return newErrors;
                                                            });
                                                        }
                                                    }}
                                                    disabled={!formData.category}
                                                    className={`w-full h-12 ${formData.subCategory ? 'pl-10 text-slate-800' : 'pl-4 text-slate-500'} pr-10 bg-white border ${errors.subCategory ? 'border-red-500' : 'border-slate-200 focus:border-brand-primary'} rounded-xl text-[14px] font-medium transition-all outline-none appearance-none disabled:opacity-50 disabled:bg-slate-50 cursor-pointer`}
                                                >
                                                    <option value="" disabled>Select Subcategory</option>
                                                    {getGroupedSubcategories(formData.category).map((group, gIdx) => (
                                                        <optgroup key={`${group.groupTitle}-${gIdx}`} label={group.groupTitle}>
                                                            {group.items.map(subItem => (
                                                                <option key={subItem} value={subItem}>
                                                                    {subItem}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    ))}
                                                </select>
                                                <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                            </div>
                                            {errors.subCategory && <span className="text-[12px] font-medium text-red-500">{errors.subCategory}</span>}
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {currentStep === 2 && (
                                <motion.div
                                    key="step2"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className="space-y-8"
                                >
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                                <FileText size={14} className="text-slate-400" /> Description
                                            </label>
                                            <span className="text-[11px] font-medium text-slate-400">
                                                {formData.description.length} / 2000 characters
                                            </span>
                                        </div>
                                        <p className="text-[11px] font-medium text-slate-500 mb-2">Describe the project goals, deliverables, and any specific requirements.</p>
                                        <textarea
                                            placeholder="We are looking for..."
                                            value={formData.description}
                                            maxLength={2000}
                                            onChange={e => {
                                                setFormData({ ...formData, description: e.target.value });
                                                if (errors.description) {
                                                    setErrors(prev => {
                                                        const newErrors = { ...prev };
                                                        delete newErrors.description;
                                                        return newErrors;
                                                    });
                                                }
                                            }}
                                            className={`w-full h-[180px] p-4 bg-white border ${errors.description ? 'border-red-500 focus:ring-red-500/10' : 'border-slate-200 focus:border-brand-primary focus:ring-brand-primary/10'} rounded-xl text-[14px] font-medium text-slate-800 focus:ring-4 transition-all outline-none resize-none leading-relaxed placeholder:text-slate-300`}
                                        />
                                        {errors.description && <span className="text-[12px] font-medium text-red-500">{errors.description}</span>}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start pt-2 border-t border-slate-100">
                                        {/* Required Skills */}
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                                    <Star size={14} className="text-slate-400" /> Required Skills
                                                </label>
                                                <span className="text-[11px] font-medium text-slate-400">Max 5</span>
                                            </div>
                                            <p className="text-[11px] font-medium text-slate-500 mb-2">Add up to 5 skills to match experts.</p>
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    placeholder="e.g. React, Figma..."
                                                    value={skillInput}
                                                    onChange={e => setSkillInput(e.target.value)}
                                                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                                                    className="flex-1 h-10 px-3.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:border-brand-primary transition-all outline-none placeholder:text-slate-400"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={addSkill}
                                                    className="h-10 px-4 bg-brand-primary hover:bg-brand-primary-hover text-white rounded-lg font-bold text-xs transition-all cursor-pointer shrink-0"
                                                >
                                                    Add
                                                </button>
                                            </div>
                                            <div className="flex flex-wrap gap-1.5 pt-1 min-h-[28px]">
                                                {formData.skillsRequired.length === 0 && <span className="text-slate-400 text-[11px] font-medium italic select-none">No skills added yet.</span>}
                                                {formData.skillsRequired.map(skill => (
                                                    <span key={skill} className="px-2.5 py-1 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-[11px] font-bold rounded-md flex items-center gap-1.5 border border-slate-200 dark:border-zinc-700">
                                                        {skill}
                                                        <button type="button" onClick={() => removeSkill(skill)} className="text-slate-400 hover:text-rose-500 transition-colors"><X size={12} /></button>
                                                    </span>
                                                ))}
                                            </div>
                                            {errors.skillsRequired && <span className="text-[12px] font-medium text-red-500">{errors.skillsRequired}</span>}
                                        </div>

                                        {/* Expertise Level */}
                                        <div className="space-y-2">
                                            <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                                <User size={14} className="text-slate-400" /> Expertise Level
                                            </label>
                                            <p className="text-[11px] font-medium text-slate-500 mb-2">Select the required experience level.</p>
                                            <div className="grid grid-cols-3 gap-2">
                                                {['Entry', 'Intermediate', 'Expert'].map(level => {
                                                    const isSelected = formData.experienceLevel === level;
                                                    const Icon = level === 'Entry' ? User : level === 'Intermediate' ? Star : ShieldCheck;
                                                    return (
                                                        <button
                                                            key={level}
                                                            type="button"
                                                            onClick={() => setFormData({ ...formData, experienceLevel: level })}
                                                            className={`h-10 px-2.5 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${isSelected ? 'border-brand-primary bg-brand-primary text-white shadow-2xs' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'}`}
                                                        >
                                                            <Icon size={14} className="shrink-0" />
                                                            <span className="truncate">{level}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {currentStep === 3 && (
                                <motion.div
                                    key="step3"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className="space-y-8"
                                >
                                    <div className="space-y-3">
                                        <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                            <Wallet size={14} className="text-slate-400" /> Pricing Type
                                        </label>
                                        <p className="text-[11px] font-medium text-slate-500 mb-2">How would you like to pay for this project?</p>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {(process.env.NEXT_PUBLIC_ENABLE_HOURLY_CONTRACTS === 'true' ? ['fixed', 'hourly'] : ['fixed']).map(type => {
                                                const isSelected = formData.budgetType === type;
                                                return (
                                                    <button
                                                        key={type}
                                                        onClick={() => setFormData({ ...formData, budgetType: type as any })}
                                                        className={`relative p-5 rounded-2xl border-2 text-left transition-all cursor-pointer group flex items-center gap-4 ${isSelected ? 'border-brand-primary bg-brand-primary/10' : 'border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50/50'}`}
                                                    >
                                                        <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${isSelected ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                                                            {type === 'fixed' ? <Wallet size={20} /> : <Circle size={20} />}
                                                        </div>
                                                        <div className="flex-1">
                                                            <span className={`block font-bold text-[14px] ${isSelected ? 'text-brand-primary' : 'text-slate-800'}`}>
                                                                {type === 'fixed' ? 'Fixed Price' : 'Hourly Rate'}
                                                            </span>
                                                            <span className="text-[11px] font-medium text-slate-500 mt-0.5 block">
                                                                {type === 'fixed' ? 'Pay a set amount for the complete project.' : 'Pay by the hour for ongoing work.'}
                                                            </span>
                                                        </div>
                                                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center absolute top-5 right-5 ${isSelected ? 'border-brand-primary bg-brand-primary' : 'border-slate-200'}`}>
                                                            {isSelected && <Check size={12} className="text-white" strokeWidth={3} />}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                            <IndianRupee size={14} className="text-slate-400" /> Budget Range
                                        </label>
                                        <p className="text-[11px] font-medium text-slate-500 mb-2">Set a realistic budget to attract the best experts.</p>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-1">
                                                <div className="relative">
                                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 font-medium">₹</div>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        pattern="[0-9]*"
                                                        value={formData.budgetMin || ''}
                                                        onChange={e => {
                                                            const val = e.target.value.replace(/\D/g, '');
                                                            setFormData({ ...formData, budgetMin: val === '' ? '' as any : Number(val) });
                                                            if (errors.budgetMin) {
                                                                setErrors(prev => {
                                                                    const newErrors = { ...prev };
                                                                    delete newErrors.budgetMin;
                                                                    return newErrors;
                                                                });
                                                            }
                                                        }}
                                                        className={`w-full h-12 pl-10 pr-4 bg-white border ${errors.budgetMin ? 'border-red-500' : 'border-slate-200 focus:border-brand-primary'} rounded-xl text-[14px] font-bold text-slate-800 transition-all outline-none`}
                                                        placeholder="Min"
                                                    />
                                                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase tracking-widest pointer-events-none">Min</span>
                                                </div>
                                                {errors.budgetMin && <span className="text-[12px] font-medium text-red-500 block">{errors.budgetMin}</span>}
                                            </div>
                                            <div className="space-y-1">
                                                <div className="relative">
                                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 font-medium">₹</div>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        pattern="[0-9]*"
                                                        value={formData.budgetMax || ''}
                                                        onChange={e => {
                                                            const val = e.target.value.replace(/\D/g, '');
                                                            if (val !== '' && Number(val) > 100000) return;
                                                            setFormData({ ...formData, budgetMax: val === '' ? '' as any : Number(val) });
                                                            if (errors.budgetMax) {
                                                                setErrors(prev => {
                                                                    const newErrors = { ...prev };
                                                                    delete newErrors.budgetMax;
                                                                    return newErrors;
                                                                });
                                                            }
                                                        }}
                                                        className={`w-full h-12 pl-10 pr-4 bg-white border ${errors.budgetMax ? 'border-red-500' : 'border-slate-200 focus:border-brand-primary'} rounded-xl text-[14px] font-bold text-slate-800 transition-all outline-none`}
                                                        placeholder="Max"
                                                    />
                                                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase tracking-widest pointer-events-none">Max</span>
                                                </div>
                                                {errors.budgetMax && <span className="text-[12px] font-medium text-red-500 block">{errors.budgetMax}</span>}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                            <Circle size={14} className="text-slate-400" /> Estimated Duration
                                        </label>
                                        <p className="text-[11px] font-medium text-slate-500 mb-3">How long do you expect this project to take?</p>
                                        <div className="flex flex-wrap gap-3">
                                            {[3, 7, 14, 30, 90].map(days => {
                                                const label = days === 30 ? "1 Month" : days === 90 ? "3 Months+" : `${days} Days`;
                                                const isSelected = formData.durationDays === days;
                                                return (
                                                    <button
                                                        key={days}
                                                        onClick={() => setFormData({ ...formData, durationDays: days })}
                                                        className={`h-11 px-6 rounded-xl border text-[13px] font-bold transition-all cursor-pointer ${isSelected ? 'border-brand-primary text-white bg-brand-primary shadow-md' : 'border-slate-200 text-slate-600 hover:bg-slate-50 bg-white'}`}
                                                    >
                                                        {label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {currentStep === 4 && (
                                <motion.div
                                    key="step4"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className="grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-8"
                                >
                                    <div className="space-y-3">
                                        <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                            <UploadCloud size={14} className="text-slate-400" /> Upload Files
                                        </label>
                                        <p className="text-[11px] font-medium text-slate-500 mb-2">Drag and drop images, PDFs, or other relevant documents.</p>
                                        <div
                                            onClick={() => fileInputRef.current?.click()}
                                            className="h-[280px] border-2 border-dashed border-brand-primary/20 bg-brand-primary/5 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-brand-primary/10 hover:border-brand-primary/30 transition-all group shrink-0"
                                        >
                                            <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".svg,.png,.jpg,.jpeg,.pdf,.doc,.docx,image/svg+xml,image/png,image/jpeg,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" />
                                            <div className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                                                <UploadCloud size={24} className="text-brand-primary" />
                                            </div>
                                            <span className="text-[14px] font-bold text-slate-800 mb-1">Click to upload or drag and drop</span>
                                            <span className="text-[12px] font-medium text-slate-500 mb-4">SVG, PNG, JPG, PDF or DOC (max. 50MB)</span>
                                            <button className="px-5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 shadow-sm pointer-events-none">Browse Files</button>
                                        </div>
                                    </div>

                                    <div className="space-y-8">
                                        <div className="space-y-3">
                                            <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                                <File size={14} className="text-slate-400" /> Uploaded Files List ({formData.attachments.length})
                                            </label>
                                            <div className="min-h-[140px] border border-dashed border-slate-200 bg-slate-50/50 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                                                {formData.attachments.length === 0 ? (
                                                    <>
                                                        <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center mb-3"><File size={20} className="text-slate-300" /></div>
                                                        <span className="text-[12px] font-bold text-slate-600 select-none">No files uploaded yet</span>
                                                        <span className="text-[10px] font-medium text-slate-400 mt-1">Files you upload will appear here.</span>
                                                    </>
                                                ) : (
                                                    <div className="w-full space-y-2">
                                                        {formData.attachments.map(file => (
                                                            <div key={file.url} className="flex items-center gap-3 p-3 bg-white border border-slate-200 shadow-sm rounded-xl group">
                                                                <div className="w-8 h-8 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                                                                    <File size={14} />
                                                                </div>
                                                                <span className="flex-1 text-[12px] font-bold text-slate-800 text-left truncate">{file.name}</span>
                                                                <button onClick={(e) => { e.stopPropagation(); removeAttachment(file.url); }} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"><X size={14} /></button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            <label className="text-[13px] font-bold text-slate-800 flex items-center gap-2">
                                                <LinkIcon size={14} className="text-slate-400" /> Reference Links
                                            </label>
                                            <p className="text-[11px] font-medium text-slate-500 mb-2">Add URLs to inspiration or existing resources.</p>
                                            <div className="flex gap-2">
                                                <div className="relative flex-1">
                                                    <LinkIcon size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                                    <input
                                                        type="url"
                                                        placeholder="https://example.com"
                                                        value={linkInput}
                                                        onChange={e => setLinkInput(e.target.value)}
                                                        onKeyDown={e => e.key === 'Enter' && addLink()}
                                                        className="w-full h-11 pl-9 pr-4 bg-white border border-slate-200 rounded-xl text-[13px] font-medium text-slate-800 focus:border-brand-primary transition-all outline-none placeholder:text-slate-300"
                                                    />
                                                </div>
                                                <button
                                                    onClick={addLink}
                                                    className="h-11 px-5 rounded-xl border border-slate-200 bg-white font-bold text-xs text-slate-700 hover:bg-slate-50 transition-all active:scale-[0.98] cursor-pointer shadow-sm"
                                                >
                                                    Add
                                                </button>
                                            </div>
                                            <div className="flex flex-wrap gap-2 pt-2">
                                                {formData.links.map((link, index) => (
                                                    <span key={index} className="px-3 py-1.5 bg-slate-50 text-[11px] font-bold text-slate-700 rounded-lg flex items-center gap-2 border border-slate-200 shadow-sm">
                                                        <LinkIcon size={12} className="text-slate-400" />
                                                        <span className="max-w-[150px] truncate">{link}</span>
                                                        <button onClick={() => removeLink(index)} className="text-slate-400 hover:text-rose-500"><X size={12} /></button>
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {currentStep === 5 && (
                                <motion.div
                                    key="step5"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className="space-y-6"
                                >
                                    <div className="bg-[#FBFCFF] border border-slate-100 rounded-2xl p-6 relative overflow-hidden shadow-sm">
                                        <div className="flex items-center justify-between mb-5">
                                            <div className="flex flex-wrap gap-2">
                                                <span className="px-3 py-1 bg-brand-primary/10 text-brand-primary text-[11px] font-bold rounded-lg border border-brand-primary/20">{formData.category}</span>
                                                <span className="px-3 py-1 bg-slate-50 text-slate-700 text-[11px] font-bold rounded-lg border border-slate-200">{formData.subCategory}</span>
                                            </div>
                                            <button onClick={() => setCurrentStep(1)} className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 text-slate-400 hover:text-brand-primary hover:bg-brand-primary/10 transition-colors shrink-0">
                                                <Edit2 size={14} />
                                            </button>
                                        </div>

                                        <h2 className="text-xl sm:text-2xl font-bold text-[#0A0A0A] mb-6 tracking-tight leading-snug break-words break-all">
                                            {formData.title}
                                        </h2>

                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                                            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative group">
                                                <button onClick={() => setCurrentStep(3)} className="absolute top-3 right-3 text-slate-300 hover:text-brand-primary opacity-0 group-hover:opacity-100 transition-all"><Edit2 size={12} /></button>
                                                <div className="flex items-center gap-2 mb-1.5">
                                                    <IndianRupee size={12} className="text-slate-400" />
                                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Budget</span>
                                                </div>
                                                <span className="block text-[15px] font-bold text-[#0A0A0A] mb-1">₹{formData.budgetMin} - ₹{formData.budgetMax}</span>
                                                <span className="text-[11px] font-medium text-slate-500">{formData.budgetType === 'fixed' ? 'Fixed Price' : 'Hourly Rate'}</span>
                                            </div>
                                            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative group">
                                                <button onClick={() => setCurrentStep(3)} className="absolute top-3 right-3 text-slate-300 hover:text-brand-primary opacity-0 group-hover:opacity-100 transition-all"><Edit2 size={12} /></button>
                                                <div className="flex items-center gap-2 mb-1.5">
                                                    <Circle size={12} className="text-slate-400" />
                                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Timeline</span>
                                                </div>
                                                <span className="block text-[15px] font-bold text-[#0A0A0A] mb-1">{formData.durationDays} Days</span>
                                                <span className="text-[11px] font-medium text-slate-500">Est. Duration</span>
                                            </div>
                                            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative group">
                                                <button onClick={() => setCurrentStep(2)} className="absolute top-3 right-3 text-slate-300 hover:text-brand-primary opacity-0 group-hover:opacity-100 transition-all"><Edit2 size={12} /></button>
                                                <div className="flex items-center gap-2 mb-1.5">
                                                    <User size={12} className="text-slate-400" />
                                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Expertise</span>
                                                </div>
                                                <span className="block text-[15px] font-bold text-[#0A0A0A] mb-1">{formData.experienceLevel}</span>
                                                <span className="text-[11px] font-medium text-slate-500">Required Level</span>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8 pt-6 border-t border-slate-200">
                                            <div className="space-y-3 relative group">
                                                <div className="flex items-center justify-between">
                                                    <span className="block text-[13px] font-bold text-slate-800">Project Description</span>
                                                    <button onClick={() => setCurrentStep(2)} className="text-slate-300 hover:text-brand-primary opacity-0 group-hover:opacity-100 transition-all"><Edit2 size={14} /></button>
                                                </div>
                                                <p className="text-[13px] font-medium text-slate-600 leading-relaxed whitespace-pre-wrap break-words break-all">
                                                    {formData.description}
                                                </p>
                                            </div>
                                            <div className="space-y-8">
                                                <div className="space-y-3 relative group">
                                                    <div className="flex items-center justify-between">
                                                        <span className="block text-[13px] font-bold text-slate-800">Required Skills</span>
                                                        <button onClick={() => setCurrentStep(2)} className="text-slate-300 hover:text-brand-primary opacity-0 group-hover:opacity-100 transition-all"><Edit2 size={14} /></button>
                                                    </div>
                                                    <div className="flex flex-wrap gap-2">
                                                        {formData.skillsRequired.map(skill => (
                                                            <span key={skill} className="px-2.5 py-1.5 bg-slate-100 text-slate-700 text-[11px] font-bold rounded-lg border border-slate-200/60">{skill}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                                {(formData.attachments.length > 0 || formData.links.length > 0) && (
                                                    <div className="space-y-3 relative group">
                                                        <div className="flex items-center justify-between">
                                                            <span className="block text-[13px] font-bold text-slate-800">Attachments & Links</span>
                                                            <button onClick={() => setCurrentStep(4)} className="text-slate-300 hover:text-brand-primary opacity-0 group-hover:opacity-100 transition-all"><Edit2 size={14} /></button>
                                                        </div>
                                                        <div className="flex flex-col gap-2">
                                                            {formData.attachments.map(file => (
                                                                <div key={file.url} className="flex items-center gap-3 p-2.5 bg-white border border-slate-200 shadow-sm rounded-xl">
                                                                    <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 flex items-center justify-center shrink-0">
                                                                        <File size={14} />
                                                                    </div>
                                                                    <span className="flex-1 text-[12px] font-bold text-slate-700 truncate">{file.name}</span>
                                                                </div>
                                                            ))}
                                                            {formData.links.map(link => (
                                                                <div key={link} className="flex items-center gap-3 p-2.5 bg-white border border-slate-200 shadow-sm rounded-xl">
                                                                    <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 flex items-center justify-center shrink-0">
                                                                        <LinkIcon size={14} />
                                                                    </div>
                                                                    <span className="flex-1 text-[12px] font-bold text-slate-700 truncate">{link}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* QA Box */}
                                    <div className="p-5 border border-brand-primary/15 bg-gradient-to-r from-brand-primary/5 to-purple-50/40 rounded-2xl flex items-start sm:items-center gap-4">
                                        <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-brand-primary shrink-0">
                                            <ShieldCheck size={20} />
                                        </div>
                                        <div>
                                            <h4 className="text-[13px] font-bold text-slate-800 mb-0.5">Quality Assurance Promise</h4>
                                            <p className="text-[11.5px] font-medium text-slate-600 leading-relaxed">Our team will review your project within 24 hours to ensure it meets our marketplace standards and attracts the best talent.</p>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Footer Actions */}
                    <div className="px-6 sm:px-10 py-6 border-t border-slate-100 bg-white relative z-10 flex flex-col gap-4">
                        {submitError && (
                            <div className="bg-rose-50 text-rose-600 text-[13px] font-bold p-3 rounded-xl border border-rose-100 flex items-center justify-center">
                                {submitError}
                            </div>
                        )}
                        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-4">
                            {currentStep === 1 ? (
                                <button
                                    onClick={() => router.push('/client/dashboard')}
                                    className="flex items-center justify-center sm:justify-start gap-1.5 text-[13px] font-bold text-slate-500 hover:text-slate-900 transition-all cursor-pointer h-11"
                                >
                                    <X size={16} className="text-slate-400" /> Cancel
                                </button>
                            ) : (
                                <button
                                    onClick={handleBack}
                                    className="flex items-center justify-center sm:justify-start gap-1.5 text-[13px] font-bold text-slate-500 hover:text-slate-900 transition-all cursor-pointer h-11"
                                >
                                    <ArrowLeft size={16} className="text-slate-400" /> Previous
                                </button>
                            )}

                            <button
                                onClick={handleNext}
                                disabled={isLoading}
                                className="h-11 px-8 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-[14px] flex items-center justify-center sm:justify-start gap-2 shadow-sm transition-all active:scale-95 disabled:opacity-70 disabled:scale-100 cursor-pointer w-full sm:w-auto"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" /> Processing...
                                    </>
                                ) : currentStep === 5 ? (
                                    editId ? 'Update Project' : 'Publish Project'
                                ) : (
                                    'Continue'
                                )}
                                {!isLoading && (currentStep === 5 ? null : <ArrowRight size={16} />)}
                            </button>
                        </div>
                    </div>
                </motion.div>

                {/* Page Footer */}
                <div className="mt-8 mb-4 flex flex-col sm:flex-row items-center justify-between text-[11px] font-medium text-slate-400 w-full px-2">
                    <span>© 2024 FreelanceHub. All rights reserved.</span>
                    <div className="flex items-center gap-3 mt-3 sm:mt-0">
                        <a href="#" className="hover:text-slate-600 transition-colors">Help Center</a>
                        <span>&middot;</span>
                        <a href="#" className="hover:text-slate-600 transition-colors">Terms of Service</a>
                        <span>&middot;</span>
                        <a href="#" className="hover:text-slate-600 transition-colors">Privacy Policy</a>
                    </div>
                </div>
            </div>
        </div>
    );
}
