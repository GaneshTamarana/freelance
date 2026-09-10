"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

interface SidebarContextType {
    isCollapsed: boolean;
    setIsCollapsed: (value: boolean) => void;
    sidebarWidth: number;
    setSidebarWidth: (value: number) => void;
    isResizingSidebar: boolean;
    setIsResizingSidebar: (value: boolean) => void;
    isNavigationBlocked: boolean;
    setNavigationBlocked: (value: boolean) => void;

    // Mobile State
    isMobileOpen: boolean;
    setIsMobileOpen: (value: boolean) => void;
    isMobile: boolean;

    // Panel State
    activePanel: 'search' | 'notifications' | null;
    setActivePanel: (panel: 'search' | 'notifications' | null) => void;
    savedSidebarState: boolean;
    setSavedSidebarState: (val: boolean) => void;

    // Custom Modal State
    showConfirmModal: boolean;
    setShowConfirmModal: (val: boolean) => void;
    confirmCallback: { fn: () => void } | null;
    setConfirmCallback: (val: { fn: () => void } | null) => void;
    confirmTitle?: string;
    setConfirmTitle: (val: string) => void;
    confirmMessage?: string;
    setConfirmMessage: (val: string) => void;
    // Hover State for Cinematic Expansion
    isSidebarHovered: boolean;
    setIsSidebarHovered: (val: boolean) => void;
    // Scroll state for theme adaptation
    isScrolled: boolean;
    setIsScrolled: (val: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

const SidebarParamsListener = ({ onEditorActiveChange }: { onEditorActiveChange: (val: boolean) => void }) => {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    
    useEffect(() => {
        const active = pathname === "/dashboard/snippets" && searchParams?.get("editor") === "true";
        onEditorActiveChange(active);
    }, [pathname, searchParams, onEditorActiveChange]);
    
    return null;
};

export const SidebarProvider = ({ children }: { children: React.ReactNode }) => {
    const pathname = usePathname();
    const [isEditorActive, setIsEditorActive] = useState(false);
    const isFullWidthPage = [
        "/dashboard/messages",
        "/dashboard/communities",
        "/dashboard/meet",
        "/dashboard/calendar",
        "/dashboard/activity",
        "/dashboard/live-host",
        "/videos" // Also handles course video player
    ].some(path => pathname.startsWith(path) || pathname.includes("/videos/")) || isEditorActive;

    const [isCollapsed, setIsCollapsed] = useState(isFullWidthPage);
    const [sidebarWidth, setSidebarWidth] = useState(240);
    const [panelWidth, setPanelWidth] = useState(580); // even wider default
    const [isResizingSidebar, setIsResizingSidebar] = useState(false);
    const [isNavigationBlocked, setNavigationBlocked] = useState(false);
    const [activePanel, setActivePanel] = useState<'search' | 'notifications' | null>(null);
    const [savedSidebarState, setSavedSidebarState] = useState(false);
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);


    // Custom Modal
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmCallback, setConfirmCallback] = useState<{ fn: () => void } | null>(null);
    const [confirmTitle, setConfirmTitle] = useState<string>("");
    const [confirmMessage, setConfirmMessage] = useState<string>("");
    const [isSidebarHovered, setIsSidebarHovered] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);

    // Handle isMobile
    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Handle auto-collapse for specific pages and auto-expand when leaving
    useEffect(() => {
        if (isFullWidthPage) {
            setIsCollapsed(true);
        } else {
            setIsCollapsed(false);
        }
    }, [isFullWidthPage]);

    // Auto-close search/notifications panel on route change
    useEffect(() => {
        setActivePanel(null);
    }, [pathname]);

    const value = React.useMemo(() => ({
        isCollapsed,
        setIsCollapsed,
        sidebarWidth,
        setSidebarWidth,
        isResizingSidebar,
        setIsResizingSidebar,
        isNavigationBlocked,
        setNavigationBlocked,
        showConfirmModal,
        setShowConfirmModal,
        confirmCallback,
        setConfirmCallback,
        confirmTitle,
        setConfirmTitle,
        confirmMessage,
        setConfirmMessage,
        activePanel,
        setActivePanel,
        savedSidebarState,
        setSavedSidebarState,
        isSidebarHovered,
        setIsSidebarHovered,
        isScrolled,
        setIsScrolled,
        isMobileOpen,
        setIsMobileOpen,
        isMobile
    }), [
        isCollapsed,
        sidebarWidth,
        isResizingSidebar,
        isNavigationBlocked,
        showConfirmModal,
        confirmCallback,
        confirmTitle,
        confirmMessage,
        activePanel,
        savedSidebarState,
        isSidebarHovered,
        isScrolled,
        isMobileOpen,
        isMobile
    ]);

    return (
        <SidebarContext.Provider value={value}>
            <React.Suspense fallback={null}>
                <SidebarParamsListener onEditorActiveChange={setIsEditorActive} />
            </React.Suspense>
            {children}
        </SidebarContext.Provider>
    );
};

export const useSidebar = () => {
    const context = useContext(SidebarContext);
    if (!context) {
        throw new Error("useSidebar must be used within a SidebarProvider");
    }
    return context;
};
