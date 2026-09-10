/**
 * settingsTabs.ts
 *
 * Single source of truth for settings tab configuration.
 * Each tab declares `visibleFor` — used by SettingsSidebar to
 * filter down to only the tabs appropriate for the active workspace.
 *
 * Never hardcode tab arrays in page components; always derive from here.
 */

import {
    User,
    ShoppingBag,
    Users,
    CreditCard,
    Folder,
    Bell,
    MessageSquare,
    Shield,
    Lock,
    Settings,
} from "lucide-react";

export type SettingsMode = "client" | "seller";

export interface SettingsTabItem {
    id: string;
    label: string;
    icon: React.ElementType;
    visibleFor: SettingsMode[];
}

export interface SettingsTabSection {
    title: string;
    items: SettingsTabItem[];
}

export const SETTINGS_TAB_SECTIONS: SettingsTabSection[] = [
    {
        title: "General",
        items: [
            { id: "account",      label: "Account",   icon: User,           visibleFor: ["client", "seller"] },
        ],
    },
    {
        title: "Workspace",
        items: [
            { id: "freelancer",   label: "Freelancer",          icon: ShoppingBag,    visibleFor: ["seller"] },
            { id: "client",       label: "Client",              icon: Users,          visibleFor: ["client"] },
            { id: "profile",      label: "Profile",             icon: User,           visibleFor: ["client", "seller"] },
            { id: "payments",     label: "Payments & Escrow",   icon: CreditCard,     visibleFor: ["seller"] },
            { id: "workroom",     label: "Workroom",            icon: Folder,         visibleFor: ["client", "seller"] },
            { id: "privacy",      label: "Privacy",             icon: Lock,           visibleFor: ["client", "seller"] },
        ],
    },
    {
        title: "Preferences",
        items: [
            { id: "notifications",  label: "Notifications",  icon: Bell,           visibleFor: ["client", "seller"] },
        ],
    },
    {
        title: "Security & System",
        items: [
            { id: "security",   label: "Security",  icon: Shield,    visibleFor: ["client", "seller"] },
            { id: "advanced",   label: "Advanced",  icon: Settings,  visibleFor: ["client", "seller"] },
        ],
    },
];

/**
 * Returns the tab sections filtered to the given workspace mode.
 * Sections that end up empty (all items filtered out) are omitted.
 */
export function getSectionsForMode(mode: SettingsMode): SettingsTabSection[] {
    return SETTINGS_TAB_SECTIONS
        .map((section) => ({
            ...section,
            items: section.items.filter((item) => item.visibleFor.includes(mode)),
        }))
        .filter((section) => section.items.length > 0);
}

/**
 * Returns a flat array of all valid tab IDs for a given mode.
 * Useful for defaulting / validating activeTab.
 */
export function getTabIdsForMode(mode: SettingsMode): string[] {
    return getSectionsForMode(mode).flatMap((s) => s.items.map((i) => i.id));
}
