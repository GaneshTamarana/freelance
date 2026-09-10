"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { useSettingsState } from "@/hooks/useSettingsState";

// Shared settings components (live under /settings/components/)
import { SettingsHeader }    from "@/app/settings/components/SettingsHeader";
import { SettingsSidebar }   from "@/app/settings/components/SettingsSidebar";
import { QuickActions }      from "@/app/settings/components/QuickActions";
import { NeedHelp }          from "@/app/settings/components/NeedHelp";
import { SaveChangesBar }    from "@/app/settings/components/SaveChangesBar";

// Tab views
import { AccountTab }        from "@/app/settings/components/AccountTab";
import { ProfileTab }        from "@/app/settings/components/ProfileTab";
import { ClientTab }         from "@/app/settings/components/ClientTab";
import { WorkroomTab }       from "@/app/settings/components/WorkroomTab";
import { NotificationsTab }  from "@/app/settings/components/NotificationsTab";
import { CommunicationTab }  from "@/app/settings/components/CommunicationTab";
import { SecurityTab }       from "@/app/settings/components/SecurityTab";
import { PrivacyTab }        from "@/app/settings/components/PrivacyTab";
import { AdvancedTab }       from "@/app/settings/components/AdvancedTab";

// Modals
import { BlockedUsersModal } from "@/app/settings/components/BlockedUsersModal";
import { PasswordModal }     from "@/app/settings/components/PasswordModal";
import { ShortcutsModal }    from "@/app/settings/components/ShortcutsModal";
import { RecoveryCodesModal }from "@/app/settings/components/RecoveryCodesModal";

export default function ClientSettingsPage() {
    const { data: session } = useSession();

    // Derive dual-role: a client who has also completed seller onboarding
    const sessionRoles: string[] = (session?.user as any)?.roles ?? [];
    const normalized = sessionRoles.map((r: string) => r.toLowerCase());
    const hasSeller = normalized.includes("freelancer") || normalized.includes("seller");
    const isDualRole = hasSeller; // client layout guarantees client role — check seller side

    const state = useSettingsState({ mode: "client" });

    const SETTINGS_STYLES = `
        .settings-container input[type="text"],
        .settings-container input[type="email"],
        .settings-container input[type="password"],
        .settings-container input[type="search"],
        .settings-container select,
        .settings-container textarea {
            border-radius: 9px !important;
            background-color: #F8FAFC;
            border: 1px solid #E2E8F0;
            color: #0F172A;
            transition: all 0.2s ease;
        }
        .settings-container input[type="text"]:focus,
        .settings-container input[type="email"]:focus,
        .settings-container input[type="password"]:focus,
        .settings-container input[type="search"]:focus,
        .settings-container select:focus,
        .settings-container textarea:focus {
            border-color: #4F46E5;
            background-color: #FFFFFF;
            outline: none;
            box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
        }
    `;

    return (
        <div className="min-h-screen bg-[#F8FAFC] pb-24 font-plus-jakarta text-slate-800 selection:bg-indigo-600 selection:text-white settings-container">
            <style>{SETTINGS_STYLES}</style>

            <SettingsHeader
                searchQuery={state.searchQuery}
                setSearchQuery={state.setSearchQuery}
                filteredSearchResults={state.filteredSearchResults}
                handleSearchItemClick={state.handleSearchItemClick}
                router={state.router}
                mode="client"
            />

            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-8 flex flex-col lg:flex-row gap-5 items-start">
                <SettingsSidebar
                    activeTab={state.activeTab}
                    setActiveTab={state.setActiveTab}
                    mode="client"
                    isDualRole={isDualRole}
                />

                <main className="flex-1 min-w-0 w-full space-y-5">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={state.activeTab}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.15 }}
                            className="space-y-5"
                        >
                            {state.activeTab === "account"       && <AccountTab       state={state} />}
                            {state.activeTab === "profile"       && <ProfileTab       state={state} />}
                            {/* client tab — company info, GSTIN/PAN, billing, saved card */}
                            {state.activeTab === "client"        && <ClientTab        state={state} />}
                            {/* workroom is shared; mode drives the contract-type field */}
                            {state.activeTab === "workroom"      && <WorkroomTab      state={{ ...state, mode: "client" }} />}
                            {state.activeTab === "notifications" && <NotificationsTab state={state} />}
                            {state.activeTab === "security"      && <SecurityTab      state={state} />}
                            {state.activeTab === "privacy"       && <PrivacyTab       state={state} />}
                            {state.activeTab === "advanced"      && <AdvancedTab      state={state} />}
                        </motion.div>
                    </AnimatePresence>
                </main>

                <div className="hidden xl:flex flex-col gap-6 w-[280px] shrink-0 sticky top-24">
                    <QuickActions
                        setIsPasswordModalOpen={state.setIsPasswordModalOpen}
                        setActiveTab={state.setActiveTab}
                        router={state.router}
                        handleExportData={state.handleExportData}
                    />
                    <NeedHelp router={state.router} />
                </div>
            </div>

            <SaveChangesBar
                hasUnsavedChanges={state.hasUnsavedChanges}
                handleDiscard={state.handleDiscard}
                handleSaveAll={state.handleSaveAll}
            />

            {/* Modals */}
            <BlockedUsersModal
                isOpen={state.isBlockedUsersModalOpen}
                onClose={() => state.setIsBlockedUsersModalOpen(false)}
                newBlockUsername={state.newBlockUsername}
                setNewBlockUsername={state.setNewBlockUsername}
                blockedList={state.blockedList}
                setBlockedList={state.setBlockedList}
                triggerChange={state.triggerChange}
            />
            <PasswordModal
                isOpen={state.isPasswordModalOpen}
                onClose={() => state.setIsPasswordModalOpen(false)}
                passwordData={state.passwordData}
                setPasswordData={state.setPasswordData}
                onSubmit={state.handlePasswordSubmit}
            />
            <ShortcutsModal
                isOpen={state.isShortcutsModalOpen}
                onClose={() => state.setIsShortcutsModalOpen(false)}
            />
            <RecoveryCodesModal
                isOpen={state.isRecoveryCodesModalOpen}
                onClose={() => state.setIsRecoveryCodesModalOpen(false)}
            />
        </div>
    );
}
