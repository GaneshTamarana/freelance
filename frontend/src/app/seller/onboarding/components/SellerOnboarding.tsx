import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Users, Zap, Layout, Camera, Briefcase, Plus, X, Trash2, ArrowRight, ArrowLeft, CreditCard, Landmark, ShieldCheck, Check, Sparkles, Upload, Info, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { freelanceApi } from '@/lib/freelance-api';

interface SellerOnboardingProps {
    onboardingStep: number;
    setOnboardingStep: (step: number) => void;
    profTitle: string;
    setProfTitle: (val: string) => void;
    bio: string;
    setBio: (val: string) => void;
    newSkill: string;
    setNewSkill: (val: string) => void;
    addSkill: (e: React.KeyboardEvent) => void;
    skillsList: string[];
    setSkillsList: React.Dispatch<React.SetStateAction<string[]>>;
    removeSkill: (skill: string) => void;
    handleSaveProfile: (redirect: "create-gig" | "dashboard") => void;
    termsAccepted: boolean;
    setTermsAccepted: (val: boolean) => void;
    isSubmitting: boolean;
    handleDeleteAccount: () => void;
    onCancel: () => void;

    // Payout props
    payoutMethod: 'upi' | 'bank';
    setPayoutMethod: (val: 'upi' | 'bank') => void;
    upiId: string;
    setUpiId: (val: string) => void;
    accountNumber: string;
    setAccountNumber: (val: string) => void;
    ifsc: string;
    setIfsc: (val: string) => void;
    holderName: string;
    setHolderName: (val: string) => void;
    handleSavePayout: () => void;
    refetchProfile: () => void;
    profileData: any;
}

const POPULAR_SKILLS = ["React", "Node.js", "Next.js", "NestJS", "MongoDB", "UI Design", "Figma", "TypeScript", "Python", "Tailwind CSS"];

export default function SellerOnboarding({
    onboardingStep,
    setOnboardingStep,
    profTitle,
    setProfTitle,
    bio,
    setBio,
    newSkill,
    setNewSkill,
    addSkill,
    skillsList,
    setSkillsList,
    removeSkill,
    handleSaveProfile,
    termsAccepted,
    setTermsAccepted,
    isSubmitting,
    handleDeleteAccount,
    onCancel,

    payoutMethod,
    setPayoutMethod,
    upiId,
    setUpiId,
    accountNumber,
    setAccountNumber,
    ifsc,
    setIfsc,
    holderName,
    setHolderName,
    handleSavePayout,
    refetchProfile,
    profileData
}: SellerOnboardingProps) {
    // Dynamic Portfolio States
    const [portTitle, setPortTitle] = useState('');
    const [portDesc, setPortDesc] = useState('');
    const [portLink, setPortLink] = useState('');
    const [portCat, setPortCat] = useState('Web Development');
    const [portImage, setPortImage] = useState<string | null>(null);
    const [isAddingPortfolio, setIsAddingPortfolio] = useState(false);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [isDragActive, setIsDragActive] = useState(false);

    // Collapsible Settings
    const [showDangerZone, setShowDangerZone] = useState(false);

    // Calculations for Profile Strength
    const calculateProfileStrength = () => {
        let score = 0;
        if (profTitle.trim()) score += 15;
        if (bio.trim().length >= 30) score += 15;
        if (skillsList.length > 0) score += 20;
        if (profileData?.portfolio && profileData.portfolio.length > 0) score += 30;
        if (profileData?.payoutMethod || (upiId && payoutMethod === 'upi') || (accountNumber && ifsc && holderName && payoutMethod === 'bank')) score += 20;
        return score;
    };

    const strength = calculateProfileStrength();
    const progressPercentage = onboardingStep * 20;

    // Validation checks
    const isStep1Valid = profTitle.trim().length >= 5 && bio.trim().length >= 30;
    const isStep2Valid = skillsList.length >= 1;
    const isStep4Valid = payoutMethod === 'upi' ? (upiId.includes('@') && upiId.length > 3) : (accountNumber.trim().length > 5 && ifsc.trim().length === 11 && holderName.trim().length > 2);

    // Dynamic checks for tips
    const hasEnoughBio = bio.trim().length >= 50;
    const mentionsNiche = profTitle.trim().length >= 5;
    const mentionsOutcomes = bio.toLowerCase().includes('outcome') || bio.toLowerCase().includes('result') || bio.toLowerCase().includes('deliver') || bio.toLowerCase().includes('increase') || bio.toLowerCase().includes('client') || bio.toLowerCase().includes('experience');

    // Skill Toggling
    const handleTogglePopularSkill = (skill: string) => {
        if (skillsList.includes(skill)) {
            removeSkill(skill);
        } else {
            setSkillsList(prev => [...prev, skill]);
        }
    };

    // Portfolio Image upload handler
    const handlePortfolioImageUpload = async (file: File) => {
        setIsUploadingImage(true);
        const tid = toast.loading("Uploading project image...");
        try {
            const { url } = await freelanceApi.uploadImage(file);
            setPortImage(url);
            toast.success("Image uploaded successfully!", { id: tid });
        } catch (error) {
            toast.error("Failed to upload image.", { id: tid });
        } finally {
            setIsUploadingImage(false);
        }
    };

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setIsDragActive(true);
        } else if (e.type === "dragleave") {
            setIsDragActive(false);
        }
    };

    const handleDrop = async (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            await handlePortfolioImageUpload(e.dataTransfer.files[0]);
        }
    };

    const handleAddPortfolioItem = async () => {
        if (!portTitle.trim()) {
            toast.error("Portfolio item title is required.");
            return;
        }
        setIsAddingPortfolio(true);
        try {
            await freelanceApi.addPortfolioItem({
                title: portTitle.trim(),
                description: portDesc.trim(),
                projectUrl: portLink.trim(),
                category: portCat,
                images: portImage ? [portImage] : []
            });
            toast.success("Portfolio item added!");
            setPortTitle('');
            setPortDesc('');
            setPortLink('');
            setPortImage(null);
            refetchProfile();
        } catch (error) {
            toast.error("Failed to add portfolio item.");
        } finally {
            setIsAddingPortfolio(false);
        }
    };

    const handleRemovePortfolioItem = async (itemId: string) => {
        if (!itemId) return;
        if (!window.confirm("Are you sure you want to delete this portfolio item?")) return;
        try {
            await freelanceApi.removePortfolioItem(itemId);
            toast.success("Portfolio item removed!");
            refetchProfile();
        } catch (error) {
            toast.error("Failed to remove portfolio item.");
        }
    };

    return (
        <motion.div
            key="onboarding"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full bg-[#F9FAFB] py-6 sm:py-12 md:py-16 flex flex-col items-center px-4"
        >
            {/* Onboarding Wizard Card Container */}
            <div className="w-full max-w-[800px] bg-white border border-[#EAEAEA] rounded-[20px] shadow-[0_4px_24px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col">
                
                {/* Compact Horizontal Progress Bar Header */}
                <div className="border-b border-[#EAEAEA] px-6 py-4 bg-white flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <span className="text-[12px] font-bold text-gray-500 tracking-tight">Seller Setup</span>
                        <span className="text-[12px] font-bold text-indigo-600">Step {onboardingStep} of 5 ({progressPercentage}%)</span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                        <motion.div 
                            className="h-full bg-indigo-600 rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${progressPercentage}%` }}
                            transition={{ duration: 0.4 }}
                        />
                    </div>
                </div>

                <AnimatePresence mode="wait">
                    {onboardingStep < 5 ? (
                        <div className="grid grid-cols-12 md:divide-x md:divide-[#EAEAEA] min-h-[460px]">
                            
                            {/* Left Column: Form Setup (col-span 7) */}
                            <div className="col-span-12 md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                                <motion.div
                                    key={`step-form-${onboardingStep}`}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 10 }}
                                    transition={{ duration: 0.2 }}
                                    className="space-y-6"
                                >
                                    {/* STEP 1: Profile */}
                                    {onboardingStep === 1 && (
                                        <div className="space-y-5">
                                            <div>
                                                <h3 className="text-lg font-bold text-gray-900 tracking-tight">Personal information</h3>
                                                <p className="text-xs text-gray-400 mt-0.5">Let's craft your professional appearance.</p>
                                            </div>
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">Professional title</label>
                                                <input
                                                    type="text"
                                                    value={profTitle}
                                                    onChange={(e) => setProfTitle(e.target.value)}
                                                    placeholder="e.g. Senior Full-stack Developer | UI/UX Designer"
                                                    className="w-full bg-gray-50/50 border border-gray-200 rounded-xl py-3 px-4 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white transition-all placeholder:text-gray-400"
                                                />
                                                {profTitle && profTitle.trim().length < 5 && (
                                                    <span className="text-[10px] text-amber-600 font-medium">Title should be at least 5 characters.</span>
                                                )}
                                            </div>
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">Professional bio</label>
                                                <textarea
                                                    rows={5}
                                                    value={bio}
                                                    onChange={(e) => setBio(e.target.value)}
                                                    placeholder="Tell us about yourself, your experience, and the values you bring to clients..."
                                                    className="w-full bg-gray-50/50 border border-gray-200 rounded-xl py-3 px-4 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white transition-all placeholder:text-gray-400 resize-none leading-relaxed"
                                                />
                                                {bio && bio.trim().length < 30 && (
                                                    <span className="text-[10px] text-amber-600 font-medium">Bio should be at least 30 characters.</span>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* STEP 2: Skills */}
                                    {onboardingStep === 2 && (
                                        <div className="space-y-5">
                                            <div>
                                                <h3 className="text-lg font-bold text-gray-900 tracking-tight">Expertise & skills</h3>
                                                <p className="text-xs text-gray-400 mt-0.5">Add skills to help clients match services with you.</p>
                                            </div>
                                            <div className="flex flex-col gap-2.5">
                                                <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">Your skills (Press Enter to add)</label>
                                                <div className="relative">
                                                    <Plus className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                                                    <input
                                                        type="text"
                                                        value={newSkill}
                                                        onChange={(e) => setNewSkill(e.target.value)}
                                                        onKeyDown={addSkill}
                                                        placeholder="e.g. React, Figma, Python..."
                                                        className="w-full bg-gray-50/50 border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white transition-all placeholder:text-gray-400"
                                                    />
                                                </div>

                                                <div className="space-y-2">
                                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Popular skills</span>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {POPULAR_SKILLS.map(skill => {
                                                            const isSelected = skillsList.includes(skill);
                                                            return (
                                                                <button
                                                                    key={skill}
                                                                    type="button"
                                                                    onClick={() => handleTogglePopularSkill(skill)}
                                                                    className={`px-3 py-1.5 rounded-full text-[10px] font-bold uppercase transition-all ${isSelected ? 'bg-indigo-600 text-white shadow-sm' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                                                                >
                                                                    {skill} {isSelected ? '✓' : '+'}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                {skillsList.length > 0 && (
                                                    <div className="space-y-2 pt-2">
                                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Selected skills</span>
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {skillsList.map(skill => (
                                                                <span key={skill} className="flex items-center gap-1 px-3 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-bold uppercase rounded-lg border border-indigo-100">
                                                                    {skill}
                                                                    <button type="button" onClick={() => removeSkill(skill)} className="hover:text-rose-500 transition-colors">
                                                                        <X size={12} />
                                                                    </button>
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* STEP 3: Portfolio */}
                                    {onboardingStep === 3 && (
                                        <div className="space-y-4">
                                            <div>
                                                <h3 className="text-lg font-bold text-gray-900 tracking-tight">Portfolio showcase</h3>
                                                <p className="text-xs text-gray-400 mt-0.5">Showcase your past projects and build instant trust.</p>
                                            </div>
                                            
                                            <div className="space-y-3">
                                                {/* Drag and Drop Cover Upload Area */}
                                                <div 
                                                    onDragEnter={handleDrag}
                                                    onDragOver={handleDrag}
                                                    onDragLeave={handleDrag}
                                                    onDrop={handleDrop}
                                                    onClick={() => document.getElementById("port-img-upload")?.click()}
                                                    className={`relative border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${isDragActive ? 'border-indigo-600 bg-indigo-50/20' : 'border-gray-200 bg-gray-50/50 hover:bg-gray-50'}`}
                                                >
                                                    {portImage ? (
                                                        <div className="relative w-full aspect-[21/9] rounded-lg overflow-hidden">
                                                            <img src={portImage} alt="Portfolio Cover" className="w-full h-full object-cover" />
                                                            <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                                                                <span className="text-[10px] font-bold text-white bg-black/60 px-3 py-1 rounded-full uppercase tracking-wider">Change Image</span>
                                                            </div>
                                                            <button 
                                                                onClick={(e) => { e.stopPropagation(); setPortImage(null); }}
                                                                className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white flex items-center justify-center text-rose-500 shadow-sm hover:bg-rose-500 hover:text-white transition-all z-10"
                                                            >
                                                                <X size={12} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-gray-400 shadow-sm">
                                                                {isUploadingImage ? <div className="w-3.5 h-3.5 border-2 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin" /> : <Upload size={16} />}
                                                            </div>
                                                            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Drag & drop or upload image</span>
                                                            <span className="text-[9px] text-gray-400">Supports JPG, PNG, WEBP</span>
                                                        </>
                                                    )}
                                                    <input 
                                                        id="port-img-upload" 
                                                        type="file" 
                                                        className="hidden" 
                                                        accept="image/*"
                                                        onChange={async (e) => {
                                                            const file = e.target.files?.[0];
                                                            if (file) await handlePortfolioImageUpload(file);
                                                        }}
                                                    />
                                                </div>

                                                <div className="grid grid-cols-2 gap-3">
                                                    <div className="flex flex-col gap-1">
                                                        <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">Project title *</label>
                                                        <input
                                                            type="text"
                                                            value={portTitle}
                                                            onChange={(e) => setPortTitle(e.target.value)}
                                                            placeholder="e.g. SalesSavvy"
                                                            className="w-full bg-gray-50/50 border border-gray-200 rounded-xl py-2.5 px-3.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white transition-all placeholder:text-gray-400"
                                                        />
                                                    </div>
                                                    <div className="flex flex-col gap-1">
                                                        <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">Category</label>
                                                        <select
                                                            value={portCat}
                                                            onChange={(e) => setPortCat(e.target.value)}
                                                            className="w-full bg-gray-50/50 border border-gray-200 rounded-xl py-2.5 px-3.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white transition-all cursor-pointer"
                                                        >
                                                            <option value="Web Development">Web Development</option>
                                                            <option value="Mobile Apps">Mobile Apps</option>
                                                            <option value="UI/UX Design">UI/UX Design</option>
                                                            <option value="Content Writing">Content Writing</option>
                                                            <option value="Video Editing">Video Editing</option>
                                                            <option value="Teaching & Mentoring">Teaching & Mentoring</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col gap-1">
                                                    <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">Project link</label>
                                                    <input
                                                        type="text"
                                                        value={portLink}
                                                        onChange={(e) => setPortLink(e.target.value)}
                                                        placeholder="e.g. https://github.com/..."
                                                        className="w-full bg-gray-50/50 border border-gray-200 rounded-xl py-2.5 px-3.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white transition-all placeholder:text-gray-400"
                                                    />
                                                </div>

                                                <div className="flex flex-col gap-1">
                                                    <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">Description</label>
                                                    <textarea
                                                        rows={2}
                                                        value={portDesc}
                                                        onChange={(e) => setPortDesc(e.target.value)}
                                                        placeholder="e.g. E-commerce platform built with Next.js & Stripe."
                                                        className="w-full bg-gray-50/50 border border-gray-200 rounded-xl py-2.5 px-3.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white transition-all placeholder:text-gray-400 resize-none"
                                                    />
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={handleAddPortfolioItem}
                                                    disabled={isAddingPortfolio || !portTitle.trim()}
                                                    className="w-full py-2 bg-black hover:bg-indigo-600 text-white font-bold text-[10px] uppercase tracking-wider rounded-xl transition-all disabled:opacity-40 flex items-center justify-center gap-1.5"
                                                >
                                                    {isAddingPortfolio ? (
                                                        <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                                                    ) : (
                                                        <Plus size={12} strokeWidth={2.5} />
                                                    )}
                                                    + Add Another Project
                                                </button>
                                            </div>

                                            {profileData?.portfolio && profileData.portfolio.length > 0 && (
                                                <div className="space-y-1.5 pt-2 border-t border-gray-100">
                                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Added projects ({profileData.portfolio.length})</span>
                                                    <div className="grid grid-cols-1 gap-1.5 max-h-[120px] overflow-y-auto pr-1">
                                                        {profileData.portfolio.map((item: any) => (
                                                            <div key={item._id} className="bg-gray-50 border border-gray-150 rounded-xl py-2 px-3 flex justify-between items-center text-xs">
                                                                <div className="min-w-0">
                                                                    <h5 className="font-bold text-gray-900 truncate leading-none mb-0.5">{item.title}</h5>
                                                                    <span className="text-[9px] font-semibold text-indigo-600 uppercase tracking-wider leading-none">{item.category}</span>
                                                                </div>
                                                                <button 
                                                                    type="button"
                                                                    onClick={() => handleRemovePortfolioItem(item._id)}
                                                                    className="text-gray-400 hover:text-rose-500 transition-colors p-1"
                                                                >
                                                                    <Trash2 size={12} />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* STEP 4: Payout */}
                                    {onboardingStep === 4 && (
                                        <div className="space-y-5">
                                            <div>
                                                <h3 className="text-lg font-bold text-gray-900 tracking-tight">Payout settings</h3>
                                                <p className="text-xs text-gray-400 mt-0.5">Secure your withdrawals and earnings routing.</p>
                                            </div>

                                            {/* UPI Recommended Alert */}
                                            <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 flex gap-3">
                                                <span className="text-indigo-600 text-sm">⚡</span>
                                                <div className="text-left">
                                                    <span className="text-[11px] font-bold text-indigo-900 block">Recommended: UPI ⚡</span>
                                                    <p className="text-[10px] font-semibold text-indigo-600 mt-0.5 leading-normal">
                                                        Fastest withdrawals with zero bank verification delay.
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex gap-2 p-1 bg-gray-50 rounded-xl border border-gray-200">
                                                <button
                                                    type="button"
                                                    onClick={() => setPayoutMethod('upi')}
                                                    className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${payoutMethod === 'upi' ? 'bg-white text-indigo-600 shadow-sm border border-gray-200/50' : 'text-gray-500 hover:text-gray-800'}`}
                                                >
                                                    UPI Address
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setPayoutMethod('bank')}
                                                    className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${payoutMethod === 'bank' ? 'bg-white text-indigo-600 shadow-sm border border-gray-200/50' : 'text-gray-500 hover:text-gray-800'}`}
                                                >
                                                    Bank Account
                                                </button>
                                            </div>

                                            <div className="min-h-[140px]">
                                                {payoutMethod === 'upi' ? (
                                                    <div className="flex flex-col gap-1.5">
                                                        <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">UPI ID *</label>
                                                        <input
                                                            type="text"
                                                            value={upiId}
                                                            onChange={(e) => setUpiId(e.target.value)}
                                                            placeholder="e.g. yourname@upi"
                                                            className="w-full bg-gray-50/50 border border-gray-200 rounded-xl py-3 px-4 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white transition-all placeholder:text-gray-400"
                                                        />
                                                        {upiId && (!upiId.includes('@') || upiId.length < 4) && (
                                                            <span className="text-[10px] text-amber-600 font-medium">Please enter a valid UPI address (containing @).</span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="space-y-4">
                                                        <div className="flex flex-col gap-1">
                                                            <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">Account holder name *</label>
                                                            <input
                                                                type="text"
                                                                value={holderName}
                                                                onChange={(e) => setHolderName(e.target.value)}
                                                                placeholder="e.g. John Doe"
                                                                className="w-full bg-gray-50/50 border border-gray-200 rounded-xl py-2.5 px-3.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white transition-all placeholder:text-gray-400"
                                                            />
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-3">
                                                            <div className="flex flex-col gap-1">
                                                                <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">IFSC code *</label>
                                                                <input
                                                                    type="text"
                                                                    value={ifsc}
                                                                    onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                                                                    placeholder="e.g. SBIN0001234"
                                                                    className="w-full bg-gray-50/50 border border-gray-200 rounded-xl py-2.5 px-3.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white transition-all placeholder:text-gray-400"
                                                                />
                                                            </div>
                                                            <div className="flex flex-col gap-1">
                                                                <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">Account number *</label>
                                                                <input
                                                                    type="text"
                                                                    value={accountNumber}
                                                                    onChange={(e) => setAccountNumber(e.target.value)}
                                                                    placeholder={accountNumber.startsWith('••••') ? accountNumber : "Enter account number"}
                                                                    className="w-full bg-gray-50/50 border border-gray-200 rounded-xl py-2.5 px-3.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/10 focus:bg-white transition-all placeholder:text-gray-400"
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </motion.div>

                                {/* Footer navigation buttons for Left Column */}
                                <div className="flex items-center justify-between pt-6 mt-8 border-t border-[#EAEAEA]">
                                    {onboardingStep === 1 ? (
                                        <button 
                                            type="button"
                                            onClick={onCancel}
                                            className="text-[10px] font-bold text-gray-400 uppercase tracking-wider hover:text-rose-500 transition-colors flex items-center gap-1.5"
                                        >
                                            ← Discard & exit
                                        </button>
                                    ) : (
                                        <button 
                                            type="button"
                                            onClick={() => setOnboardingStep(onboardingStep - 1)}
                                            className="text-[10px] font-bold text-gray-400 uppercase tracking-wider hover:text-indigo-600 transition-colors flex items-center gap-1.5"
                                        >
                                            ← Back
                                        </button>
                                    )}

                                    {onboardingStep === 4 ? (
                                        <div className="flex items-center gap-3">
                                            <button 
                                                type="button"
                                                onClick={() => setOnboardingStep(5)} 
                                                disabled={isSubmitting}
                                                className="text-[10px] font-bold text-gray-400 uppercase tracking-wider hover:underline hover:text-indigo-600 disabled:opacity-40"
                                            >
                                                Skip for now
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleSavePayout}
                                                disabled={isSubmitting || !isStep4Valid}
                                                className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider shadow-md shadow-indigo-500/20 hover:bg-indigo-700 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                                            >
                                                {isSubmitting ? "Saving…" : "Save & continue →"}
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (onboardingStep === 1 && !isStep1Valid) {
                                                    if (!profTitle.trim()) toast.error("Professional title is required.");
                                                    else if (bio.trim().length < 30) toast.error("Bio must be at least 30 characters.");
                                                    return;
                                                }
                                                if (onboardingStep === 2 && !isStep2Valid) {
                                                    toast.error("Please add or select at least one skill.");
                                                    return;
                                                }
                                                setOnboardingStep(onboardingStep + 1);
                                            }}
                                            disabled={(onboardingStep === 1 && !isStep1Valid) || (onboardingStep === 2 && !isStep2Valid)}
                                            className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider shadow-md shadow-indigo-500/20 hover:bg-indigo-700 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                                        >
                                            Continue →
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Right Column: Tips & Dynamic Visual Aids (col-span 5) */}
                            <div className="col-span-12 md:col-span-5 bg-[#FAFAFA] p-6 sm:p-8 flex flex-col justify-between">
                                <motion.div
                                    key={`step-helper-${onboardingStep}`}
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.2 }}
                                    className="space-y-6 flex-1 flex flex-col justify-between"
                                >
                                    {/* DYNAMIC CARD PREVIEW FOR STEP 3 */}
                                    {onboardingStep === 3 ? (
                                        <div className="space-y-4">
                                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Live Card Preview</span>
                                            
                                            {/* Preview Card */}
                                            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm flex flex-col">
                                                <div className="aspect-[16/10] bg-gradient-to-br from-indigo-500 to-purple-600 relative flex items-center justify-center text-white overflow-hidden">
                                                    {portImage ? (
                                                        <img src={portImage} alt="Preview Cover" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="text-center p-4">
                                                            <Layout size={28} className="mx-auto mb-1.5 opacity-50" />
                                                            <span className="text-[9px] font-bold uppercase tracking-wider opacity-60">No Cover Uploaded</span>
                                                        </div>
                                                    )}
                                                    <div className="absolute top-2.5 right-2.5 bg-indigo-600/90 text-white text-[8px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                                                        Preview
                                                    </div>
                                                </div>
                                                <div className="p-3.5 space-y-1">
                                                    <div className="flex justify-between items-start">
                                                        <span className="text-[8px] font-bold uppercase text-indigo-600 tracking-wider">
                                                            {portCat}
                                                        </span>
                                                    </div>
                                                    <h4 className="font-bold text-xs text-gray-900 truncate">
                                                        {portTitle || "SalesSavvy"}
                                                    </h4>
                                                    <p className="text-[10px] text-gray-400 font-medium line-clamp-2 leading-relaxed">
                                                        {portDesc || "E-commerce Platform"}
                                                    </p>
                                                    {portLink && (
                                                        <div className="text-[9px] font-bold text-indigo-600 truncate mt-2">
                                                            {portLink}
                                                        </div>
                                                    )}
                                                    <div className="pt-2.5 mt-2 border-t border-gray-100 flex items-center justify-between">
                                                        <span className="text-[8px] font-semibold text-gray-400">Instant feedback</span>
                                                        <span className="text-[8px] font-bold text-emerald-600 flex items-center gap-0.5">
                                                            ✓ Ready
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        // STANDARD TIPS PANEL
                                        <div className="space-y-6">
                                            {/* Profile Strength */}
                                            <div className="p-4 bg-indigo-50/30 border border-indigo-100/30 rounded-xl flex flex-col gap-2">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-[11px] font-bold text-indigo-950 uppercase tracking-wide">Profile Strength</span>
                                                    <span className="text-[11px] font-bold text-indigo-600">{strength}%</span>
                                                </div>
                                                <div className="h-1.5 w-full bg-indigo-100/50 rounded-full overflow-hidden">
                                                    <div className="h-full bg-indigo-600 rounded-full transition-all duration-500" style={{ width: `${strength}%` }} />
                                                </div>
                                                <p className="text-[9px] text-indigo-950/60 leading-normal font-medium">
                                                    Complete all sections to unlock top search rankings.
                                                </p>
                                            </div>

                                            {/* Tips Checkmarks List */}
                                            <div className="space-y-3.5">
                                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Why this matters</span>
                                                
                                                <div className="space-y-2.5">
                                                    {onboardingStep === 1 && (
                                                        <>
                                                            <div className="flex items-start gap-2.5 text-xs text-gray-600">
                                                                <span className={`mt-0.5 font-bold ${mentionsNiche ? 'text-emerald-500' : 'text-gray-300'}`}>
                                                                    {mentionsNiche ? '✓' : '○'}
                                                                </span>
                                                                <p className={mentionsNiche ? 'text-gray-900 font-medium' : 'text-gray-500'}>
                                                                    Mention niche or specific title
                                                                </p>
                                                            </div>
                                                            <div className="flex items-start gap-2.5 text-xs text-gray-600">
                                                                <span className={`mt-0.5 font-bold ${hasEnoughBio ? 'text-emerald-500' : 'text-gray-300'}`}>
                                                                    {hasEnoughBio ? '✓' : '○'}
                                                                </span>
                                                                <p className={hasEnoughBio ? 'text-gray-900 font-medium' : 'text-gray-500'}>
                                                                    Write a comprehensive bio (50+ chars)
                                                                </p>
                                                            </div>
                                                            <div className="flex items-start gap-2.5 text-xs text-gray-600">
                                                                <span className={`mt-0.5 font-bold ${mentionsOutcomes ? 'text-emerald-500' : 'text-gray-300'}`}>
                                                                    {mentionsOutcomes ? '✓' : '○'}
                                                                </span>
                                                                <p className={mentionsOutcomes ? 'text-gray-900 font-medium' : 'text-gray-500'}>
                                                                    Highlight outcomes/delivered value
                                                                </p>
                                                            </div>
                                                        </>
                                                    )}

                                                    {onboardingStep === 2 && (
                                                        <>
                                                            <div className="flex items-start gap-2.5 text-xs text-gray-600">
                                                                <span className={`mt-0.5 font-bold ${skillsList.length >= 1 ? 'text-emerald-500' : 'text-gray-300'}`}>
                                                                    {skillsList.length >= 1 ? '✓' : '○'}
                                                                </span>
                                                                <p className={skillsList.length >= 1 ? 'text-gray-900 font-medium' : 'text-gray-500'}>
                                                                    Link at least one primary skill
                                                                </p>
                                                            </div>
                                                            <div className="flex items-start gap-2.5 text-xs text-gray-600">
                                                                <span className={`mt-0.5 font-bold ${skillsList.length >= 3 ? 'text-emerald-500' : 'text-gray-300'}`}>
                                                                    {skillsList.length >= 3 ? '✓' : '○'}
                                                                </span>
                                                                <p className={skillsList.length >= 3 ? 'text-gray-900 font-medium' : 'text-gray-500'}>
                                                                    Add 3+ skills for higher rank
                                                                </p>
                                                            </div>
                                                            <div className="flex items-start gap-2.5 text-xs text-gray-600">
                                                                <span className="mt-0.5 text-emerald-500 font-bold">✓</span>
                                                                <p className="text-gray-900 font-medium">Mix generic skills with tool specifics</p>
                                                            </div>
                                                        </>
                                                    )}

                                                    {onboardingStep === 4 && (
                                                        <>
                                                            <div className="flex items-start gap-2.5 text-xs text-gray-600">
                                                                <span className={`mt-0.5 font-bold ${payoutMethod === 'upi' ? 'text-emerald-500' : 'text-gray-300'}`}>
                                                                    {payoutMethod === 'upi' ? '✓' : '○'}
                                                                </span>
                                                                <p className="text-gray-900 font-medium">Use UPI for fastest withdraw clearance</p>
                                                            </div>
                                                            <div className="flex items-start gap-2.5 text-xs text-gray-600">
                                                                <span className="mt-0.5 text-emerald-500 font-bold">✓</span>
                                                                <p className="text-gray-900 font-medium">Secure SSL routing active</p>
                                                            </div>
                                                            <div className="flex items-start gap-2.5 text-xs text-gray-600">
                                                                <span className="mt-0.5 text-emerald-500 font-bold">✓</span>
                                                                <p className="text-gray-900 font-medium">Automatic tax summaries calculated</p>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Quote or micro explanation footer */}
                                    <div className="pt-4 mt-6 border-t border-gray-200/50">
                                        <div className="flex gap-2 text-[10px] text-gray-400 font-semibold leading-relaxed">
                                            <ShieldCheck className="text-emerald-500 shrink-0 mt-0.5" size={12} />
                                            <span>
                                                {onboardingStep === 1 && "Complete profile details will get shown to verified project owners."}
                                                {onboardingStep === 2 && "Correct skill matches increase direct inbound gig queries."}
                                                {onboardingStep === 3 && "Previewing helps check layouts. High-res covers capture focus."}
                                                {onboardingStep === 4 && "Earnings are secured inside a verified bank-grade ledger."}
                                            </span>
                                        </div>
                                    </div>
                                </motion.div>
                            </div>
                        </div>
                    ) : (
                        // STEP 5: Celebratory Page (Full Card width)
                        <motion.div
                            key="step5"
                            initial={{ opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.3 }}
                            className="p-8 sm:p-12 text-center flex flex-col items-center justify-center min-h-[460px]"
                        >
                            <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-6 shadow-sm border border-emerald-100">
                                <Sparkles size={28} />
                            </div>

                            <h3 className="text-2xl font-extrabold text-gray-900 tracking-tight">🎉 Seller Profile Ready</h3>
                            <p className="text-xs text-gray-500 max-w-sm mx-auto mt-2 leading-relaxed">
                                Your account setup is complete. You can now publish active services or apply to projects.
                            </p>

                            {/* Summary checklist */}
                            <div className="mt-6 border border-gray-200 bg-gray-50/50 rounded-2xl p-5 w-full max-w-md text-left space-y-3.5">
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2.5">
                                        <Check className="text-emerald-500 font-extrabold" size={16} strokeWidth={3} />
                                        <span className="font-semibold text-gray-700">Profile Complete</span>
                                    </div>
                                    <span className="text-[10px] text-gray-400 font-bold">100%</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2.5">
                                        <Check className="text-emerald-500 font-extrabold" size={16} strokeWidth={3} />
                                        <span className="font-semibold text-gray-700">Skills Added</span>
                                    </div>
                                    <span className="text-[10px] text-gray-400 font-bold">{skillsList.length} linked</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2.5">
                                        <Check className="text-emerald-500 font-extrabold" size={16} strokeWidth={3} />
                                        <span className="font-semibold text-gray-700">Portfolio Showcase Added</span>
                                    </div>
                                    <span className="text-[10px] text-gray-400 font-bold">{profileData?.portfolio?.length || 0} active</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2.5">
                                        <Check className="text-emerald-500 font-extrabold" size={16} strokeWidth={3} />
                                        <span className="font-semibold text-gray-700">Payout Account Saved</span>
                                    </div>
                                    <span className="text-[10px] text-gray-400 font-bold">Verified</span>
                                </div>
                            </div>

                            {/* Terms Checkbox */}
                            <label className="flex items-start gap-2.5 cursor-pointer max-w-sm mt-6 text-left">
                                <input
                                    type="checkbox"
                                    checked={termsAccepted}
                                    onChange={(e) => setTermsAccepted(e.target.checked)}
                                    className="w-4 h-4 accent-indigo-600 rounded mt-0.5"
                                />
                                <span className="text-[11px] font-semibold text-gray-500 leading-normal">
                                    I agree to the <span className="text-indigo-600 underline">Seller Terms of Service</span> and confirm that my portfolio matches my expertise.
                                </span>
                            </label>

                            {/* Action CTA Buttons */}
                            <div className="mt-8 flex flex-col sm:flex-row gap-3 w-full max-w-md">
                                <button
                                    onClick={() => handleSaveProfile("create-gig")}
                                    disabled={isSubmitting || !termsAccepted}
                                    className="flex-1 h-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-md shadow-indigo-500/25 transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? "Saving..." : "Create First Gig →"}
                                </button>
                                <button
                                    onClick={() => handleSaveProfile("dashboard")}
                                    disabled={isSubmitting}
                                    className="flex-1 h-12 bg-white border border-[#EAEAEA] hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-45"
                                >
                                    Go to Dashboard
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Collapsible settings / destructive Danger Zone accordion */}
            <div className="mt-6 w-full max-w-[800px]">
                <button
                    type="button"
                    onClick={() => setShowDangerZone(!showDangerZone)}
                    className="text-xs font-bold text-gray-400 hover:text-rose-500 transition-colors flex items-center gap-1.5 mx-auto py-2"
                >
                    {showDangerZone ? "Hide options & danger zone" : "Show options & danger zone"}
                </button>
                
                <AnimatePresence>
                    {showDangerZone && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden mt-2"
                        >
                            <div className="rounded-xl border border-rose-100 bg-rose-50/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="text-left">
                                    <p className="text-xs font-bold text-rose-700 uppercase tracking-wider">Cancel Application / Remove Profile</p>
                                    <p className="text-[11px] font-semibold text-rose-400/90 leading-normal mt-0.5">
                                        This will permanently remove your seller profile and all progress.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleDeleteAccount}
                                    disabled={isSubmitting}
                                    className="px-4 py-2 bg-white border border-rose-200 text-rose-500 text-xs font-bold rounded-lg hover:bg-rose-500 hover:text-white hover:border-rose-500 transition-all shrink-0"
                                >
                                    {isSubmitting ? "Removing…" : "Remove Profile"}
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
}
