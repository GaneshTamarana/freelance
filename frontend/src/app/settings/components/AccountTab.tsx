import React, { useState } from "react";
import { RefreshCw, Check, X, Download, EyeOff, ShieldCheck, Mail, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { AccountPrefs } from "@/types/settings";
import { OtpVerificationModal } from "./OtpVerificationModal";
import { ChevronDown } from "lucide-react";

function CustomSelect({ value, onChange, options, placeholder }: { value: string, onChange: (val: string) => void, options: { label: string, value: string }[], placeholder?: string }) {
    const [isOpen, setIsOpen] = useState(false);
    const [dropDirection, setDropDirection] = useState<"down" | "up">("down");
    const containerRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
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
        <div className="relative w-full" ref={containerRef}>
            <button
                type="button"
                onClick={toggleDropdown}
                className="w-full h-10 px-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-sm font-medium outline-none cursor-pointer flex items-center justify-between transition-all hover:border-slate-300 dark:hover:border-zinc-700"
            >
                <span className="truncate text-slate-700 dark:text-zinc-200">{selectedOption ? selectedOption.label : (placeholder || "Select...")}</span>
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
                                className={`w-full text-left px-3.5 py-2 text-sm transition-colors ${
                                    value === opt.value 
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
    );
}

interface AccountTabProps {
    state: {
        accountPrefs: AccountPrefs;
        setAccountPrefs: (prefs: AccountPrefs) => void;
        currentTimeStr: string;
        initialContact?: { email: string; phone: string };
        isEmailOtpModalOpen: boolean;
        setIsEmailOtpModalOpen: (open: boolean) => void;
        isPhoneOtpModalOpen: boolean;
        setIsPhoneOtpModalOpen: (open: boolean) => void;
        emailOtp: string;
        setEmailOtp: (otp: string) => void;
        phoneOtp: string;
        setPhoneOtp: (otp: string) => void;
        otpLoading: boolean;
        handleSendEmailOtp: () => Promise<void>;
        handleVerifyEmailOtp: () => Promise<void>;
        handleSendPhoneOtp: () => Promise<void>;
        handleVerifyPhoneOtp: () => Promise<void>;
        verifyingFields: Record<string, "idle" | "loading" | "success" | "error">;
        handleFieldChange: (field: "email" | "phone" | "username", value: string) => void;
        triggerChange: () => void;
        handleExportData?: () => void;
        handleDeactivateAccount?: () => void;
    };
}

export const COUNTRY_PREFIXES = [
    { code: "+91", country: "IN", name: "India", flag: "🇮🇳" },
    { code: "+1", country: "US", name: "United States", flag: "🇺🇸" },
    { code: "+44", country: "GB", name: "United Kingdom", flag: "🇬🇧" },
    { code: "+61", country: "AU", name: "Australia", flag: "🇦🇺" },
    { code: "+971", country: "AE", name: "UAE", flag: "🇦🇪" },
    { code: "+49", country: "DE", name: "Germany", flag: "🇩🇪" },
    { code: "+33", country: "FR", name: "France", flag: "🇫🇷" },
    { code: "+65", country: "SG", name: "Singapore", flag: "🇸🇬" },
    { code: "+81", country: "JP", name: "Japan", flag: "🇯🇵" },
    { code: "+82", country: "KR", name: "South Korea", flag: "🇰🇷" },
    { code: "+86", country: "CN", name: "China", flag: "🇨🇳" },
    { code: "+7", country: "RU", name: "Russia", flag: "🇷🇺" },
    { code: "+55", country: "BR", name: "Brazil", flag: "🇧🇷" },
    { code: "+27", country: "ZA", name: "South Africa", flag: "🇿🇦" },
    { code: "+966", country: "SA", name: "Saudi Arabia", flag: "🇸🇦" },
    { code: "+60", country: "MY", name: "Malaysia", flag: "🇲🇾" },
    { code: "+62", country: "ID", name: "Indonesia", flag: "🇮🇩" },
    { code: "+63", country: "PH", name: "Philippines", flag: "🇵🇭" },
    { code: "+880", country: "BD", name: "Bangladesh", flag: "🇧🇩" },
    { code: "+92", country: "PK", name: "Pakistan", flag: "🇵🇰" },
    { code: "+94", country: "LK", name: "Sri Lanka", flag: "🇱🇰" },
    { code: "+977", country: "NP", name: "Nepal", flag: "🇳🇵" },
];

export function AccountTab({ state }: AccountTabProps) {
    const { data: session } = useSession();

    const {
        accountPrefs,
        setAccountPrefs,
        currentTimeStr,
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
        handleFieldChange,
        triggerChange
    } = state;

    const isEmailChanged = initialContact?.email
        ? accountPrefs.email.trim().toLowerCase() !== initialContact.email.trim().toLowerCase()
        : false;
    const isPhoneChanged = initialContact?.phone
        ? accountPrefs.phone.trim() !== initialContact.phone.trim()
        : false;

    // Parse country code and national number
    const matchedPrefix = COUNTRY_PREFIXES.find(cp => accountPrefs.phone.startsWith(cp.code)) || { code: "+91", country: "IN", flag: "🇮🇳" };
    const currentPrefix = matchedPrefix.code;
    const nationalNumber = accountPrefs.phone.startsWith(currentPrefix)
        ? accountPrefs.phone.slice(currentPrefix.length).trim()
        : accountPrefs.phone.replace(/^\+\d{1,4}/, '').trim();

    const handlePrefixChange = (newPrefix: string) => {
        const cleanDigits = nationalNumber.replace(/\D/g, '');
        const updated = `${newPrefix}${cleanDigits}`;
        handleFieldChange("phone", updated);
    };

    const handleNationalNumberChange = (newNational: string) => {
        const cleanDigits = newNational.replace(/\D/g, '');
        const updated = `${currentPrefix}${cleanDigits}`;
        handleFieldChange("phone", updated);
    };

    // Strict validation constraints
    const isEmailFormatValid = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(accountPrefs.email.trim());
    const phoneDigits = nationalNumber.replace(/\D/g, '');
    const isPhoneFormatValid = phoneDigits.length >= 10 && phoneDigits.length <= 15;

    return (
        <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
            <div className="space-y-1 border-b border-slate-100 dark:border-zinc-800 pb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                    Account Settings
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                    Manage your personal account information and system defaults.
                </p>
            </div>

            <div className="space-y-4">
                <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                        Profile Information
                    </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">First Name</label>
                        <input
                            type="text"
                            disabled={true}
                            value={accountPrefs.firstName}
                            onChange={(e) => { setAccountPrefs({ ...accountPrefs, firstName: e.target.value }); triggerChange(); }}
                            className="w-full h-10 px-3.5 bg-slate-100/70 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-sm font-medium outline-none transition-all cursor-not-allowed opacity-75"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Last Name</label>
                        <input
                            type="text"
                            disabled={true}
                            value={accountPrefs.lastName}
                            onChange={(e) => { setAccountPrefs({ ...accountPrefs, lastName: e.target.value }); triggerChange(); }}
                            className="w-full h-10 px-3.5 bg-slate-100/70 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-sm font-medium outline-none transition-all cursor-not-allowed opacity-75"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Email Address Field */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Email Address</label>
                            {isEmailChanged ? (
                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 rounded-full">
                                    Unverified
                                </span>
                            ) : (
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                                    <Check size={10} /> Verified
                                </span>
                            )}
                        </div>
                        <div className="relative">
                            <input
                                type="email"
                                disabled={true}
                                value={accountPrefs.email}
                                onChange={(e) => handleFieldChange("email", e.target.value)}
                                className={`w-full h-10 pl-3.5 ${isEmailChanged ? 'pr-24' : 'pr-10'} bg-slate-100/70 dark:bg-zinc-900 border ${isEmailChanged ? (!isEmailFormatValid ? 'border-rose-300 dark:border-rose-500/50' : 'border-amber-300 dark:border-amber-500/50') : 'border-slate-200 dark:border-zinc-800'} rounded-[9px] text-sm font-medium outline-none transition-all cursor-not-allowed opacity-75`}
                            />
                            {isEmailChanged ? (
                                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center">
                                    <button
                                        type="button"
                                        onClick={handleSendEmailOtp}
                                        disabled={otpLoading || !isEmailFormatValid}
                                        className={`h-7 px-2.5 rounded-[7px] text-[11px] font-bold transition-all border-none flex items-center gap-1 shadow-2xs ${isEmailFormatValid
                                            ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer active:scale-95'
                                            : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed opacity-60'
                                            }`}
                                    >
                                        <ShieldCheck size={12} />
                                        Verify
                                    </button>
                                </div>
                            ) : (
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                                    {verifyingFields.email === "loading" && (
                                        <RefreshCw className="animate-spin text-indigo-500 w-4 h-4" />
                                    )}
                                    {verifyingFields.email === "success" && (
                                        <Check className="text-emerald-500 w-4 h-4" />
                                    )}
                                    {verifyingFields.email === "error" && (
                                        <X className="text-rose-500 w-4 h-4" />
                                    )}
                                </div>
                            )}
                        </div>
                        {isEmailChanged && (
                            <span className={`text-[11px] font-medium ${!isEmailFormatValid ? 'text-rose-500 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}`}>
                                {!isEmailFormatValid
                                    ? "Enter a valid email address (e.g. user@example.com) to enable verification."
                                    : <>Click <strong>Verify</strong> to receive a 6-digit OTP code before saving.</>}
                            </span>
                        )}
                    </div>

                    {/* Phone Number Field */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Phone Number</label>
                            {isPhoneChanged ? (
                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 rounded-full">
                                    Unverified
                                </span>
                            ) : (
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                                    <Check size={10} /> Verified
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            {/* Country Prefix Dropdown */}
                            <select
                                disabled={true}
                                value={currentPrefix}
                                onChange={(e) => handlePrefixChange(e.target.value)}
                                className="h-10 px-2.5 bg-slate-100/70 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-xs font-semibold text-slate-800 dark:text-zinc-200 outline-none cursor-not-allowed opacity-75 transition-all shrink-0"
                            >
                                {COUNTRY_PREFIXES.map((cp) => (
                                    <option key={`${cp.country}-${cp.code}`} value={cp.code}>
                                        {cp.flag} {cp.code} ({cp.country})
                                    </option>
                                ))}
                            </select>

                            {/* National Number Input */}
                            <div className="relative flex-1">
                                <input
                                    type="tel"
                                    disabled={true}
                                    value={nationalNumber}
                                    onChange={(e) => handleNationalNumberChange(e.target.value)}
                                    placeholder="9999999999"
                                    maxLength={15}
                                    className={`w-full h-10 pl-3.5 ${isPhoneChanged ? 'pr-24' : 'pr-10'} bg-slate-100/70 dark:bg-zinc-900 border ${isPhoneChanged ? (!isPhoneFormatValid ? 'border-rose-300 dark:border-rose-500/50' : 'border-amber-300 dark:border-amber-500/50') : 'border-slate-200 dark:border-zinc-800'} rounded-[9px] text-sm font-medium outline-none transition-all cursor-not-allowed opacity-75`}
                                />
                                {isPhoneChanged ? (
                                    <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center">
                                        <button
                                            type="button"
                                            onClick={handleSendPhoneOtp}
                                            disabled={otpLoading || !isPhoneFormatValid}
                                            className={`h-7 px-2.5 rounded-[7px] text-[11px] font-bold transition-all border-none flex items-center gap-1 shadow-2xs ${isPhoneFormatValid
                                                ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer active:scale-95'
                                                : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed opacity-60'
                                                }`}
                                        >
                                            <ShieldCheck size={12} />
                                            Verify
                                        </button>
                                    </div>
                                ) : (
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                                        {verifyingFields.phone === "loading" && (
                                            <RefreshCw className="animate-spin text-indigo-500 w-4 h-4" />
                                        )}
                                        {verifyingFields.phone === "success" && (
                                            <Check className="text-emerald-500 w-4 h-4" />
                                        )}
                                        {verifyingFields.phone === "error" && (
                                            <X className="text-rose-500 w-4 h-4" />
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                        {isPhoneChanged && (
                            <span className={`text-[11px] font-medium ${!isPhoneFormatValid ? 'text-rose-500 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}`}>
                                {phoneDigits.length < 10
                                    ? `Mobile number must contain at least 10 digits (currently ${phoneDigits.length}/10 digits).`
                                    : (!isPhoneFormatValid
                                        ? "Please enter a valid mobile number format."
                                        : <>Click <strong>Verify</strong> to receive a 6-digit SMS OTP code before saving.</>)}
                            </span>
                        )}
                    </div>

                    {/* Username Field */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Username</label>
                        <div className="relative">
                            <input
                                type="text"
                                value={accountPrefs.username}
                                onChange={(e) => handleFieldChange("username", e.target.value)}
                                className="w-full h-10 pl-3.5 pr-10 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-sm font-medium outline-none transition-all"
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                                {verifyingFields.username === "loading" && (
                                    <RefreshCw className="animate-spin text-indigo-500 w-4 h-4" />
                                )}
                                {verifyingFields.username === "success" && (
                                    <Check className="text-emerald-500 w-4 h-4" />
                                )}
                                {verifyingFields.username === "error" && (
                                    <X className="text-rose-500 w-4 h-4" />
                                )}
                            </div>
                        </div>
                        {verifyingFields.username === "error" && (
                            <span className="text-[11px] font-medium text-rose-500">At least 3 alphanumeric characters required.</span>
                        )}
                    </div>
                </div>
            </div>

            {/* Email OTP Verification Modal */}
            <OtpVerificationModal
                isOpen={isEmailOtpModalOpen}
                onClose={() => setIsEmailOtpModalOpen(false)}
                type="email"
                targetValue={accountPrefs.email}
                otp={emailOtp}
                setOtp={setEmailOtp}
                onVerify={handleVerifyEmailOtp}
                onResend={handleSendEmailOtp}
                loading={otpLoading}
            />

            {/* Phone OTP Verification Modal */}
            <OtpVerificationModal
                isOpen={isPhoneOtpModalOpen}
                onClose={() => setIsPhoneOtpModalOpen(false)}
                type="phone"
                targetValue={accountPrefs.phone}
                otp={phoneOtp}
                setOtp={setPhoneOtp}
                onVerify={handleVerifyPhoneOtp}
                onResend={handleSendPhoneOtp}
                loading={otpLoading}
            />

            <hr className="border-slate-100 dark:border-zinc-800 my-4" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Language</label>
                    <CustomSelect
                        value={accountPrefs.language}
                        onChange={(val) => { setAccountPrefs({ ...accountPrefs, language: val }); triggerChange(); }}
                        options={[
                            { value: "English (US)", label: "English (US)" },
                            { value: "English (UK)", label: "English (UK)" },
                            { value: "Spanish", label: "Spanish (Español)" },
                            { value: "French", label: "French (Français)" },
                            { value: "German", label: "German (Deutsch)" },
                            { value: "Chinese", label: "Chinese (简体中文)" },
                            { value: "Hindi", label: "Hindi (हिन्दी)" },
                            { value: "Arabic", label: "Arabic (العربية)" },
                            { value: "Portuguese", label: "Portuguese (Português)" },
                            { value: "Bengali", label: "Bengali (বাংলা)" },
                            { value: "Russian", label: "Russian (Русский)" },
                            { value: "Japanese", label: "Japanese (日本語)" },
                            { value: "Korean", label: "Korean (한국어)" },
                            { value: "Italian", label: "Italian (Italiano)" },
                            { value: "Dutch", label: "Dutch (Nederlands)" },
                            { value: "Turkish", label: "Turkish (Türkçe)" },
                        ]}
                    />
                    <span className="text-[11px] font-medium text-slate-500">Select your preferred system language.</span>
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Timezone</label>
                    <CustomSelect
                        value={accountPrefs.timezone}
                        onChange={(val) => { setAccountPrefs({ ...accountPrefs, timezone: val }); triggerChange(); }}
                        options={[
                            { value: "GMT+05:30 (IST)", label: "GMT+05:30 (IST) - India, New Delhi" },
                            { value: "GMT+00:00 (GMT/UTC)", label: "GMT+00:00 (GMT/UTC) - London, United Kingdom" },
                            { value: "GMT+01:00 (CET)", label: "GMT+01:00 (CET) - Paris, Berlin, Rome" },
                            { value: "GMT+02:00 (EET)", label: "GMT+02:00 (EET) - Cairo, Johannesburg" },
                            { value: "GMT+03:00 (MSK)", label: "GMT+03:00 (MSK) - Moscow, Riyadh, Istanbul" },
                            { value: "GMT+04:00 (GST)", label: "GMT+04:00 (GST) - Dubai, Baku" },
                            { value: "GMT+05:00 (PKT)", label: "GMT+05:00 (PKT) - Karachi, Islamabad" },
                            { value: "GMT+06:00 (BST)", label: "GMT+06:00 (BST) - Dhaka, Almaty" },
                            { value: "GMT+07:00 (WIB)", label: "GMT+07:00 (WIB) - Jakarta, Bangkok" },
                            { value: "GMT+08:00 (SGT)", label: "GMT+08:00 (SGT) - Singapore, Beijing, Perth" },
                            { value: "GMT+09:00 (JST)", label: "GMT+09:00 (JST) - Tokyo, Seoul" },
                            { value: "GMT+10:00 (AEST)", label: "GMT+10:00 (AEST) - Sydney, Melbourne" },
                            { value: "GMT+11:00 (AEDT)", label: "GMT+11:00 (AEDT) - Solomon Islands" },
                            { value: "GMT+12:00 (NZST)", label: "GMT+12:00 (NZST) - Auckland, Fiji" },
                            { value: "GMT-01:00 (AZOT)", label: "GMT-01:00 (AZOT) - Azores" },
                            { value: "GMT-03:00 (BRT)", label: "GMT-03:00 (BRT) - Buenos Aires, Sao Paulo" },
                            { value: "GMT-04:00 (AST)", label: "GMT-04:00 (AST) - Halifax, Santiago" },
                            { value: "GMT-05:00 (EST)", label: "GMT-05:00 (EST) - New York, Toronto, Miami" },
                            { value: "GMT-06:00 (CST)", label: "GMT-06:00 (CST) - Chicago, Mexico City" },
                            { value: "GMT-07:00 (MST)", label: "GMT-07:00 (MST) - Denver, Phoenix" },
                            { value: "GMT-08:00 (PST)", label: "GMT-08:00 (PST) - Los Angeles, Vancouver" },
                            { value: "GMT-09:00 (AKST)", label: "GMT-09:00 (AKST) - Anchorage, Alaska" },
                            { value: "GMT-10:00 (HST)", label: "GMT-10:00 (HST) - Honolulu, Hawaii" },
                            { value: "GMT-11:00 (SST)", label: "GMT-11:00 (SST) - American Samoa" },
                        ]}
                    />
                    <span className="text-[11px] font-medium text-slate-500">Your current local time: {currentTimeStr}</span>
                </div>
            </div>

            <hr className="border-slate-100 dark:border-zinc-800 my-4" />

            <div className="space-y-3">
                <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                        Account Actions
                    </h4>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        onClick={state.handleExportData}
                        className="h-10 px-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 hover:border-indigo-300 hover:bg-indigo-50/30 text-slate-700 dark:text-zinc-200 hover:text-indigo-700 text-xs font-bold rounded-[9px] transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95"
                    >
                        Download My Data <Download size={13} />
                    </button>

                    {/* Deactivate Account option with hover subtext tooltip */}
                    <div className="relative group">
                        <button
                            onClick={state.handleDeactivateAccount}
                            className="h-10 px-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-[9px] transition-all flex items-center gap-2 cursor-pointer shadow-2xs active:scale-95"
                        >
                            <div className="p-1 bg-slate-100 dark:bg-zinc-800 rounded-[5px] text-slate-600 dark:text-zinc-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                                <EyeOff size={13} />
                            </div>
                            <span>Deactivate Account</span>
                        </button>

                        {/* Hover Popup displaying exact image subtext */}
                        <div className="absolute left-0 top-full mt-2 hidden group-hover:flex items-center gap-3 p-3 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-[9px] shadow-lg z-30 min-w-[310px] pointer-events-none transition-all">
                            <div className="p-2.5 bg-slate-100 dark:bg-zinc-800/80 rounded-[8px] text-slate-700 dark:text-zinc-300 shrink-0">
                                <EyeOff size={18} />
                            </div>
                            <div className="flex flex-col text-left">
                                <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 leading-tight">Deactivate Account</span>
                                <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 leading-snug mt-0.5">Temporarily hide your profile and pause orders.</span>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={() => toast.error("Please contact support to permanently delete your full account.")}
                        className="h-10 px-4 bg-white border border-rose-200 hover:border-rose-300 hover:bg-rose-50/50 text-rose-600 hover:text-rose-700 text-xs font-bold rounded-[9px] transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95"
                    >
                        Delete Account <Trash2 size={13} />
                    </button>
                </div>
            </div>
        </div>
    );
}
