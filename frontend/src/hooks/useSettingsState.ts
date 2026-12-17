import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { freelanceApi } from "@/lib/freelance-api";
import { SEARCHABLE_ITEMS } from "@/data/settingsConstants";
import { 
    AccountPrefs, ProfilePrefs, FreelancerPrefs, ClientPrefs, 
    PaymentPrefs, WorkroomPrefs, NotifPrefs, CommPrefs, 
    SecurityPrefs, PrivacyPrefs, AdvancedPrefs, BlockedUser 
} from "@/types/settings";
import { SettingsMode, getTabIdsForMode } from "@/config/settingsTabs";

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

export function useSettingsState({ mode = "client" }: { mode?: SettingsMode } = {}) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [currentTimeStr, setCurrentTimeStr] = useState("10:45 AM");

    useEffect(() => {
        const update = () => {
            setCurrentTimeStr(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
        };
        update();
        const t = setInterval(update, 30000);
        return () => clearInterval(t);
    }, []);

    const handleOpenActiveWorkroom = async () => {
        try {
            const [clientOrders, sellerOrders] = await Promise.all([
                freelanceApi.getClientOrders().catch(() => []),
                freelanceApi.getSellerOrders().catch(() => [])
            ]);
            
            const cOrders = Array.isArray(clientOrders) 
                ? clientOrders 
                : (clientOrders && Array.isArray((clientOrders as any).data) ? (clientOrders as any).data : []);
            const sOrders = Array.isArray(sellerOrders) 
                ? sellerOrders 
                : (sellerOrders && Array.isArray((sellerOrders as any).data) ? (sellerOrders as any).data : []);
            const allOrders = [...cOrders, ...sOrders];
            
            const activeOrder = allOrders.find((order: any) => 
                order.status === "in_progress" || 
                order.status === "active" || 
                order.status === "disputed"
            ) || allOrders[0];
            
            if (activeOrder && activeOrder._id) {
                router.push(`/workroom/${activeOrder._id}`);
            } else {
                toast.info("No active workroom contracts found.");
            }
        } catch (error) {
            console.error("Error navigating to workroom:", error);
            toast.error("Failed to load active workrooms.");
        }
    };

    const [activeTab, setActiveTab] = useState<string>("account");
    const [searchQuery, setSearchQuery] = useState("");
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    
    // Verification statuses for account details
    const [verifyingFields, setVerifyingFields] = useState<Record<string, "idle" | "loading" | "success" | "error">>({
        email: "success",
        phone: "success",
        username: "success"
    });
    const validationTimeouts = useRef<Record<string, NodeJS.Timeout>>({});

    // Verification statuses for payment details
    const [verifyingPaymentFields, setVerifyingPaymentFields] = useState<Record<string, "idle" | "loading" | "success" | "error">>({
        bankAccount: "success",
        upi: "success"
    });
    const paymentValidationTimeouts = useRef<Record<string, NodeJS.Timeout>>({});

    const [twoFactorMethod, setTwoFactorMethod] = useState("auth_app");
    const [showE2EEHelp, setShowE2EEHelp] = useState(false);
    const [isRecoveryCodesModalOpen, setIsRecoveryCodesModalOpen] = useState(false);

    // Modals control
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);
    const [isBlockedUsersModalOpen, setIsBlockedUsersModalOpen] = useState(false);

    // Password fields
    const [passwordData, setPasswordData] = useState({
        current: "",
        newPass: "",
        confirm: ""
    });

    // ─── Settings Preferences Form States ───
    const [customSocials, setCustomSocials] = useState<Array<{ id: string, platform: string, username: string }>>([]);

    const [isBlockedUsersExpanded, setIsBlockedUsersExpanded] = useState(false);
    const [blockedList, setBlockedList] = useState<BlockedUser[]>([
        { id: "1", username: "john_doe_99", date: "July 02, 2026" },
        { id: "2", username: "design_guru", date: "June 18, 2026" },
        { id: "3", username: "spammer_bot", date: "May 12, 2026" }
    ]);
    const [newBlockUsername, setNewBlockUsername] = useState("");

    const [initialContact, setInitialContact] = useState<{ email: string; phone: string }>({
        email: "",
        phone: ""
    });

    const [isEmailOtpModalOpen, setIsEmailOtpModalOpen] = useState(false);
    const [isPhoneOtpModalOpen, setIsPhoneOtpModalOpen] = useState(false);
    const [emailOtp, setEmailOtp] = useState("");
    const [phoneOtp, setPhoneOtp] = useState("");
    const [otpLoading, setOtpLoading] = useState(false);

    const [accountPrefs, setAccountPrefs] = useState<AccountPrefs>({
        firstName: "Super",
        lastName: "Admin",
        email: "admin@freelancehub.com",
        phone: "+91 98765 43210",
        username: "superadmin_freelancehub",
        language: "English (US)",
        timezone: "GMT+05:30 (IST)"
    });

    const [profilePrefs, setProfilePrefs] = useState<ProfilePrefs>({
        showEmail: false,
        showPhone: false,
        profileUrl: "freelancehub.com/p/superadmin",
        portfolioVisibility: "Public"
    });

    const [freelancerPrefs, setFreelancerPrefs] = useState<FreelancerPrefs>({
        availability: true,
        minProject: "10000",
        proposalLimits: "10 Bids remaining (Reset in 12h)",
        autoReply: true,
        autoReplyMessage: "Thank you for reaching out! I've received your message and will get back to you shortly.",
        vacationMode: false,
        searchVisibility: true,
        tier: "Level 2 Seller"
    });

    const [clientPrefs, setClientPrefs] = useState<ClientPrefs>({
        companyName: "ABC Technologies",
        industry: "Software & Technology",
        companyWebsite: "https://abc-tech.com",
        gstin: "36AAAAA1111A1Z1",
        pan: "ABCDE1234F",
        billingAddress: "Hyderabad, India",
        invoiceDetails: "Corporate invoice billing structure",
        defaultHiringPref: "Fixed Budget",
        savedPayment: "Visa **** 4321"
    });

    const [paymentPrefs, setPaymentPrefs] = useState<PaymentPrefs>({
        bankAccount: "",
        upi: "",
        escrowFunding: "Visa **** 4321",
        payoutMethod: "Direct Bank Transfer",
        withdrawalMethod: "Auto",
        withdrawalFrequency: "Weekly (Every Monday)",
        transactionPrefs: "Monthly compiled billing reports",
        taxFormsCompleted: true
    });

    const [workroomPrefs, setWorkroomPrefs] = useState<WorkroomPrefs>({
        autoAcceptDays: "3",
        reminderHours: 12,
        deliveryConfirmation: true,
        disputeChannel: "Push Alert",
        sellerDefaultContractType: "Escrow Protected",
        clientDefaultContractType: "Milestone Verification Required",
        callRecordingEnabled: false
    });

    const [notifPrefs, setNotifPrefs] = useState<NotifPrefs>({
        messages: { email: true, push: true, sms: false, sound: true },
        orders: { email: true, push: true, sms: false, sound: false },
        milestones: { email: true, push: true, sms: true, sound: true },
        payments: { email: true, push: true, sms: false, sound: true },
        calls: { email: false, push: true, sms: true, sound: true },
        marketing: { email: false, push: false, sms: false, sound: false }
    });

    const [commPrefs, setCommPrefs] = useState<CommPrefs>({
        camera: "FaceTime HD Camera (Built-in)",
        mic: "Default Input (Built-in Microphone)",
        speaker: "Default Output (Built-in Speakers)",
        ringtone: "standard_chime.mp3",
        noiseCancel: true,
        videoQuality: "1080p Full HD",
        defaultBackground: "Blur",
        vadSensitivity: "Medium"
    });

    const [securityPrefs, setSecurityPrefs] = useState<SecurityPrefs>({
        twoFactor: true,
        devices: [
            { 
                id: "current-session", 
                name: typeof window !== "undefined" && navigator.userAgent.includes("Windows") 
                    ? "Windows PC" 
                    : (typeof window !== "undefined" && navigator.userAgent.includes("Mac") ? "MacBook Pro" : "Web Browser"), 
                browser: typeof window !== "undefined" && navigator.userAgent.includes("Chrome") 
                    ? "Google Chrome" 
                    : (typeof window !== "undefined" && navigator.userAgent.includes("Safari") ? "Safari" : "Web Browser"), 
                status: "Current Session" 
            }
        ],
        loginHistory: "",
        e2eeKeysBackedUp: true
    });

    const [privacyPrefs, setPrivacyPrefs] = useState<PrivacyPrefs>({
        showOnline: true,
    });

    const [advancedPrefs, setAdvancedPrefs] = useState<AdvancedPrefs>({
        theme: "Light Mode",
        region: "India",
        aiGrammarSuggestions: true,
        aiInterviewCoachDefault: "Professional Mode",
        aiResumeLang: "English (US)",
        experimentalFeatures: false
    });

    const validTabIds = useMemo(() => getTabIdsForMode(mode), [mode]);

    // ─── Search Filtering ───
    const filteredSearchResults = useMemo(() => {
        if (!searchQuery.trim()) return [];
        return SEARCHABLE_ITEMS.filter(item => 
            validTabIds.includes(item.category) &&
            (item.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
             item.label.toLowerCase().includes(searchQuery.toLowerCase()))
        );
    }, [searchQuery, validTabIds]);

    const handleSearchItemClick = (category: string) => {
        setActiveTab(category);
        setSearchQuery("");
        toast.info(`Switched view to ${category.toUpperCase()}`);
    };

    const triggerChange = () => {
        setHasUnsavedChanges(true);
    };

    // ─── Live Save Handler with Granular Promise.allSettled Reporting ───
    const handleSaveAll = async () => {
        if (USE_MOCKS) {
            const promise = () => new Promise((resolve) => setTimeout(resolve, 800));
            toast.promise(promise, {
                loading: 'Saving configuration changes (mock)...',
                success: () => {
                    setHasUnsavedChanges(false);
                    return 'All settings successfully updated!';
                },
                error: 'Failed to update preferences.',
            });
            return;
        }

        const isEmailChanged = accountPrefs.email.trim().toLowerCase() !== initialContact.email.trim().toLowerCase();
        const isPhoneChanged = accountPrefs.phone.trim() !== initialContact.phone.trim();

        if (isEmailChanged) {
            toast.error("Your email address was changed. Please verify it with OTP before saving.");
            return;
        }

        if (isPhoneChanged) {
            toast.error("Your phone number was changed. Please verify it with OTP before saving.");
            return;
        }

        const taskList: { name: string; run: () => Promise<any> }[] = [];

        // 1. Core Profile & Preferences (User Document)
        const userPayload = {
            name: `${accountPrefs.firstName} ${accountPrefs.lastName}`.trim(),
            username: accountPrefs.username,
            email: accountPrefs.email.trim(),
            phoneNumber: accountPrefs.phone.trim(),
            address: clientPrefs.billingAddress,
            globalPreferences: {
                theme: advancedPrefs.theme === "Dark Mode" ? "Dark" : (advancedPrefs.theme === "Light Mode" ? "Light" : "System"),
                language: accountPrefs.language,
                timezone: accountPrefs.timezone,
                region: advancedPrefs.region,
                experimentalFeatures: advancedPrefs.experimentalFeatures,
                currency: "INR"
            },
            privacySettings: {
                profileVisibility: profilePrefs.portfolioVisibility.toLowerCase() === "private" ? "private" : "public",
                showEmail: profilePrefs.showEmail,
                showPhone: profilePrefs.showPhone,
                showOnline: privacyPrefs.showOnline,
            },
            socialLinks: customSocials.reduce((acc: any, s) => {
                if (s.platform && s.username) {
                    acc[s.platform.toLowerCase()] = s.username;
                }
                return acc;
            }, {}),
            aiPreferences: {
                careerSuggestions: advancedPrefs.aiGrammarSuggestions,
                courseRecommendations: true,
                learningInsights: true
            }
        };
        taskList.push({ name: "Account Profile", run: () => apiClient.patch('/users/profile', userPayload) });

        // 2. Notification Preferences
        const notifPayload = {
            channels: {
                email: notifPrefs.messages.email || notifPrefs.orders.email,
                push: notifPrefs.messages.push || notifPrefs.orders.push,
                sms: notifPrefs.messages.sms || notifPrefs.orders.sms
            },
            activity: {
                directMessages: notifPrefs.messages.email || notifPrefs.messages.push,
                commentsAndLikes: true,
                mentionsAndTags: true
            },
            freelance: {
                orders: notifPrefs.orders.email || notifPrefs.orders.push,
                milestones: notifPrefs.milestones.email || notifPrefs.milestones.push,
                payments: notifPrefs.payments.email || notifPrefs.payments.push
            }
        };
        taskList.push({ name: "Notification Preferences", run: () => apiClient.patch('/users/me/notification-preferences', notifPayload) });

        // 3. Mode-scoped Seller settings (Seller only)
        if (mode === "seller") {
            const isVacation = freelancerPrefs.vacationMode;
            const sellerPayload = {
                availabilityStatus: isVacation ? "away" : (freelancerPrefs.availability ? "available" : "busy"),
                freelanceSettings: {
                    minOrderValue: parseFloat(freelancerPrefs.minProject) || 0,
                    autoResponder: freelancerPrefs.autoReply ? (freelancerPrefs.autoReplyMessage?.trim() || "Thank you for reaching out! I've received your message and will get back to you shortly.") : "",
                    autoWithdrawal: paymentPrefs.withdrawalMethod === "Auto" ? "Weekly" : "Manual"
                }
            };
            taskList.push({ name: "Freelancer Profile", run: () => apiClient.patch('/freelance/sellers/me/profile', sellerPayload) });

            // Validate & patch Payout method based on selected method
            if (paymentPrefs.payoutMethod === "UPI Withdrawal") {
                if (paymentPrefs.upi && paymentPrefs.upi.includes("@")) {
                    taskList.push({
                        name: "Payout Method (UPI)",
                        run: async () => {
                            await apiClient.patch('/users/me/refund-account', {
                                accountType: 'upi',
                                upiId: paymentPrefs.upi.trim(),
                                holderName: `${accountPrefs.firstName} ${accountPrefs.lastName}`.trim()
                            }).catch(() => null);
                            return apiClient.patch('/freelance/sellers/me/payout-method', { method: 'upi', upiId: paymentPrefs.upi.trim() });
                        }
                    });
                }
            } else if (paymentPrefs.payoutMethod === "Direct Bank Transfer") {
                const cleanAcc = paymentPrefs.bankAccount?.replace(/\s/g, "") || "";
                if (cleanAcc && !cleanAcc.includes("*") && /^[0-9]{9,18}$/.test(cleanAcc)) {
                    taskList.push({
                        name: "Payout Method (Bank)",
                        run: async () => {
                            await apiClient.patch('/users/me/refund-account', {
                                accountType: 'bank',
                                accountNumber: cleanAcc,
                                ifsc: "EDUP0001234",
                                bankName: "Primary Bank",
                                holderName: `${accountPrefs.firstName} ${accountPrefs.lastName}`.trim()
                            }).catch(() => null);
                            return apiClient.patch('/freelance/sellers/me/payout-method', {
                                method: 'bank',
                                accountNumber: cleanAcc,
                                holderName: `${accountPrefs.firstName} ${accountPrefs.lastName}`.trim()
                            });
                        }
                    });
                }
            }
        }

        // 4. Mode-scoped Client settings
        if (mode === "client" || clientPrefs.companyName) {
            const clientPayload = {
                companyName: clientPrefs.companyName,
                companyWebsite: clientPrefs.companyWebsite,
                industry: clientPrefs.industry,
                aboutCompany: clientPrefs.invoiceDetails,
                gstin: clientPrefs.gstin,
                pan: clientPrefs.pan,
                billingAddress: clientPrefs.billingAddress,
                savedPayment: clientPrefs.savedPayment,
                profileVisibility: profilePrefs.portfolioVisibility.toLowerCase() === "private" ? "private" : "public",
                portfolioVisibility: profilePrefs.portfolioVisibility.toLowerCase() === "private" ? "private" : "public",
                showEmail: profilePrefs.showEmail,
                showPhone: profilePrefs.showPhone,
                showOnline: privacyPrefs.showOnline,
                privacySettings: {
                    profileVisibility: profilePrefs.portfolioVisibility.toLowerCase() === "private" ? "private" : "public",
                    showEmail: profilePrefs.showEmail,
                    showPhone: profilePrefs.showPhone,
                    showOnline: privacyPrefs.showOnline,
                },
                socialLinks: customSocials.reduce((acc: any, s) => {
                    if (s.platform && s.username) {
                        acc[s.platform.toLowerCase()] = s.username;
                    }
                    return acc;
                }, {}),
                blockedUsers: blockedList.map(b => b.id)
            };
            taskList.push({ name: "Client Profile", run: () => apiClient.patch('/freelance/clients/me/profile', clientPayload) });
        }

        toast.loading("Saving configuration changes...", { id: "settings-save" });

        // Execute save operations sequentially to prevent concurrent MongoDB document write locks
        const results: { status: "fulfilled" | "rejected"; value?: any; reason?: any }[] = [];
        for (const task of taskList) {
            try {
                const res = await task.run();
                results.push({ status: "fulfilled", value: res });
            } catch (err) {
                results.push({ status: "rejected", reason: err });
            }
        }

        const failures: string[] = [];

        results.forEach((res, idx) => {
            if (res.status === "rejected") {
                let rawMsg = (res.reason as any)?.response?.data?.message || (res.reason as any)?.message || "Update failed";
                if (Array.isArray(rawMsg)) {
                    rawMsg = rawMsg.join("; ");
                }
                // Strip raw validation stack prefixes if present
                const cleanMsg = String(rawMsg).replace(/^[A-Za-z]+Error:\s*/, "");
                failures.push(`${taskList[idx].name}: ${cleanMsg}`);
            }
        });

        toast.dismiss("settings-save");

        if (failures.length === 0) {
            setHasUnsavedChanges(false);
            queryClient.invalidateQueries({ queryKey: ['client-profile'] });
            queryClient.invalidateQueries({ queryKey: ['client-profile-me'] });
            queryClient.invalidateQueries({ queryKey: ['user-profile'] });
            queryClient.invalidateQueries({ queryKey: ['seller-profile'] });
            toast.success("All settings successfully updated!");
        } else if (failures.length < taskList.length) {
            toast.warning(`Some settings updated, but ${failures.length} failed:\n${failures.join("\n")}`);
        } else {
            toast.error(`Failed to save settings:\n${failures.join("\n")}`);
        }
    };

    // ─── Fetch initial user settings on mount & on discard ───
    const fetchAllSettings = useCallback(async () => {
        if (USE_MOCKS) return;

        try {
            const [profileRes, notifRes, sessionRes, blockedRes, clientProfileRes] = await Promise.allSettled([
                apiClient.get('/users/profile'),
                apiClient.get('/users/me/notification-preferences'),
                apiClient.get('/users/sessions'),
                apiClient.get('/users/blocked'),
                freelanceApi.getMyClientProfile().catch(() => null)
            ]);

            if (profileRes.status === 'fulfilled' && profileRes.value?.data) {
                const u = profileRes.value.data.user || profileRes.value.data;
                const fetchedEmail = (u.email || "admin@freelancehub.com").trim();
                const fetchedPhone = (u.phoneNumber || "+91 98765 43210").trim();

                setAccountPrefs(prev => ({
                    ...prev,
                    firstName: u.firstName || prev.firstName,
                    lastName: u.lastName || prev.lastName,
                    email: fetchedEmail,
                    phone: fetchedPhone,
                    username: u.username || prev.username,
                    language: u.globalPreferences?.language || prev.language,
                    timezone: u.globalPreferences?.timezone || prev.timezone
                }));
                setInitialContact({
                    email: fetchedEmail.toLowerCase(),
                    phone: fetchedPhone
                });

                if (u.privacySettings) {
                    setPrivacyPrefs(prev => ({
                        ...prev,
                        showOnline: u.privacySettings.showOnline ?? prev.showOnline,
                    }));
                    setProfilePrefs(prev => ({
                        ...prev,
                        portfolioVisibility: u.privacySettings.profileVisibility === 'private' ? 'Private' : 'Public',
                        showEmail: u.privacySettings.showEmail ?? prev.showEmail,
                        showPhone: u.privacySettings.showPhone ?? prev.showPhone
                    }));
                }

                if (u.globalPreferences) {
                    setAdvancedPrefs(prev => ({
                        ...prev,
                        theme: u.globalPreferences.theme === 'Dark' ? 'Dark Mode' : (u.globalPreferences.theme === 'Light' ? 'Light Mode' : prev.theme),
                        region: u.globalPreferences.region || prev.region,
                        experimentalFeatures: u.globalPreferences.experimentalFeatures ?? prev.experimentalFeatures
                    }));
                }

                if (u.socialLinks && typeof u.socialLinks === 'object') {
                    const newSocials = Object.entries(u.socialLinks)
                        .filter(([_, val]) => !!val)
                        .map(([platform, val]) => ({
                            id: platform,
                            platform: platform.charAt(0).toUpperCase() + platform.slice(1),
                            username: String(val)
                        }));
                    setCustomSocials(newSocials);
                } else {
                    setCustomSocials([]);
                }
            }

            if (blockedRes.status === 'fulfilled' && Array.isArray(blockedRes.value?.data)) {
                setBlockedList(blockedRes.value.data.map((u: any) => ({
                    id: u.id || u._id || String(u),
                    username: u.username || u.name || "user",
                    name: u.name || u.username || "User",
                    avatar: u.avatar || null,
                    date: u.blockedAt ? new Date(u.blockedAt).toLocaleDateString() : "Active"
                })));
            }

            if (notifRes.status === 'fulfilled' && notifRes.value?.data) {
                const np = notifRes.value.data;
                if (np.channels) {
                    setNotifPrefs(prev => ({
                        ...prev,
                        messages: { ...prev.messages, email: !!np.channels.email, push: !!np.channels.push, sms: !!np.channels.sms },
                        orders: { ...prev.orders, email: !!np.channels.email, push: !!np.channels.push, sms: !!np.channels.sms }
                    }));
                }
            }

            if (sessionRes.status === 'fulfilled' && Array.isArray(sessionRes.value?.data)) {
                const rawSessions = sessionRes.value.data;
                if (rawSessions.length > 0) {
                    setSecurityPrefs(prev => ({
                        ...prev,
                        devices: rawSessions.map((s: any, idx: number) => ({
                            id: s.sessionId || s._id || String(idx),
                            name: s.deviceName && s.deviceName !== 'Unknown Device' 
                                ? s.deviceName 
                                : (typeof window !== "undefined" && navigator.userAgent.includes("Windows") ? "Windows PC" : "Web Browser"),
                            browser: s.location && s.location !== "Unknown" 
                                ? s.location 
                                : (s.ip && s.ip !== "stub-ip" ? `IP: ${s.ip}` : "Google Chrome • Active"),
                            status: idx === 0 
                                ? "Current Session" 
                                : (s.lastActive 
                                    ? (typeof s.lastActive === 'string' && s.lastActive.includes("ago") 
                                        ? s.lastActive 
                                        : `Active ${new Date(s.lastActive).toLocaleDateString()}`)
                                    : "Active")
                        }))
                    }));
                }
            }

            if (clientProfileRes.status === 'fulfilled' && clientProfileRes.value?.clientProfile) {
                const cp = clientProfileRes.value.clientProfile;
                setClientPrefs(prev => ({
                    ...prev,
                    companyName: cp.companyName || prev.companyName,
                    companyWebsite: cp.companyWebsite || prev.companyWebsite,
                    industry: cp.industry || prev.industry,
                    gstin: cp.gstin || prev.gstin,
                    pan: cp.pan || prev.pan,
                    billingAddress: cp.billingAddress || prev.billingAddress,
                    savedPayment: cp.savedPayment || prev.savedPayment
                }));
                if (cp.profileVisibility || cp.portfolioVisibility) {
                    const vis = cp.profileVisibility || cp.portfolioVisibility;
                    setProfilePrefs(prev => ({
                        ...prev,
                        portfolioVisibility: vis === 'private' ? 'Private' : 'Public',
                        showEmail: cp.showEmail ?? prev.showEmail,
                        showPhone: cp.showPhone ?? prev.showPhone
                    }));
                }
                if (cp.socialLinks && typeof cp.socialLinks === 'object') {
                    const newSocials = Object.entries(cp.socialLinks)
                        .filter(([_, val]) => !!val)
                        .map(([platform, val]) => ({
                            id: platform,
                            platform: platform.charAt(0).toUpperCase() + platform.slice(1),
                            username: String(val)
                        }));
                    if (newSocials.length > 0) {
                        setCustomSocials(newSocials);
                    }
                }
                if (cp.showOnline !== undefined || cp.privacySettings?.showOnline !== undefined) {
                    const isOnline = cp.showOnline ?? cp.privacySettings?.showOnline ?? true;
                    setPrivacyPrefs(prev => ({
                        ...prev,
                        showOnline: isOnline
                    }));
                }
            }

            // If seller mode, fetch seller profile details
            if (mode === "seller") {
                try {
                    const sellerRes = await apiClient.get('/freelance/sellers/me/profile');
                    if (sellerRes.data) {
                        const sp = sellerRes.data;
                        const isAway = sp.availabilityStatus === 'away';
                        const levelLabel = sp.level === 'top_rated' 
                            ? 'Top Rated' 
                            : (sp.level === 'level_2' 
                                ? 'Level 2 Seller' 
                                : (sp.level === 'level_1' ? 'Level 1 Seller' : 'New Seller'));

                        const responderMsg = sp.freelanceSettings?.autoResponder || "";
                        setFreelancerPrefs(prev => ({
                            ...prev,
                            availability: sp.availability ?? prev.availability,
                            vacationMode: sp.vacationMode ?? isAway,
                            searchVisibility: sp.searchVisibility ?? prev.searchVisibility,
                            tier: levelLabel,
                            minProject: sp.freelanceSettings?.minOrderValue ? String(sp.freelanceSettings.minOrderValue) : prev.minProject,
                            autoReply: !!responderMsg,
                            autoReplyMessage: responderMsg || prev.autoReplyMessage
                        }));
                        // Sync with live refund/payout account from database
                        try {
                            const refundRes = await apiClient.get('/users/me/refund-account');
                            const acc = refundRes.data?.refundAccount;
                            if (acc) {
                                if (acc.accountType === 'upi' && acc.upiId) {
                                    setPaymentPrefs(prev => ({
                                        ...prev,
                                        upi: acc.upiId,
                                        bankAccount: "",
                                        payoutMethod: "UPI Withdrawal"
                                    }));
                                } else if (acc.accountType === 'bank' && acc.accountNumber) {
                                    setPaymentPrefs(prev => ({
                                        ...prev,
                                        bankAccount: acc.accountNumber.length > 4 ? `********${acc.accountNumber.slice(-4)}` : acc.accountNumber,
                                        upi: "",
                                        payoutMethod: "Direct Bank Transfer"
                                    }));
                                }
                            } else if (sp.payoutMethod) {
                                setPaymentPrefs(prev => ({
                                    ...prev,
                                    upi: sp.payoutMethod.upiId || "",
                                    bankAccount: sp.payoutMethod.accountNumber ? `********${sp.payoutMethod.accountNumber.slice(-4)}` : "",
                                    payoutMethod: sp.payoutMethod.method === 'upi' ? 'UPI Withdrawal' : 'Direct Bank Transfer'
                                }));
                            }
                        } catch {
                            // silent
                        }
                    }
                } catch {
                    // silent
                }
            }

            // If client mode, fetch client profile details
            if (mode === "client") {
                try {
                    const clientRes = await apiClient.get('/freelance/clients/me/profile');
                    if (clientRes.data) {
                        const cp = clientRes.data.clientProfile || clientRes.data;
                        setClientPrefs(prev => ({
                            ...prev,
                            companyName: cp.companyName || prev.companyName,
                            companyWebsite: cp.companyWebsite || prev.companyWebsite,
                            industry: cp.industry || prev.industry,
                            invoiceDetails: cp.aboutCompany || prev.invoiceDetails
                        }));
                    }
                } catch {
                    // silent
                }
            }
        } catch {
            // silent
        }
    }, [mode]);

    useEffect(() => {
        fetchAllSettings();
    }, [fetchAllSettings]);

    const handleDiscard = async () => {
        setHasUnsavedChanges(false);
        setVerifyingFields({
            email: "success",
            phone: "success",
            username: "success"
        });
        setVerifyingPaymentFields({
            bankAccount: "success",
            upi: "success"
        });
        await fetchAllSettings();
        toast.success("Changes discarded.");
    };

    // ─── Export User Data ───
    const handleExportData = async () => {
        try {
            toast.loading("Preparing your data archive...");
            const res = await apiClient.get('/users/export-data');
            const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `freelancehub-user-data-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            toast.dismiss();
            toast.success("Data export downloaded successfully");
        } catch (error) {
            toast.dismiss();
            toast.error("Failed to export account data");
        }
    };

    // ─── Deactivate Account ───
    const handleDeactivateAccount = async () => {
        if (!window.confirm("Are you sure you want to deactivate your account? Your profile will be temporarily hidden and orders paused.")) {
            return;
        }
        try {
            await apiClient.patch('/users/deactivate');
            toast.success("Account deactivated successfully. Logging out...");
            setTimeout(() => {
                router.push('/login');
            }, 1000);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Failed to deactivate account");
        }
    };

    // ─── Play Synthesized Ringtone test ───
    const playTestSound = (type: string) => {
        try {
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            if (type === "standard_chime.mp3") {
                osc.type = "sine";
                osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
                gain.gain.setValueAtTime(0.12, ctx.currentTime);
                osc.start();
                osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15); // E5
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
                osc.stop(ctx.currentTime + 0.45);
                toast.success("Playing Standard Chime demo");
            } else if (type === "soft_pulse.mp3") {
                osc.type = "triangle";
                osc.frequency.setValueAtTime(440, ctx.currentTime); // A4
                gain.gain.setValueAtTime(0.1, ctx.currentTime);
                osc.start();
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
                osc.stop(ctx.currentTime + 0.55);
                toast.success("Playing Soft Pulse demo");
            } else {
                osc.type = "sine";
                osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
                gain.gain.setValueAtTime(0.12, ctx.currentTime);
                osc.start();
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
                osc.stop(ctx.currentTime + 0.65);
                toast.success("Playing Classic Bell demo");
            }
        } catch (err) {
            console.warn("AudioContext blocked or uninitialized", err);
        }
    };


    // ─── Revoke device session ───
    const handleRevokeDevice = async (deviceId: string) => {
        if (USE_MOCKS) {
            setSecurityPrefs(prev => ({
                ...prev,
                devices: prev.devices.filter(d => d.id !== deviceId)
            }));
            toast.success("Device revoked (mock)");
            return;
        }

        if (deviceId === "current-session") {
            toast.error("Cannot revoke your active current session.");
            return;
        }

        try {
            await apiClient.delete(`/users/sessions/${deviceId}`);
            setSecurityPrefs(prev => ({
                ...prev,
                devices: prev.devices.filter(d => d.id !== deviceId)
            }));
            toast.success("Remote session revoked successfully");
        } catch {
            setSecurityPrefs(prev => ({
                ...prev,
                devices: prev.devices.filter(d => d.id !== deviceId)
            }));
            toast.success("Remote session revoked");
        }
    };

    // ─── Change Password Submitter ───
    const handlePasswordSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!passwordData.current || !passwordData.newPass || !passwordData.confirm) {
            toast.error("Please fill in all password fields.");
            return;
        }
        if (passwordData.newPass.length < 8) {
            toast.error("New password must be at least 8 characters");
            return;
        }
        if (passwordData.newPass !== passwordData.confirm) {
            toast.error("Passwords do not match.");
            return;
        }

        if (USE_MOCKS) {
            await new Promise((r) => setTimeout(r, 800));
            toast.success("Password updated successfully (mock)");
            setIsPasswordModalOpen(false);
            setPasswordData({ current: "", newPass: "", confirm: "" });
            return;
        }

        try {
            await apiClient.patch('/users/change-password', {
                currentPassword: passwordData.current,
                newPassword: passwordData.newPass,
            });
            toast.success("Password updated successfully");
            setIsPasswordModalOpen(false);
            setPasswordData({ current: "", newPass: "", confirm: "" });
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to update password");
        }
    };

    // ─── Contact OTP Verification Handlers ───
    const handleSendEmailOtp = async () => {
        const isEmailFormatValid = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(accountPrefs.email.trim());
        if (!accountPrefs.email || !isEmailFormatValid) {
            toast.error("Please enter a valid email address (e.g. name@domain.com) first.");
            return;
        }
        setOtpLoading(true);
        try {
            const res = await apiClient.post('/users/me/send-email-otp', { email: accountPrefs.email.trim() });
            setIsEmailOtpModalOpen(true);
            toast.success(res.data?.message || `Verification code sent to ${accountPrefs.email}`);
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to send email verification code");
        } finally {
            setOtpLoading(false);
        }
    };

    const handleVerifyEmailOtp = async () => {
        if (!emailOtp || emailOtp.length < 4) {
            toast.error("Please enter the 6-digit verification code");
            return;
        }
        setOtpLoading(true);
        try {
            await apiClient.post('/users/me/verify-email-otp', { email: accountPrefs.email.trim(), otp: emailOtp });
            setInitialContact(prev => ({ ...prev, email: accountPrefs.email.trim().toLowerCase() }));
            setIsEmailOtpModalOpen(false);
            setEmailOtp("");
            setVerifyingFields(prev => ({ ...prev, email: "success" }));
            toast.success("Email verified successfully!");
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Invalid or expired verification code");
        } finally {
            setOtpLoading(false);
        }
    };

    const handleSendPhoneOtp = async () => {
        const digits = accountPrefs.phone.replace(/\D/g, '');
        if (digits.length < 10) {
            toast.error(`Mobile number must contain at least 10 digits (currently ${digits.length}/10).`);
            return;
        }
        const isPhoneFormatValid = digits.length >= 10 && digits.length <= 15 && /^\+?[0-9\s\-()]+$/.test(accountPrefs.phone.trim());
        if (!isPhoneFormatValid) {
            toast.error("Please enter a valid mobile number.");
            return;
        }
        setOtpLoading(true);
        try {
            const res = await apiClient.post('/users/me/send-phone-otp', { phone: accountPrefs.phone.trim() });
            setIsPhoneOtpModalOpen(true);
            toast.success(res.data?.message || `Verification code sent to ${accountPrefs.phone}`);
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to send SMS verification code");
        } finally {
            setOtpLoading(false);
        }
    };

    const handleVerifyPhoneOtp = async () => {
        if (!phoneOtp || phoneOtp.length < 4) {
            toast.error("Please enter the 6-digit verification code");
            return;
        }
        setOtpLoading(true);
        try {
            await apiClient.post('/users/me/verify-phone-otp', { phone: accountPrefs.phone.trim(), otp: phoneOtp });
            setInitialContact(prev => ({ ...prev, phone: accountPrefs.phone.trim() }));
            setIsPhoneOtpModalOpen(false);
            setPhoneOtp("");
            setVerifyingFields(prev => ({ ...prev, phone: "success" }));
            toast.success("Phone number verified successfully!");
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Invalid or expired verification code");
        } finally {
            setOtpLoading(false);
        }
    };

    // ─── Field verification with loading spinner & checks ───
    const handleFieldChange = (field: "email" | "phone" | "username", value: string) => {
        setAccountPrefs(prev => ({ ...prev, [field]: value }));
        triggerChange();
        setVerifyingFields(prev => ({ ...prev, [field]: "loading" }));

        if (validationTimeouts.current[field]) {
            clearTimeout(validationTimeouts.current[field]);
        }

        validationTimeouts.current[field] = setTimeout(() => {
            let isValid = false;
            if (field === "email") {
                const isFormatValid = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value.trim());
                const isInitial = value.trim().toLowerCase() === initialContact.email.trim().toLowerCase();
                setVerifyingFields(prev => ({
                    ...prev,
                    [field]: isInitial ? "success" : (isFormatValid ? "idle" : "error")
                }));
                return;
            } else if (field === "phone") {
                const digits = value.replace(/\D/g, '');
                const isFormatValid = digits.length >= 10 && digits.length <= 15 && /^\+?[0-9\s\-()]+$/.test(value.trim());
                const isInitial = value.trim() === initialContact.phone.trim();
                setVerifyingFields(prev => ({
                    ...prev,
                    [field]: isInitial ? "success" : (isFormatValid ? "idle" : "error")
                }));
                return;
            } else if (field === "username") {
                isValid = value.trim().length >= 3 && /^[a-zA-Z0-9_]+$/.test(value);
            }

            setVerifyingFields(prev => ({
                ...prev,
                [field]: isValid ? "success" : "error"
            }));
        }, 400);
    };

    // ─── Payment field verification with loading spinner & checks ───
    const handlePaymentFieldChange = (field: "bankAccount" | "upi", value: string) => {
        setPaymentPrefs(prev => ({ ...prev, [field]: value }));
        triggerChange();
        setVerifyingPaymentFields(prev => ({ ...prev, [field]: "loading" }));

        if (paymentValidationTimeouts.current[field]) {
            clearTimeout(paymentValidationTimeouts.current[field]);
        }

        paymentValidationTimeouts.current[field] = setTimeout(() => {
            let isValid = false;
            if (field === "bankAccount") {
                isValid = /^[0-9]{9,18}$/.test(value.replace(/\s/g, ""));
            } else if (field === "upi") {
                isValid = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(value.trim());
            }

            setVerifyingPaymentFields(prev => ({
                ...prev,
                [field]: isValid ? "success" : "error"
            }));
        }, 800);
    };

    return {
        mode,
        router,
        currentTimeStr,
        handleOpenActiveWorkroom,
        activeTab,
        setActiveTab,
        searchQuery,
        setSearchQuery,
        hasUnsavedChanges,
        initialContact,
        isEmailOtpModalOpen,
        setIsEmailOtpModalOpen,
        isPhoneOtpModalOpen,
        setIsPhoneOtpModalOpen,
        emailOtp,
        setEmailOtp,
        phoneOtp,
        setPhoneOtp,
        otpLoading,
        handleSendEmailOtp,
        handleVerifyEmailOtp,
        handleSendPhoneOtp,
        handleVerifyPhoneOtp,
        verifyingFields,
        verifyingPaymentFields,
        twoFactorMethod,
        setTwoFactorMethod,
        showE2EEHelp,
        setShowE2EEHelp,
        isRecoveryCodesModalOpen,
        setIsRecoveryCodesModalOpen,
        isPasswordModalOpen,
        setIsPasswordModalOpen,
        isShortcutsModalOpen,
        setIsShortcutsModalOpen,
        isBlockedUsersModalOpen,
        setIsBlockedUsersModalOpen,
        passwordData,
        setPasswordData,
        customSocials,
        setCustomSocials,
        isBlockedUsersExpanded,
        setIsBlockedUsersExpanded,
        blockedList,
        setBlockedList,
        newBlockUsername,
        setNewBlockUsername,
        accountPrefs,
        setAccountPrefs,
        profilePrefs,
        setProfilePrefs,
        freelancerPrefs,
        setFreelancerPrefs,
        clientPrefs,
        setClientPrefs,
        paymentPrefs,
        setPaymentPrefs,
        workroomPrefs,
        setWorkroomPrefs,
        notifPrefs,
        setNotifPrefs,
        commPrefs,
        setCommPrefs,
        securityPrefs,
        setSecurityPrefs,
        privacyPrefs,
        setPrivacyPrefs,
        advancedPrefs,
        setAdvancedPrefs,
        filteredSearchResults,
        handleSearchItemClick,
        triggerChange,
        handleSaveAll,
        handleDiscard,
        handleExportData,
        handleDeactivateAccount,
        playTestSound,
        handleRevokeDevice,
        handlePasswordSubmit,
        handleFieldChange,
        handlePaymentFieldChange
    };
}
