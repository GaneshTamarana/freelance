"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import {
  IoChevronBack,
  IoEyeOutline,
  IoEyeOffOutline,
  IoCheckmarkCircle,
  IoAlertCircleOutline,
  IoArrowForward,
  IoCameraOutline,
} from "react-icons/io5";
import { FcGoogle } from "react-icons/fc";
import { FaLinkedin } from "react-icons/fa";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";
import EmailVerificationModal from "./EmailVerificationModal";
import PhoneVerificationModal from "./PhoneVerificationModal";

export default function ClientRegistrationForm() {
  const router = useRouter();
  const { data: session, status, update: updateSession } = useSession();

  // Onboarding Step State: 
  // "personal_info" | "company_details" | "setup_logo" | "setup_categories" | "setup_team" | "setup_complete"
  const [step, setStep] = useState<
    "personal_info" | "company_details" | "setup_logo" | "setup_categories" | "setup_team" | "setup_complete"
  >("personal_info");

  // Auto-skip personal registration if already authenticated
  useEffect(() => {
    if (status === "authenticated" && step === "personal_info") {
      setStep("company_details");
    }
  }, [status, step]);

  // Step 1: Personal Info Form State
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Step 2: Company details Form State
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [country, setCountry] = useState("");

  // Dropdown open states
  const [isIndustryDropdownOpen, setIsIndustryDropdownOpen] = useState(false);
  const [isCompanySizeDropdownOpen, setIsCompanySizeDropdownOpen] = useState(false);
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);

  // Step 3: Logo state
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  // Step 4: Categories state
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  // Step 5: Team State
  const [teamEmail, setTeamEmail] = useState("");
  const [invitedTeamEmails, setInvitedTeamEmails] = useState<string[]>([]);

  // Visibility Toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Verification Modals
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);

  // UI / Error / Loading States
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailExistsError, setEmailExistsError] = useState("");

  // Dynamic debounced check for existing email as user types
  useEffect(() => {
    if (!email || !email.includes("@") || email.trim().length < 5) {
      setEmailExistsError("");
      setCheckingEmail(false);
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingEmail(true);
      try {
        const res = await freelanceApi.checkEmail(email.trim());
        if (res?.exists) {
          setEmailExistsError(res.message || "This email is already registered. Please sign in instead.");
        } else {
          setEmailExistsError("");
        }
      } catch (err: any) {
        const msg = err?.response?.data?.message;
        if (msg && msg.includes("registered")) {
          setEmailExistsError(msg);
        }
      } finally {
        setCheckingEmail(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [email]);

  const handleVerifyEmailClick = async () => {
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address first.");
      return;
    }
    if (emailExistsError) {
      toast.error(emailExistsError, { position: "top-center" });
      return;
    }
    setEmailExistsError("");
    setCheckingEmail(true);
    try {
      const res = await freelanceApi.checkEmail(email);
      if (res?.exists) {
        const msg = res.message || "This email is already registered. Please sign in instead.";
        setEmailExistsError(msg);
        toast.error(msg, { position: "top-center" });
        return;
      }
      setIsEmailModalOpen(true);
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      if (msg && msg.includes("registered")) {
        setEmailExistsError(msg);
        toast.error(msg, { position: "top-center" });
        return;
      }
      setIsEmailModalOpen(true);
    } finally {
      setCheckingEmail(false);
    }
  };

  const [checkingPhone, setCheckingPhone] = useState(false);
  const [phoneExistsError, setPhoneExistsError] = useState("");

  // Dynamic debounced check for existing phone number as user types
  useEffect(() => {
    const cleanDigits = phone.replace(/\D/g, "");
    if (cleanDigits.length < 10) {
      setPhoneExistsError("");
      setCheckingPhone(false);
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingPhone(true);
      try {
        const res = await freelanceApi.checkPhone(cleanDigits);
        if (res?.exists) {
          setPhoneExistsError(res.message || "This phone number is already registered. Please sign in instead.");
        } else {
          setPhoneExistsError("");
        }
      } catch (err: any) {
        const msg = err?.response?.data?.message;
        if (msg && msg.includes("registered")) {
          setPhoneExistsError(msg);
        }
      } finally {
        setCheckingPhone(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [phone]);

  const handleVerifyPhoneClick = async () => {
    const cleanDigits = phone.replace(/\D/g, "");
    if (cleanDigits.length < 10) {
      setError("Please enter a valid 10-digit phone number first.");
      return;
    }
    if (phoneExistsError) {
      toast.error(phoneExistsError, { position: "top-center" });
      return;
    }
    setPhoneExistsError("");
    setCheckingPhone(true);
    try {
      const res = await freelanceApi.checkPhone(cleanDigits);
      if (res?.exists) {
        const msg = res.message || "This phone number is already registered. Please sign in instead.";
        setPhoneExistsError(msg);
        toast.error(msg, { position: "top-center" });
        return;
      }
      setIsPhoneModalOpen(true);
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      if (msg && msg.includes("registered")) {
        setPhoneExistsError(msg);
        toast.error(msg, { position: "top-center" });
        return;
      }
      setIsPhoneModalOpen(true);
    } finally {
      setCheckingPhone(false);
    }
  };

  // Dropdown options
  const industryOptions = [
    "Technology",
    "Finance",
    "Healthcare",
    "Education",
    "E-commerce",
    "Media",
    "Consulting",
    "Other",
  ];

  const companySizeOptions = [
    "1-10 employees",
    "11-50 employees",
    "51-200 employees",
    "201-500 employees",
    "500+ employees",
  ];

  const countryOptions = [
    "United States",
    "United Kingdom",
    "Germany",
    "France",
    "Canada",
    "Australia",
    "India",
    "Singapore",
    "Other",
  ];

  const categoriesOptions = [
    "Development",
    "Design",
    "Writing",
    "Marketing",
    "Data Science",
    "Video & Animation",
    "Music & Audio",
    "Business",
    "Other",
  ];

  const handleNextStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!phone.trim()) {
      setError("Please enter your phone number.");
      return;
    }
    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setStep("company_details");
  };

  const handleNextStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!companyName.trim()) {
      setError("Please enter your company name.");
      return;
    }
    if (!industry) {
      setError("Please select an industry.");
      return;
    }
    if (!companySize) {
      setError("Please select a company size.");
      return;
    }
    if (!country) {
      setError("Please select a country.");
      return;
    }

    setStep("setup_logo");
  };

  const handleNextStep3 = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // VALIDATION RULE: User MUST upload a logo. If they do not, they cannot proceed to the next step.
    if (!logoFile) {
      setError("Please upload a company logo to continue.");
      return;
    }

    setStep("setup_categories");
  };

  // Image Upload handler
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError("File size should not exceed 5MB.");
        return;
      }
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
      setError("");
    }
  };

  const toggleCategory = (cat: string) => {
    if (selectedCategories.includes(cat)) {
      setSelectedCategories(selectedCategories.filter((c) => c !== cat));
    } else {
      setSelectedCategories([...selectedCategories, cat]);
    }
  };

  const handleAddTeamEmail = () => {
    if (teamEmail.trim() && teamEmail.includes("@")) {
      if (!invitedTeamEmails.includes(teamEmail)) {
        setInvitedTeamEmails([...invitedTeamEmails, teamEmail]);
      }
      setTeamEmail("");
    }
  };

  const handleRemoveTeamEmail = (emailToRemove: string) => {
    setInvitedTeamEmails(invitedTeamEmails.filter((e) => e !== emailToRemove));
  };

  // Submit all details to backend database
  const handleOnboardingSubmit = async () => {
    setError("");
    setLoading(true);

    try {
      // 1. Upload company logo if provided
      let avatarUrl = "";
      if (logoFile) {
        try {
          const uploadRes = await freelanceApi.uploadImage(logoFile);
          avatarUrl = uploadRes.url;
        } catch (_) {}
      }

      if (status !== "authenticated") {
        // Brand new registration path
        const parts = fullName.trim().split(/\s+/);
        const firstName = parts[0] || "Client";
        const lastName = parts.slice(1).join(" ") || "User";

        // Register account in backend database if not already created
        try {
          await freelanceApi.register({
            email: email.trim().toLowerCase(),
            password,
            firstName,
            lastName,
            phoneNumber: `${countryCode}${phone}`,
            role: "CLIENT",
          });
        } catch (regErr: any) {
          const msg = regErr?.response?.data?.message;
          if (!msg || !msg.toLowerCase().includes("already exists")) {
            throw regErr;
          }
        }

        // Sign in user to create NextAuth session
        const signInResult = await signIn("credentials", {
          redirect: false,
          email: email.trim().toLowerCase(),
          password,
        });

        if (signInResult?.error) {
          throw new Error(signInResult.error || "Failed to authenticate session after registration.");
        }

        // Complete client onboarding — atomically saves employer profile
        // and grants CLIENT role inside a single MongoDB transaction.
        await freelanceApi.completeClientOnboarding({
          companyName,
          industry,
          companyWebsite: "",
          aboutCompany: `Company Size: ${companySize} | Country: ${country} | Selected Categories: ${selectedCategories.join(", ")}`,
          companyLogo: avatarUrl || undefined,
        });

        // Update name/phone on user record (non-transactional profile fields)
        await freelanceApi.updateUserProfile({
          firstName,
          lastName,
          phone: `${countryCode}${phone}`,
        });
      } else {
        // Already logged in path — skip basic registration
        // Complete client onboarding — atomically saves employer profile
        // and grants CLIENT role inside a single MongoDB transaction.
        await freelanceApi.completeClientOnboarding({
          companyName,
          industry,
          companyWebsite: "",
          aboutCompany: `Company Size: ${companySize} | Country: ${country} | Selected Categories: ${selectedCategories.join(", ")}`,
          companyLogo: avatarUrl || undefined,
        });
      }

      // Fetch latest roles from DB and sync NextAuth Session
      const updatedRoles = await freelanceApi.getMyRoles();
      await updateSession({
        user: {
          ...(session?.user ?? {}),
          roles: updatedRoles,
        },
      });

      setStep("setup_complete");
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || "Failed to complete onboarding. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white flex font-plus-jakarta overflow-hidden">
      {/* ─── LEFT COLUMN: Hero Image & Testimonial Overlay ─── */}
      <div className="hidden lg:flex w-1/2 relative bg-slate-900 flex-col justify-between p-8 overflow-hidden select-none h-full border-r border-slate-100 dark:border-slate-800">
        {/* Background Image */}
        <img
          src="/freelance/clientleft.png"
          alt="Client Onboarding Hero"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Dark Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-slate-950/40" />

        {/* Top Header Logo */}
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-lg">
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
          <span className="text-xl font-extrabold tracking-tight text-white drop-shadow-sm">
            FreelanceHub
          </span>
        </div>

        {/* Bottom Testimonial Overlay Card */}
        <div className="relative z-10 max-w-xl space-y-4">
          <div className="bg-slate-950/40 backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-2xl text-white">
            {/* Rating Stars */}
            <div className="flex items-center gap-1 text-amber-400 text-xs mb-2">
              {"★".repeat(5)}
            </div>

            {/* Quote */}
            <p className="text-xs sm:text-sm font-medium leading-relaxed text-slate-100 italic">
              &quot;Landed a ₹1,00,000 project within 48 hours. The platform quality is unmatched — clients are serious and budgets are real.&quot;
            </p>

            {/* Author Info */}
            <div className="flex items-center gap-3 mt-3 pt-3 border-t border-white/10">
              <div className="w-9 h-9 rounded-full bg-indigo-650 text-white font-bold flex items-center justify-center text-xs shadow-md">
                SR
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Sofia Reyes</h4>
                <p className="text-[11px] text-slate-300">Product Designer · Berlin</p>
              </div>
            </div>
          </div>

          {/* Feature Pills Row */}
          <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-200">
            {["Remote Work", "Flexible Hours", "Global Clients", "Creative Freedom", "Your Own Rate"].map((pill, i) => (
              <span
                key={i}
                className="bg-white/10 backdrop-blur-sm border border-white/10 px-2.5 py-1 rounded-full"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ─── RIGHT COLUMN: Client Registration / Onboarding Steps ─── */}
      <div className="w-full lg:w-1/2 h-full flex flex-col justify-between p-4 sm:p-6 lg:p-8 overflow-y-auto lg:overflow-hidden bg-white">
        {/* Top Bar Navigation */}
        <div className="flex items-center justify-between w-full shrink-0">
          <button
            type="button"
            onClick={() => {
              if (step === "personal_info") {
                router.push("/");
              } else if (step === "company_details") {
                if (status === "authenticated") {
                  router.push("/");
                } else {
                  setStep("personal_info");
                }
              } else if (step === "setup_logo") {
                setStep("company_details");
              } else if (step === "setup_categories") {
                setStep("setup_logo");
              } else if (step === "setup_team") {
                setStep("setup_categories");
              } else if (step === "setup_complete") {
                setStep("setup_team");
              } else {
                router.push("/");
              }
            }}
            className="flex items-center gap-1 text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <IoChevronBack className="text-base" />
            <span>Back</span>
          </button>
          <span className="text-xs font-semibold text-slate-400">English (UK)</span>
        </div>

        {/* Dynamic Forms / Setup Content wrapper */}
        <div className="max-w-sm sm:max-w-md w-full mx-auto my-auto space-y-4">

          {/* ──────────────────────────────────────────────────────── */}
          {/* STAGE A: REGISTRATION (Steps 1 & 2)                      */}
          {/* ──────────────────────────────────────────────────────── */}
          {(step === "personal_info" || step === "company_details") && (
            <>
              {/* Header */}
              <div className="space-y-1">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                  Create your <span className="text-[#2563EB]">Client</span> account
                </h1>
                <p className="text-xs sm:text-sm font-medium text-slate-500">
                  Already have one?{" "}
                  <Link href="/login" className="font-bold text-[#2563EB] hover:underline transition-colors">
                    Sign in
                  </Link>
                </p>
              </div>

              {/* Progress Tracker (Personal Info & Profile) */}
              <div className="flex items-center gap-2 py-1">
                <div className="flex items-center gap-1.5">
                  {step === "personal_info" ? (
                    <div className="w-6 h-6 rounded-full bg-[#2563EB] text-white font-bold text-[11px] flex items-center justify-center shadow-md">
                      1
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-emerald-500 text-white font-bold text-[11px] flex items-center justify-center shadow-md">
                      ✓
                    </div>
                  )}
                  <span className="text-xs font-bold text-[#0F172A]">Personal Info</span>
                </div>
                <div className="flex-1 h-[1px] bg-slate-200" />
                <div className="flex items-center gap-1.5">
                  <div
                    className={`w-6 h-6 rounded-full font-bold text-[11px] flex items-center justify-center transition-all ${
                      step === "company_details"
                        ? "bg-[#2563EB] text-white shadow-md"
                        : "bg-slate-100 text-slate-400 border border-slate-200"
                    }`}
                  >
                    2
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      step === "company_details" ? "text-[#0F172A] font-bold" : "text-slate-500"
                    }`}
                  >
                    Profile
                  </span>
                </div>
              </div>

              {/* Form Render */}
              {step === "personal_info" ? (
                /* STEP 1 FORM */
                <form onSubmit={handleNextStep1} className="space-y-3">
                  {error && (
                    <div className="flex items-center gap-2 p-2.5 bg-rose-50 text-rose-600 text-xs font-semibold rounded-xl border border-rose-100">
                      <IoAlertCircleOutline className="text-base shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Full Name */}
                  <div>
                    <label className="block text-[12px] font-semibold text-slate-600 mb-1">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="John Smith"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all"
                    />
                  </div>

                  {/* Email Address */}
                  <div>
                    <label className="block text-[12px] font-semibold text-slate-600 mb-1">
                      Email address <span className="text-rose-500">*</span>
                    </label>
                    <div
                      className={`relative flex items-center rounded-xl border transition-all bg-slate-50/50 ${
                        emailExistsError
                          ? "border-rose-500 ring-1 ring-rose-500"
                          : isEmailVerified
                          ? "border-emerald-500 ring-1 ring-emerald-500"
                          : "border-slate-200 focus-within:border-[#2563EB] focus-within:ring-1 focus-within:ring-[#2563EB]"
                      }`}
                    >
                      <input
                        type="email"
                        placeholder="name@company.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setIsEmailVerified(false);
                          setEmailExistsError("");
                        }}
                        className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none pr-24"
                      />
                      <div className="absolute right-2.5 flex items-center">
                        {isEmailVerified ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                            <IoCheckmarkCircle className="text-xs" /> Verified
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={checkingEmail}
                            onClick={handleVerifyEmailClick}
                            className="text-[11px] font-bold text-[#2563EB] hover:underline transition-colors cursor-pointer px-1.5 py-0.5 disabled:opacity-50"
                          >
                            {checkingEmail ? "Checking..." : "Verify Email"}
                          </button>
                        )}
                      </div>
                    </div>
                    {emailExistsError && (
                      <p className="text-[11px] font-bold text-rose-600 mt-1 flex items-center gap-1">
                        • {emailExistsError}
                      </p>
                    )}
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label className="block text-[12px] font-semibold text-slate-600 mb-1">
                      Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <div
                      className={`relative flex items-center rounded-xl border transition-all bg-slate-50/50 ${
                        phoneExistsError
                          ? "border-rose-500 ring-1 ring-rose-500"
                          : isPhoneVerified
                          ? "border-emerald-500 ring-1 ring-emerald-500"
                          : "border-slate-200 focus-within:border-[#2563EB] focus-within:ring-1 focus-within:ring-[#2563EB]"
                      }`}
                    >
                      {/* Country selector */}
                      <div className="flex items-center gap-1 px-2.5 py-2.5 border-r border-slate-200 text-[11px] font-bold text-slate-700 shrink-0">
                        <span>🇮🇳</span>
                        <span>{countryCode}</span>
                        <span className="text-[9px] text-slate-400">▼</span>
                      </div>
                      <input
                        type="tel"
                        placeholder="7670937852"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                          setPhone(val);
                          setIsPhoneVerified(false);
                          setPhoneExistsError("");
                        }}
                        className="w-full px-2.5 py-2.5 text-xs sm:text-sm font-medium bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none pr-24"
                      />
                      <div className="absolute right-2.5 flex items-center">
                        {isPhoneVerified ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                            <IoCheckmarkCircle className="text-xs" /> Verified
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={checkingPhone}
                            onClick={handleVerifyPhoneClick}
                            className="text-[11px] font-bold text-[#2563EB] hover:underline transition-colors cursor-pointer px-1.5 py-0.5 disabled:opacity-50"
                          >
                            {checkingPhone ? "Checking..." : "Send OTP"}
                          </button>
                        )}
                      </div>
                    </div>
                    {phoneExistsError ? (
                      <p className="text-[11px] font-bold text-rose-600 mt-1 flex items-center gap-1">
                        • {phoneExistsError}
                      </p>
                    ) : !isPhoneVerified ? (
                      <p className="text-[10px] font-semibold text-[#D97706] mt-1 flex items-center gap-1">
                        • Phone not yet verified — click &quot;Send OTP&quot; to verify
                      </p>
                    ) : null}
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-[12px] font-semibold text-slate-600 mb-1">
                      Password <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all pr-9"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 text-slate-400 hover:text-slate-600 transition-colors p-1"
                      >
                        {showPassword ? <IoEyeOffOutline className="text-base" /> : <IoEyeOutline className="text-base" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-[12px] font-semibold text-slate-600 mb-1">
                      Confirm Password <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="••••••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all pr-9"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-2.5 text-slate-400 hover:text-slate-600 transition-colors p-1"
                      >
                        {showConfirmPassword ? <IoEyeOffOutline className="text-base" /> : <IoEyeOutline className="text-base" />}
                      </button>
                    </div>
                  </div>

                  {/* Continue Button */}
                  <button
                    type="submit"
                    className="w-full mt-2 bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer"
                  >
                    <span>Continue</span>
                    <IoArrowForward className="text-sm" />
                  </button>
                </form>
              ) : (
                /* STEP 2 FORM (Company profile details) */
                <form onSubmit={handleNextStep2} className="space-y-3 animate-in fade-in duration-300">
                  {error && (
                    <div className="flex items-center gap-2 p-2.5 bg-rose-50 text-rose-600 text-xs font-semibold rounded-xl border border-rose-100">
                      <IoAlertCircleOutline className="text-base shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Company Name */}
                  <div>
                    <label className="block text-[12px] font-semibold text-slate-600 mb-1">
                      Company Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Acme Corp"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all"
                    />
                  </div>

                  {/* Industry Custom Dropdown */}
                  <div className="relative">
                    <label className="block text-[12px] font-semibold text-slate-600 mb-1">
                      Industry <span className="text-rose-500">*</span>
                    </label>
                    <div
                      onClick={() => {
                        setIsIndustryDropdownOpen(!isIndustryDropdownOpen);
                        setIsCompanySizeDropdownOpen(false);
                        setIsCountryDropdownOpen(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 flex justify-between items-center cursor-pointer hover:border-slate-300 select-none"
                    >
                      <span>{industry || "Select industry"}</span>
                      <span className="text-[10px] text-slate-400">▼</span>
                    </div>

                    {isIndustryDropdownOpen && (
                      <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-56 overflow-y-auto py-1">
                        <div className="px-3.5 py-2 text-xs font-bold text-blue-500 border-b border-slate-100 bg-blue-50/20 select-none">
                          Select industry
                        </div>
                        {industryOptions.map((opt) => (
                          <div
                            key={opt}
                            onClick={() => {
                              setIndustry(opt);
                              setIsIndustryDropdownOpen(false);
                            }}
                            className="px-3.5 py-2 text-xs sm:text-sm text-slate-700 hover:bg-[#DBEAFE] hover:text-[#2563EB] font-medium cursor-pointer"
                          >
                            {opt}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Company Size Custom Dropdown */}
                  <div className="relative">
                    <label className="block text-[12px] font-semibold text-slate-600 mb-1">
                      Company Size <span className="text-rose-500">*</span>
                    </label>
                    <div
                      onClick={() => {
                        setIsCompanySizeDropdownOpen(!isCompanySizeDropdownOpen);
                        setIsIndustryDropdownOpen(false);
                        setIsCountryDropdownOpen(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 flex justify-between items-center cursor-pointer hover:border-slate-300 select-none"
                    >
                      <span>{companySize || "Select company size"}</span>
                      <span className="text-[10px] text-slate-400">▼</span>
                    </div>

                    {isCompanySizeDropdownOpen && (
                      <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl py-1">
                        <div className="px-3.5 py-2 text-xs font-bold text-blue-500 border-b border-slate-100 bg-blue-50/20 select-none">
                          Select company size
                        </div>
                        {companySizeOptions.map((opt) => (
                          <div
                            key={opt}
                            onClick={() => {
                              setCompanySize(opt);
                              setIsCompanySizeDropdownOpen(false);
                            }}
                            className="px-3.5 py-2 text-xs sm:text-sm text-slate-700 hover:bg-[#DBEAFE] hover:text-[#2563EB] font-medium cursor-pointer"
                          >
                            {opt}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Country Custom Dropdown */}
                  <div className="relative">
                    <label className="block text-[12px] font-semibold text-slate-600 mb-1">
                      Country <span className="text-rose-500">*</span>
                    </label>
                    <div
                      onClick={() => {
                        setIsCountryDropdownOpen(!isCountryDropdownOpen);
                        setIsIndustryDropdownOpen(false);
                        setIsCompanySizeDropdownOpen(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 flex justify-between items-center cursor-pointer hover:border-slate-300 select-none"
                    >
                      <span>{country || "Select country"}</span>
                      <span className="text-[10px] text-slate-400">▼</span>
                    </div>

                    {isCountryDropdownOpen && (
                      <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-56 overflow-y-auto py-1">
                        <div className="px-3.5 py-2 text-xs font-bold text-blue-500 border-b border-slate-100 bg-blue-50/20 select-none">
                          Select country
                        </div>
                        {countryOptions.map((opt) => (
                          <div
                            key={opt}
                            onClick={() => {
                              setCountry(opt);
                              setIsCountryDropdownOpen(false);
                            }}
                            className="px-3.5 py-2 text-xs sm:text-sm text-slate-700 hover:bg-[#DBEAFE] hover:text-[#2563EB] font-medium cursor-pointer"
                          >
                            {opt}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Back and Continue Row */}
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (status === "authenticated") {
                          router.push("/");
                        } else {
                          setStep("personal_info");
                        }
                      }}
                      className="w-1/3 border border-slate-200 hover:bg-slate-50 font-bold text-slate-600 py-3 rounded-xl transition-all cursor-pointer text-xs sm:text-sm flex items-center justify-center gap-1"
                    >
                      <IoChevronBack /> Back
                    </button>
                    <button
                      type="submit"
                      className="w-2/3 bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
                    >
                      <span>Continue</span>
                      <IoArrowForward />
                    </button>
                  </div>
                </form>
              )}

              {/* Terms Footer */}
              {step === "personal_info" && (
                <p className="text-center text-[10px] font-medium text-slate-400 mt-2 leading-normal">
                  By registering, you agree to our{" "}
                  <Link
                    href="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#2563EB] hover:underline transition-colors"
                  >
                    Terms of Service
                  </Link>{" "}
                  &amp;{" "}
                  <Link
                    href="/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#2563EB] hover:underline transition-colors"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              )}
            </>
          )}

          {/* ──────────────────────────────────────────────────────── */}
          {/* STAGE B: PROFILE SETUP STEPS (Logo, Categories, Team)   */}
          {/* ──────────────────────────────────────────────────────── */}
          {(step === "setup_logo" ||
            step === "setup_categories" ||
            step === "setup_team" ||
            step === "setup_complete") && (
            <div className="animate-in fade-in duration-300 space-y-5">
              {/* Onboarding badge & setup title */}
              <div className="space-y-1 text-center">
                <span className="text-[10px] font-bold text-[#2563EB] tracking-widest uppercase">
                  ONBOARDING
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
                  Set up your client profile
                </h2>
              </div>

              {/* Onboarding Multi-step Line Indicator */}
              <div className="flex items-center justify-between max-w-xs mx-auto text-[10px] font-bold text-slate-400 py-2">
                {/* 1. Logo */}
                <div className="flex flex-col items-center gap-1">
                  {step !== "setup_logo" ? (
                    <div className="w-6 h-6 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-[10px] shadow-sm">
                      ✓
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-[10px] shadow-md ring-2 ring-blue-500/20">
                      1
                    </div>
                  )}
                  <span className={step === "setup_logo" ? "text-[#2563EB]" : "text-slate-500"}>Logo</span>
                </div>

                <div className={`flex-1 h-[2px] mx-2 ${step !== "setup_logo" ? "bg-[#2563EB]" : "bg-slate-200"}`} />

                {/* 2. Categories */}
                <div className="flex flex-col items-center gap-1">
                  {step === "setup_team" || step === "setup_complete" ? (
                    <div className="w-6 h-6 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-[10px]">
                      ✓
                    </div>
                  ) : (
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] transition-all ${
                        step === "setup_categories"
                          ? "bg-[#2563EB] text-white shadow-md ring-2 ring-blue-500/20"
                          : "bg-slate-100 text-slate-400 border border-slate-200"
                      }`}
                    >
                      2
                    </div>
                  )}
                  <span className={step === "setup_categories" ? "text-[#2563EB]" : "text-slate-500"}>
                    Categories
                  </span>
                </div>

                <div
                  className={`flex-1 h-[2px] mx-2 ${
                    step === "setup_team" || step === "setup_complete" ? "bg-[#2563EB]" : "bg-slate-200"
                  }`}
                />

                {/* 3. Team */}
                <div className="flex flex-col items-center gap-1">
                  {step === "setup_complete" ? (
                    <div className="w-6 h-6 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-[10px]">
                      ✓
                    </div>
                  ) : (
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] transition-all ${
                        step === "setup_team"
                          ? "bg-[#2563EB] text-white shadow-md ring-2 ring-blue-500/20"
                          : "bg-slate-100 text-slate-400 border border-slate-200"
                      }`}
                    >
                      3
                    </div>
                  )}
                  <span className={step === "setup_team" ? "text-[#2563EB]" : "text-slate-500"}>Team</span>
                </div>

                <div className={`flex-1 h-[2px] mx-2 ${step === "setup_complete" ? "bg-[#2563EB]" : "bg-slate-200"}`} />

                {/* 4. Complete */}
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] transition-all ${
                      step === "setup_complete"
                        ? "bg-[#2563EB] text-white shadow-md"
                        : "bg-slate-100 text-slate-400 border border-slate-200"
                    }`}
                  >
                    4
                  </div>
                  <span className={step === "setup_complete" ? "text-[#2563EB]" : "text-slate-500"}>Complete</span>
                </div>
              </div>

              {/* ─── Profile setup sub-forms ─── */}

              {/* STEP 3 CONTENT: LOGO UPLOAD */}
              {step === "setup_logo" && (
                <form onSubmit={handleNextStep3} className="space-y-4 text-center animate-in fade-in duration-300">
                  {error && (
                    <div className="flex items-center gap-2 p-2.5 bg-rose-50 text-rose-600 text-xs font-semibold rounded-xl border border-rose-100">
                      <IoAlertCircleOutline className="text-base shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Upload Card */}
                  <label className="block border-2 border-dashed border-slate-200 hover:border-[#2563EB] bg-slate-50/50 rounded-2xl p-7 transition-all cursor-pointer relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoChange}
                      className="hidden"
                    />
                    <div className="flex flex-col items-center justify-center space-y-2">
                      {logoPreview ? (
                        <div className="relative w-20 h-20 rounded-full overflow-hidden border border-slate-200">
                          <img
                            src={logoPreview}
                            alt="Logo preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-[#2563EB] text-xl shadow-inner">
                          <IoCameraOutline />
                        </div>
                      )}
                      <span className="text-xs sm:text-sm font-semibold text-slate-600 block">
                        {logoFile ? logoFile.name : "Upload logo"}
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        PNG, JPG - Recommended 200x200px - Max 5MB
                      </span>
                    </div>
                  </label>

                  {/* Continue Button (Skip removed to strictly require uploading) */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-lg transition-all flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
                    >
                      <span>Continue</span>
                      <IoArrowForward />
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 4 CONTENT: SELECT CATEGORIES */}
              {step === "setup_categories" && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
                    Select the categories you&apos;ll hire for most. You can change this anytime.
                  </p>

                  {/* Categories Pills Wrap */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {categoriesOptions.map((cat) => {
                      const isSelected = selectedCategories.includes(cat);
                      return (
                        <div
                          key={cat}
                          onClick={() => toggleCategory(cat)}
                          className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                            isSelected
                              ? "bg-blue-50 border-[#2563EB] text-[#2563EB] font-bold"
                              : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          {cat}
                        </div>
                      );
                    })}
                  </div>

                  {/* Skip and Continue */}
                  <div className="flex flex-col items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep("setup_team")}
                      className="text-xs sm:text-sm font-bold text-[#2563EB] hover:underline"
                    >
                      Skip for now
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep("setup_team")}
                      className="w-full bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-lg transition-all flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
                    >
                      <span>Continue</span>
                      <IoArrowForward />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 5 CONTENT: INVITE TEAM */}
              {step === "setup_team" && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  {error && (
                    <div className="flex items-center gap-2 p-2.5 bg-rose-50 text-rose-600 text-xs font-semibold rounded-xl border border-rose-100">
                      <IoAlertCircleOutline className="text-base shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
                    Invite your team members to collaborate on projects.
                  </p>

                  <div className="flex gap-2">
                    <input
                      type="email"
                      placeholder="teammember@company.com"
                      value={teamEmail}
                      onChange={(e) => setTeamEmail(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={handleAddTeamEmail}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-[#0F172A] font-bold rounded-xl text-xs sm:text-sm transition-all"
                    >
                      Add
                    </button>
                  </div>

                  {/* Invited List */}
                  {invitedTeamEmails.length > 0 && (
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5 max-h-32 overflow-y-auto">
                      {invitedTeamEmails.map((email) => (
                        <div key={email} className="flex justify-between items-center text-xs text-slate-600">
                          <span>{email}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTeamEmail(email)}
                            className="text-rose-500 hover:underline font-semibold"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Submit and Continue button */}
                  <div className="flex flex-col items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleOnboardingSubmit}
                      disabled={loading}
                      className="text-xs sm:text-sm font-bold text-[#2563EB] hover:underline"
                    >
                      Skip for now
                    </button>
                    <button
                      type="button"
                      onClick={handleOnboardingSubmit}
                      disabled={loading}
                      className="w-full bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-lg transition-all flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer disabled:opacity-70"
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <span>Continue</span>
                          <IoArrowForward />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 6 CONTENT: SUCCESS / COMPLETE */}
              {step === "setup_complete" && (
                <div className="space-y-5 text-center animate-in zoom-in-95 duration-300">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center text-4xl mx-auto shadow-inner">
                    ✓
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                      All set!
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 font-semibold leading-relaxed">
                      Your client profile has been created successfully. Welcome to FreelanceHub!
                    </p>
                  </div>

                  {/* REDIRECT TO CLIENT HOME SCREEN ON CLICK */}
                  <button
                    type="button"
                    onClick={() => {
                      router.replace("/client/marketplace");
                    }}
                    className="w-full bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-lg transition-all flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
                  >
                    <span>Go to Dashboard</span>
                    <IoArrowForward />
                  </button>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer info text */}
        <div className="text-center text-[11px] text-slate-400 mt-4 shrink-0">
          © {new Date().getFullYear()} FreelanceHub Inc. All rights reserved.
        </div>
      </div>

      {/* Verification Modals */}
      <EmailVerificationModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        email={email}
        onSuccess={() => setIsEmailVerified(true)}
      />

      <PhoneVerificationModal
        isOpen={isPhoneModalOpen}
        onClose={() => setIsPhoneModalOpen(false)}
        phone={phone}
        countryCode={countryCode}
        onSuccess={() => setIsPhoneVerified(true)}
      />
    </div>
  );
}
