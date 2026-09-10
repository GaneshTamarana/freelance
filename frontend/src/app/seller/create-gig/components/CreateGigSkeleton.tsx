import React from "react";

export default function CreateGigSkeleton({ step = 1 }: { step?: number }) {
    return (
        <div className="min-h-screen bg-[#F4F6F9] font-plus-jakarta font-sans overflow-x-hidden">
            
            {/* Top stepper */}
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-[80px]">
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-center pt-6 pb-4">
                    {/* Left Section Skeleton */}
                    <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto hide-scrollbar py-1">
                        <div className="h-9 w-20 rounded-full bg-white border border-slate-200 animate-shimmer shadow-sm shrink-0" />
                        
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-max">
                            {[1, 2, 3, 4, 5, 6].map((i) => (
                                <React.Fragment key={i}>
                                    <div className="flex items-center gap-2 p-1 bg-white border border-slate-200/80 rounded-full shrink-0">
                                        <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full animate-shimmer bg-slate-200 shrink-0" />
                                        {i === 1 && <div className="h-3 w-16 rounded animate-shimmer bg-slate-200 mr-1.5" />}
                                    </div>
                                    {i < 6 && (
                                        <div className="w-3 sm:w-5 lg:w-7 h-[2px] relative shrink-0 animate-shimmer bg-slate-200 rounded-full" />
                                    )}
                                </React.Fragment>
                            ))}
                        </div>
                    </div>

                    {/* Right Section Skeleton */}
                    <div className="hidden lg:flex items-center justify-end">
                        <div className="h-7 w-28 rounded-full animate-shimmer bg-slate-200" />
                    </div>
                </div>
            </div>

            {/* Main grid */}
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 pb-28">
                {/* Left — Step Form Card Skeleton */}
                <div>
                    {/* Mobile Preview Skeleton (hidden on lg) */}
                    <div className="lg:hidden mb-4">
                        <div className="flex items-center justify-between mb-2">
                            <div className="h-3 w-24 rounded animate-shimmer bg-slate-200" />
                            <div className="h-3 w-20 rounded animate-shimmer bg-slate-200" />
                        </div>
                        <div className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                            <div className="aspect-[16/9] w-full animate-shimmer bg-slate-100" />
                            <div className="p-3.5 space-y-3">
                                <div className="flex items-center gap-1.5">
                                    <div className="w-5 h-5 rounded-full animate-shimmer bg-slate-200" />
                                    <div className="h-3 w-20 rounded animate-shimmer bg-slate-200" />
                                </div>
                                <div className="space-y-1.5">
                                    <div className="h-3 w-full rounded animate-shimmer bg-slate-200" />
                                    <div className="h-3 w-3/4 rounded animate-shimmer bg-slate-200" />
                                </div>
                                <div className="h-3 w-24 rounded animate-shimmer bg-slate-200" />
                                <div className="flex justify-between items-end pt-2">
                                    <div className="space-y-1.5">
                                        <div className="h-2 w-16 rounded animate-shimmer bg-slate-200" />
                                        <div className="h-2 w-12 rounded animate-shimmer bg-slate-200" />
                                        <div className="h-5 w-14 rounded animate-shimmer bg-slate-200" />
                                    </div>
                                    <div className="h-2 w-16 rounded animate-shimmer bg-slate-200" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Main Form Skeleton */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
                        {step === 1 && <Step1Skeleton />}
                        {step === 2 && <Step2Skeleton />}
                        {step === 3 && <Step3Skeleton />}
                        {step === 4 && <Step4Skeleton />}
                        {step === 5 && <Step5Skeleton />}
                        {step === 6 && <Step6Skeleton />}
                    </div>
                </div>

                {/* Right Sidebar Skeleton */}
                <div className="hidden lg:block space-y-4 lg:sticky lg:top-[110px] lg:self-start relative pt-1">
                    {/* Live Synced indicator */}
                    <div className="absolute -top-5 right-0 flex items-center justify-end">
                        <div className="h-3 w-20 rounded animate-shimmer bg-slate-200" />
                    </div>

                    {/* Preview Card Skeleton */}
                    <div className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                        <div className="aspect-[16/9] w-full animate-shimmer bg-slate-100" />
                        <div className="p-3.5 space-y-3">
                            <div className="flex items-center gap-1.5">
                                <div className="w-5 h-5 rounded-full animate-shimmer bg-slate-200" />
                                <div className="h-3 w-20 rounded animate-shimmer bg-slate-200" />
                            </div>
                            <div className="space-y-1.5">
                                <div className="h-3 w-full rounded animate-shimmer bg-slate-200" />
                                <div className="h-3 w-3/4 rounded animate-shimmer bg-slate-200" />
                            </div>
                            <div className="h-3 w-24 rounded animate-shimmer bg-slate-200" />
                            <div className="flex justify-between items-end pt-2">
                                <div className="space-y-1.5">
                                    <div className="h-2 w-16 rounded animate-shimmer bg-slate-200" />
                                    <div className="h-2 w-12 rounded animate-shimmer bg-slate-200" />
                                    <div className="h-5 w-14 rounded animate-shimmer bg-slate-200" />
                                </div>
                                <div className="h-2 w-16 rounded animate-shimmer bg-slate-200" />
                            </div>
                        </div>
                    </div>

                    {/* Expert Advice Skeleton */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-3.5 h-3.5 rounded-full animate-shimmer bg-slate-200" />
                            <div className="h-3 w-24 rounded animate-shimmer bg-slate-200" />
                        </div>
                        <div className="space-y-4">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="space-y-1.5 flex flex-col">
                                    <div className="h-3 w-24 rounded animate-shimmer bg-slate-200 ml-3" />
                                    <div className="h-2 w-full rounded animate-shimmer bg-slate-100 ml-3" />
                                    <div className="h-2 w-4/5 rounded animate-shimmer bg-slate-100 ml-3" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Sticky bottom skeleton */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-40 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-3 flex items-center justify-between gap-4">
                    {/* Cancel text */}
                    <div className="h-4 w-12 rounded animate-shimmer bg-slate-200" />
                    
                    {/* Progress dots */}
                    <div className="hidden sm:flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className={`h-1.5 rounded-full animate-shimmer ${i === 1 ? 'w-5 bg-slate-300' : 'w-3 bg-slate-200'}`} />
                        ))}
                    </div>
                    
                    {/* Right actions */}
                    <div className="flex items-center gap-2.5">
                        <div className="h-9 w-24 rounded-lg animate-shimmer bg-slate-100 border border-slate-200" />
                        <div className="h-9 w-28 rounded-full animate-shimmer bg-slate-200" />
                    </div>
                </div>
            </div>
        </div>
    );
}

function Step1Skeleton() {
    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <div className="h-5 w-32 rounded animate-shimmer bg-slate-200" />
                <div className="h-3 w-16 rounded animate-shimmer bg-slate-100" />
            </div>

            <div>
                <div className="h-3 w-16 rounded animate-shimmer bg-slate-200 mb-2" />
                <div className="h-2 w-64 rounded animate-shimmer bg-slate-100 mb-3" />
                <div className="h-10 w-full rounded-lg animate-shimmer bg-slate-100" />
                <div className="flex justify-end mt-2">
                    <div className="h-2 w-8 rounded animate-shimmer bg-slate-100" />
                </div>
            </div>

            <div>
                <div className="h-3 w-20 rounded animate-shimmer bg-slate-200 mb-3" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[1, 2].map(i => (
                        <div key={i} className="p-3.5 rounded-xl border-2 border-slate-100 bg-white">
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-5 h-5 rounded-full animate-shimmer bg-slate-200" />
                                <div className="h-3 w-24 rounded animate-shimmer bg-slate-200" />
                            </div>
                            <div className="space-y-1.5">
                                <div className="h-2 w-full rounded animate-shimmer bg-slate-100" />
                                <div className="h-2 w-4/5 rounded animate-shimmer bg-slate-100" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <div className="h-3 w-16 rounded animate-shimmer bg-slate-200" />
                    <div className="h-10 w-full rounded-lg animate-shimmer bg-slate-100" />
                </div>
                <div className="space-y-2">
                    <div className="h-3 w-24 rounded animate-shimmer bg-slate-200" />
                    <div className="h-10 w-full rounded-lg animate-shimmer bg-slate-100" />
                </div>
            </div>
            
            <div>
                <div className="h-3 w-20 rounded animate-shimmer bg-slate-200 mb-2" />
                <div className="h-2 w-64 rounded animate-shimmer bg-slate-100 mb-3" />
                <div className="h-10 w-full rounded-lg animate-shimmer bg-slate-100" />
                <div className="flex justify-start mt-2">
                    <div className="h-2 w-12 rounded animate-shimmer bg-slate-100" />
                </div>
            </div>
        </div>
    );
}

function Step2Skeleton() {
    return (
        <div className="space-y-5">
            <div>
                <div className="h-5 w-36 rounded animate-shimmer bg-slate-200" />
                <div className="h-3 w-16 rounded animate-shimmer bg-slate-100 mt-1.5" />
            </div>

            <div>
                <div className="h-4 w-32 rounded animate-shimmer bg-slate-200 mb-1.5" />
                <div className="h-3 w-64 rounded animate-shimmer bg-slate-100" />
            </div>

            <div className="md:hidden flex rounded-xl border border-slate-200 overflow-hidden h-9">
                <div className="flex-1 bg-slate-200 animate-shimmer" />
                <div className="flex-1 bg-slate-100 animate-shimmer" />
                <div className="flex-1 bg-slate-100 animate-shimmer" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                    { bg: "bg-white", border: "border-slate-200", isVisible: true },
                    { bg: "bg-slate-50/40", border: "border-slate-100", isVisible: false },
                    { bg: "bg-slate-50/40", border: "border-slate-100", isVisible: false },
                ].map((tier, idx) => (
                    <div key={idx} className={`rounded-xl border p-4 space-y-3 ${tier.bg} ${tier.border} ${tier.isVisible ? 'block' : 'hidden md:block'}`}>
                        <div className="h-2 w-24 rounded animate-shimmer bg-slate-200" />
                        <div className="w-full h-9 rounded-lg border border-slate-200 bg-white animate-shimmer" />
                        <div className="w-full h-[76px] rounded-lg border border-slate-200 bg-white animate-shimmer" />
                        
                        <div className="space-y-3 pt-3 border-t border-slate-100">
                            <div>
                                <div className="h-2 w-24 rounded animate-shimmer bg-slate-200 mb-2" />
                                <div className="h-6 w-24 rounded border border-slate-200 bg-slate-50 animate-shimmer" />
                            </div>
                            <div>
                                <div className="h-2 w-20 rounded animate-shimmer bg-slate-200 mb-2" />
                                <div className="w-full h-9 rounded-lg border border-slate-200 bg-white animate-shimmer" />
                            </div>
                            <div>
                                <div className="h-2 w-16 rounded animate-shimmer bg-slate-200 mb-2" />
                                <div className="w-full h-9 rounded-lg border border-slate-200 bg-white animate-shimmer" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function Step3Skeleton() {
    return (
        <div className="space-y-6">
            <div>
                <div className="h-5 w-48 rounded animate-shimmer bg-slate-200" />
                <div className="h-3 w-16 rounded animate-shimmer bg-slate-100 mt-1.5" />
            </div>

            <div>
                <div className="h-3 w-32 rounded animate-shimmer bg-slate-200 mb-2" />
                <div className="h-2 w-full max-w-md rounded animate-shimmer bg-slate-100 mb-3" />
                <div className="w-full h-[220px] bg-slate-50 border border-slate-200 rounded-xl animate-shimmer" />
                <div className="flex justify-end mt-2">
                    <div className="h-2 w-16 rounded animate-shimmer bg-slate-100" />
                </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                    <div className="h-4 w-48 rounded animate-shimmer bg-slate-200" />
                    <div className="h-3 w-16 rounded animate-shimmer bg-slate-200" />
                </div>
                <div className="h-2 w-64 rounded animate-shimmer bg-slate-100 mb-4" />
                <div className="w-full h-12 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center animate-shimmer">
                    <div className="h-3 w-32 rounded bg-slate-200" />
                </div>
            </div>
        </div>
    );
}

function Step4Skeleton() {
    return (
        <div className="space-y-6">
            <div>
                <div className="h-5 w-48 rounded animate-shimmer bg-slate-200" />
                <div className="h-3 w-16 rounded animate-shimmer bg-slate-100 mt-1.5" />
            </div>

            <div>
                <div className="h-3 w-36 rounded animate-shimmer bg-slate-200 mb-2" />
                <div className="h-2 w-64 rounded animate-shimmer bg-slate-100 mb-4" />
                
                <div className="flex items-center gap-2.5 mb-3">
                    <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 shrink-0 animate-shimmer" />
                    <div className="flex-1 h-10 rounded-lg border border-slate-200 bg-slate-50 animate-shimmer" />
                </div>
                <div className="h-3 w-24 rounded animate-shimmer bg-slate-200" />
            </div>

            <div className="pt-2">
                <div className="flex items-center gap-2 mb-2">
                    <div className="h-3 w-36 rounded animate-shimmer bg-slate-200" />
                    <div className="h-3 w-16 rounded animate-shimmer bg-slate-100" />
                </div>
                <div className="w-full h-[116px] bg-slate-50 border border-slate-200 rounded-xl animate-shimmer" />
            </div>
        </div>
    );
}

function Step5Skeleton() {
    return (
        <div className="space-y-6">
            <div>
                <div className="h-5 w-36 rounded animate-shimmer bg-slate-200" />
                <div className="h-3 w-16 rounded animate-shimmer bg-slate-100 mt-1.5" />
            </div>

            <div>
                <div className="h-3 w-24 rounded animate-shimmer bg-slate-200 mb-2" />
                <div className="h-2 w-full max-w-md rounded animate-shimmer bg-slate-100 mb-5" />

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="aspect-[16/10] bg-slate-50 border border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center p-4 animate-shimmer">
                        <div className="w-10 h-10 rounded-full bg-slate-200 mb-2" />
                        <div className="h-3 w-16 rounded bg-slate-200" />
                    </div>
                </div>
            </div>

            <div className="pt-2">
                <div className="flex items-center gap-2 mb-3">
                    <div className="h-3 w-24 rounded animate-shimmer bg-slate-200" />
                    <div className="h-3 w-16 rounded animate-shimmer bg-slate-100" />
                </div>
                <div className="w-full relative">
                    <div className="aspect-[21/9] sm:aspect-[32/9] bg-slate-50 border border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center p-4 animate-shimmer">
                        <div className="w-10 h-10 rounded-full bg-slate-200 mb-2" />
                        <div className="h-3 w-32 rounded bg-slate-200 mb-1" />
                        <div className="h-2 w-48 rounded bg-slate-100" />
                    </div>
                </div>
            </div>

            <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-4 flex gap-3 items-start mt-2">
                <div className="w-4 h-4 rounded-full bg-amber-200 animate-shimmer mt-0.5" />
                <div className="space-y-2 flex-1">
                    <div className="h-3 w-48 rounded bg-amber-200 animate-shimmer" />
                    <div className="h-2 w-full rounded bg-amber-100 animate-shimmer" />
                </div>
            </div>
        </div>
    );
}

function Step6Skeleton() {
    return (
        <div className="space-y-6">
            <div>
                <div className="h-5 w-40 rounded animate-shimmer bg-slate-200" />
                <div className="h-3 w-16 rounded animate-shimmer bg-slate-100 mt-1.5" />
            </div>

            <div>
                <div className="h-4 w-40 rounded animate-shimmer bg-slate-200 mb-2" />
                <div className="h-2 w-full max-w-md rounded animate-shimmer bg-slate-100 mb-6" />

                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="p-4 sm:p-5 flex items-start gap-4">
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 shrink-0 mt-0.5 animate-shimmer" />
                            <div className="flex-1 min-w-0 space-y-2">
                                <div className="h-3 w-24 rounded animate-shimmer bg-slate-200" />
                                <div className="h-2 w-full max-w-sm rounded animate-shimmer bg-slate-100" />
                                <div className="flex items-center gap-1.5 pt-1">
                                    <div className="w-3.5 h-3.5 rounded-full bg-slate-200 animate-shimmer" />
                                    <div className="h-2 w-16 rounded animate-shimmer bg-slate-200" />
                                </div>
                            </div>
                            <div className="w-14 h-7 bg-slate-50 border border-slate-200 rounded-lg shrink-0 animate-shimmer" />
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 flex items-center gap-2.5">
                <div className="w-4 h-4 rounded-full bg-indigo-200 animate-shimmer" />
                <div className="h-2 w-full max-w-md rounded bg-indigo-100 animate-shimmer" />
            </div>

            <div className="flex items-center justify-center gap-2 mt-6">
                <div className="w-3 h-3 rounded-full bg-slate-200 animate-shimmer" />
                <div className="h-2 w-64 rounded bg-slate-200 animate-shimmer" />
            </div>
        </div>
    );
}
