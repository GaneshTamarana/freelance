import React from 'react';

const Authlayout: React.FC<{ children: React.ReactNode }> = ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="fixed inset-0 flex w-full h-full bg-white dark:bg-zinc-950 font-inter overflow-hidden">
            {/* ── Left Section: Visual Hero Section (50% on desktop) ── */}
            <div className="hidden lg:flex lg:w-1/2 h-full relative shrink-0 overflow-hidden bg-slate-900 border-r border-slate-200/80 dark:border-zinc-800">
                <img
                    src="/freelance/loginleft.png?v=4"
                    className="w-full h-full object-cover object-center select-none"
                    alt="EduProva workspace"
                />
                {/* CSS Overlay for EduProva Logo on Laptop Screen */}
                <div 
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center select-none pointer-events-none tracking-tight font-sans"
                    style={{ left: '68.77%', top: '57.1%', fontSize: '28px' }}
                >
                    <span className="font-semibold text-[#0091FF]">Edu</span>
                    <span className="font-semibold text-[#EE2E95]">Prova</span>
                </div>
            </div>

            {/* ── Right Section: Auth Form Container (50% on desktop, 100% on mobile) ── */}
            <div
                className="w-full lg:w-1/2 h-full bg-white dark:bg-zinc-950 relative z-10 overflow-hidden"
                data-lenis-prevent
            >
                {children}
            </div>
        </div>
    );
};

export default Authlayout;
