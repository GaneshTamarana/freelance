"use client";

import React, { useState, useEffect } from "react";
import {
    ArrowLeft, Plus, Trash2,
    Check, Sparkles, Image as ImageIcon,
    Loader2, Upload
} from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import SellerWorkspaceHeader from "@/app/seller/components/layout/SellerWorkspaceHeader";
import { CATEGORIES } from "@/app/_shared/constants";
import { freelanceApi } from "@/lib/freelance-api";
import { uploadFile } from "@/lib/upload-utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export default function EditPortfolioProjectPage() {
    const router = useRouter();
    const { id } = useParams();
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState(CATEGORIES[0] || "Programming & Tech");
    const [clientName, setClientName] = useState("");
    const [description, setDescription] = useState("");
    const [projectUrl, setProjectUrl] = useState("");
    const [skills, setSkills] = useState<string[]>([]);
    const [newSkill, setNewSkill] = useState("");
    const [heroImage, setHeroImage] = useState<string>("");
    const [galleryImages, setGalleryImages] = useState<string[]>([]);
    const [imageUploading, setImageUploading] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const queryClient = useQueryClient();

    useEffect(() => {
        const fetchProject = async () => {
            try {
                const profile = await freelanceApi.getMyProfile();
                const found = profile.portfolio?.find((p: any) => (p._id || p.id) === id);
                if (!found) {
                    toast.error("Project not found");
                    router.push("/seller/profile");
                    return;
                }

                setTitle(found.title || "");
                setCategory(found.category || CATEGORIES[0]);
                setClientName(found.clientName || "");
                setDescription(found.description || "");
                setProjectUrl(found.projectUrl || found.link || "");
                setSkills(found.skills || found.tags || []);
                setHeroImage(found.imageUrl || found.image || found.images?.[0] || "");
                setGalleryImages(found.images && found.images.length > 1 ? found.images.slice(1) : (found.showcaseImages || []));
            } catch (err) {
                toast.error("Failed to load project details");
                router.push("/seller/profile");
            } finally {
                setIsLoading(false);
            }
        };

        if (id) fetchProject();
    }, [id, router]);

    const editMutation = useMutation({
        mutationFn: (data: any) => freelanceApi.updatePortfolioItem(id as string, data),
        onSuccess: () => {
            toast.success("Portfolio project updated successfully!");
            queryClient.invalidateQueries({ queryKey: ["seller-profile", "me"] });
            router.push(`/seller/portfolio-project/${id}`);
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || "Failed to update project.");
        }
    });

    const handleAddSkill = () => {
        if (newSkill.trim() && !skills.includes(newSkill.trim())) {
            setSkills([...skills, newSkill.trim()]);
            setNewSkill("");
        }
    };

    const handleRemoveSkill = (skillToRemove: string) => {
        setSkills(skills.filter(s => s !== skillToRemove));
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isGallery = false) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setImageUploading(true);
            const uploaded = await uploadFile(file);
            if (isGallery) {
                setGalleryImages(prev => [...prev, uploaded.secure_url]);
            } else {
                setHeroImage(uploaded.secure_url);
            }
            toast.success("Image uploaded successfully!");
        } catch {
            toast.error("Failed to upload image.");
        } finally {
            setImageUploading(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) {
            toast.error("Please enter a project title.");
            return;
        }

        const images = heroImage ? [heroImage, ...galleryImages] : galleryImages;

        editMutation.mutate({
            title: title.trim(),
            category,
            description: description.trim(),
            imageUrl: heroImage || images[0] || "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop",
            images,
            clientName: clientName.trim(),
            projectUrl: projectUrl.trim(),
            skills
        });
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#F4F6F9] dark:bg-zinc-950 flex items-center justify-center pt-[80px]">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                    <p className="text-caption font-semibold text-slate-500 dark:text-zinc-400">Loading project data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F4F6F9] dark:bg-zinc-950 font-plus-jakarta font-sans pb-20 text-slate-900 dark:text-zinc-100">
            <SellerWorkspaceHeader />

            <div className="max-w-[1000px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-[80px]">

                {/* ── Minimal Unboxed Header ── */}
                <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <button
                                onClick={() => router.push(`/seller/portfolio-project/${id}`)}
                                className="text-body-sm font-semibold text-slate-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1 transition-colors cursor-pointer"
                            >
                                <ArrowLeft size={14} />
                                <span>Project</span>
                            </button>
                            <span className="text-slate-300 dark:text-zinc-700">/</span>
                            <span className="text-caption font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 rounded uppercase tracking-wider">
                                Edit
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                            Edit Portfolio Project
                        </h1>
                        <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                            Update your project information, screenshots, and live demo links.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => router.push(`/seller/portfolio-project/${id}`)}
                            className="h-10 px-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={editMutation.isPending}
                            className="h-10 px-5 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-bold shadow-xs shadow-blue-500/20 cursor-pointer"
                        >
                            {editMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                            <span>Save Changes</span>
                        </button>
                    </div>
                </div>

                {/* ── Form Card ── */}
                <form onSubmit={handleSubmit} className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-2xs space-y-6">

                    {/* Title & Category */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-1.5">
                            <label className="text-body-sm font-bold text-slate-800 dark:text-zinc-200">
                                Project Title <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. Modern E-Commerce Platform"
                                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                                required
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-body-sm font-bold text-slate-800 dark:text-zinc-200">
                                Category
                            </label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                            >
                                {CATEGORIES.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Client & Live Link */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-1.5">
                            <label className="text-body-sm font-bold text-slate-800 dark:text-zinc-200">
                                Client / Industry
                            </label>
                            <input
                                type="text"
                                value={clientName}
                                onChange={(e) => setClientName(e.target.value)}
                                placeholder="e.g. Fintech Startup, Healthtech"
                                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-body-sm font-bold text-slate-800 dark:text-zinc-200">
                                Live Project URL
                            </label>
                            <input
                                type="url"
                                value={projectUrl}
                                onChange={(e) => setProjectUrl(e.target.value)}
                                placeholder="https://myproject.com or Figma link"
                                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                            />
                        </div>
                    </div>

                    {/* Description */}
                    <div className="space-y-1.5">
                        <label className="text-body-sm font-bold text-slate-800 dark:text-zinc-200">
                            Project Description
                        </label>
                        <textarea
                            rows={4}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Describe what you built, the challenges you solved, and the final results achieved..."
                            className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm focus:outline-none focus:border-blue-500 transition-colors resize-none leading-relaxed"
                        />
                    </div>

                    {/* Hero Image */}
                    <div className="space-y-2">
                        <label className="text-body-sm font-bold text-slate-800 dark:text-zinc-200">
                            Main Cover Image
                        </label>
                        {heroImage ? (
                            <div className="relative aspect-[16/9] max-h-60 rounded-xl overflow-hidden border border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800">
                                <img src={heroImage} alt="Cover Preview" className="w-full h-full object-cover" />
                                <button
                                    type="button"
                                    onClick={() => setHeroImage("")}
                                    className="absolute top-2.5 right-2.5 p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors cursor-pointer"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        ) : (
                            <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-200 dark:border-zinc-700 rounded-xl cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 transition-colors bg-slate-50/50 dark:bg-zinc-800/30">
                                <Upload className="w-6 h-6 text-slate-400 mb-2" />
                                <span className="text-xs font-bold text-slate-700 dark:text-zinc-300">Upload Cover Image</span>
                                <span className="text-[11px] text-slate-400 mt-0.5">PNG, JPG, WebP up to 10MB</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleFileUpload(e, false)}
                                    disabled={imageUploading}
                                    className="hidden"
                                />
                            </label>
                        )}
                    </div>

                    {/* Skills & Technologies */}
                    <div className="space-y-2">
                        <label className="text-body-sm font-bold text-slate-800 dark:text-zinc-200">
                            Skills & Tags
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={newSkill}
                                onChange={(e) => setNewSkill(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSkill(); } }}
                                placeholder="e.g. React, Next.js, Figma"
                                className="flex-1 h-10 px-3.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                            />
                            <button
                                type="button"
                                onClick={handleAddSkill}
                                className="h-10 px-4 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                            >
                                Add Tag
                            </button>
                        </div>

                        {skills.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-2">
                                {skills.map(skill => (
                                    <span
                                        key={skill}
                                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-md text-xs font-bold"
                                    >
                                        {skill}
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveSkill(skill)}
                                            className="hover:text-blue-800 dark:hover:text-blue-200"
                                        >
                                            ×
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Gallery Images */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                        <label className="text-body-sm font-bold text-slate-800 dark:text-zinc-200">
                            Additional Showcase Screenshots ({galleryImages.length})
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {galleryImages.map((img, idx) => (
                                <div key={idx} className="relative aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-zinc-700">
                                    <img src={img} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                                    <button
                                        type="button"
                                        onClick={() => setGalleryImages(galleryImages.filter((_, i) => i !== idx))}
                                        className="absolute top-1.5 right-1.5 p-1 bg-black/60 text-white rounded-full hover:bg-black/80"
                                    >
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                            ))}
                            <label className="flex flex-col items-center justify-center aspect-video border-2 border-dashed border-slate-200 dark:border-zinc-700 rounded-lg cursor-pointer hover:border-blue-400 transition-colors bg-slate-50/50 dark:bg-zinc-800/30">
                                <Plus className="w-4 h-4 text-slate-400 mb-1" />
                                <span className="text-[11px] font-bold text-slate-600 dark:text-zinc-300">Add Screenshot</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleFileUpload(e, true)}
                                    disabled={imageUploading}
                                    className="hidden"
                                />
                            </label>
                        </div>
                    </div>

                </form>

            </div>
        </div>
    );
}
