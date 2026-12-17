'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import Link from 'next/link';
import { FcGoogle } from 'react-icons/fc';
import { FaArrowRight } from 'react-icons/fa';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { IoAlertCircleOutline, IoCheckmarkCircle, IoChevronDown } from 'react-icons/io5';
import { toast } from 'sonner';
import { freelanceApi } from '@/lib/freelance-api';
import EmailVerificationModal from '@/app/onboarding/client/components/EmailVerificationModal';
import PhoneVerificationModal from '@/app/onboarding/client/components/PhoneVerificationModal';

const COUNTRIES = [
    { code: '+91', flag: '🇮🇳', name: 'India' },
    { code: '+1', flag: '🇺🇸', name: 'United States' },
    { code: '+44', flag: '🇬🇧', name: 'United Kingdom' },
    { code: '+971', flag: '🇦🇪', name: 'UAE' },
    { code: '+61', flag: '🇦🇺', name: 'Australia' },
    { code: '+1', flag: '🇨🇦', name: 'Canada' },
    { code: '+49', flag: '🇩🇪', name: 'Germany' },
    { code: '+65', flag: '🇸🇬', name: 'Singapore' },
];

const ErrorAlert = ({ msg }: { msg: string }) => (
    <div className="flex items-center gap-2 p-3 sm:p-3.5 bg-red-50 text-red-600 text-xs sm:text-sm rounded-xl border border-red-100 animate-in fade-in slide-in-from-top-1 duration-200">
        <IoAlertCircleOutline className="text-lg shrink-0" />
        <span className="font-medium">{msg}</span>
    </div>
);

function RegisterContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get('callbackUrl');
    const { status } = useSession();

    // Form inputs
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');
    const [isEmailVerified, setIsEmailVerified] = useState(false);
    const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);

    const [phone, setPhone] = useState('');
    const [countryCode, setCountryCode] = useState('+91');
    const [isPhoneVerified, setIsPhoneVerified] = useState(false);
    const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
    const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);
    const countryDropdownRef = useRef<HTMLDivElement>(null);

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [agreedToTerms, setAgreedToTerms] = useState(false);

    // Validation & Error States
    const [error, setError] = useState('');
    const [emailError, setEmailError] = useState('');
    const [phoneError, setPhoneError] = useState('');
    const [loading, setLoading] = useState(false);
    const [gloading, setGloading] = useState(false);
    const [checkingEmail, setCheckingEmail] = useState(false);
    const [checkingPhone, setCheckingPhone] = useState(false);

    // Close country dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (countryDropdownRef.current && !countryDropdownRef.current.contains(event.target as Node)) {
                setIsCountryDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // If already authenticated, redirect to onboarding or intended page
    useEffect(() => {
        if (status === 'authenticated') {
            router.replace('/onboarding');
        }
    }, [status, router]);

    // Real-time email validation / uniqueness check
    useEffect(() => {
        if (!email || !email.includes('@') || email.trim().length < 5) {
            setEmailError('');
            setCheckingEmail(false);
            return;
        }

        const timer = setTimeout(async () => {
            setCheckingEmail(true);
            try {
                const res = await freelanceApi.checkEmail(email.trim());
                if (res?.exists) {
                    setEmailError(res.message || 'This email is already registered. Please sign in.');
                } else {
                    setEmailError('');
                }
            } catch (err: any) {
                const msg = err?.response?.data?.message;
                if (msg && msg.toLowerCase().includes('registered')) {
                    setEmailError(msg);
                }
            } finally {
                setCheckingEmail(false);
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [email]);

    // Real-time phone number validation / uniqueness check
    useEffect(() => {
        const cleanDigits = phone.replace(/\D/g, '');
        if (cleanDigits.length < 10) {
            setPhoneError('');
            setCheckingPhone(false);
            return;
        }

        const timer = setTimeout(async () => {
            setCheckingPhone(true);
            try {
                const res = await freelanceApi.checkPhone(cleanDigits);
                if (res?.exists) {
                    setPhoneError(res.message || 'This mobile number is already registered.');
                } else {
                    setPhoneError('');
                }
            } catch (err: any) {
                const msg = err?.response?.data?.message;
                if (msg && msg.toLowerCase().includes('registered')) {
                    setPhoneError(msg);
                }
            } finally {
                setCheckingPhone(false);
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [phone]);

    // Open email verification modal
    const handleVerifyEmailClick = async () => {
        if (!email.trim() || !email.includes('@')) {
            setError('Please enter a valid email address first.');
            return;
        }
        if (emailError) {
            toast.error(emailError, { position: 'top-center' });
            return;
        }
        setEmailError('');
        setCheckingEmail(true);
        try {
            const res = await freelanceApi.checkEmail(email.trim());
            if (res?.exists) {
                const msg = res.message || 'This email is already registered. Please sign in.';
                setEmailError(msg);
                toast.error(msg, { position: 'top-center' });
                return;
            }
            setIsEmailModalOpen(true);
        } catch (err: any) {
            const msg = err?.response?.data?.message;
            if (msg && msg.toLowerCase().includes('registered')) {
                setEmailError(msg);
                toast.error(msg, { position: 'top-center' });
                return;
            }
            setIsEmailModalOpen(true);
        } finally {
            setCheckingEmail(false);
        }
    };

    // Open phone verification modal
    const handleVerifyPhoneClick = async () => {
        const cleanDigits = phone.replace(/\D/g, '');
        if (cleanDigits.length < 10) {
            setError('Please enter a valid 10-digit mobile number first.');
            return;
        }
        if (phoneError) {
            toast.error(phoneError, { position: 'top-center' });
            return;
        }
        setPhoneError('');
        setCheckingPhone(true);
        try {
            const res = await freelanceApi.checkPhone(cleanDigits);
            if (res?.exists) {
                const msg = res.message || 'This mobile number is already registered.';
                setPhoneError(msg);
                toast.error(msg, { position: 'top-center' });
                return;
            }
            setIsPhoneModalOpen(true);
        } catch (err: any) {
            const msg = err?.response?.data?.message;
            if (msg && msg.toLowerCase().includes('registered')) {
                setPhoneError(msg);
                toast.error(msg, { position: 'top-center' });
                return;
            }
            setIsPhoneModalOpen(true);
        } finally {
            setCheckingPhone(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        const cleanPhone = phone.replace(/\D/g, '');

        if (!firstName.trim()) {
            setError('Please enter your first name.');
            return;
        }
        if (!email.trim() || !email.includes('@')) {
            setError('Please enter a valid email address.');
            return;
        }
        if (emailError) {
            setError(emailError);
            return;
        }
        if (!isEmailVerified) {
            setError('Please verify your email address before continuing.');
            return;
        }
        if (!cleanPhone || cleanPhone.length < 10) {
            setError('Please enter a valid 10-digit mobile number.');
            return;
        }
        if (phoneError) {
            setError(phoneError);
            return;
        }
        if (!isPhoneVerified) {
            setError('Please verify your mobile number before continuing.');
            return;
        }
        if (!password || password.length < 6) {
            setError('Password must be at least 6 characters.');
            return;
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        if (!agreedToTerms) {
            setError('Please agree to the Terms of Service & Privacy Policy.');
            return;
        }

        setLoading(true);
        try {
            // 1. Create user account with firstName, lastName, email, verified mobile
            await freelanceApi.register({
                email: email.trim().toLowerCase(),
                password,
                firstName: firstName.trim(),
                lastName: lastName.trim() || undefined,
                phoneNumber: `${countryCode}${cleanPhone}`,
            });

            // 2. Automatically authenticate via next-auth credentials
            const signInResult = await signIn('credentials', {
                redirect: false,
                email: email.trim().toLowerCase(),
                password,
            });

            if (signInResult?.error) {
                router.replace('/login');
                return;
            }

            // 3. Move to role onboarding
            router.replace('/onboarding');
        } catch (err: any) {
            const msg =
                err?.response?.data?.message ||
                err?.message ||
                'Registration failed. Please check your details and try again.';
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSignUp = async () => {
        if (gloading) return;
        try {
            setGloading(true);
            const finalCallbackUrl = callbackUrl && !callbackUrl.includes('/register') ? callbackUrl : '/onboarding';
            await signIn('google', { callbackUrl: finalCallbackUrl });
        } catch (err) {
            console.error(err);
            setGloading(false);
        }
    };

    const selectedCountry = COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];

    return (
        <div className="w-full h-full flex items-center justify-center p-4 sm:p-6 md:p-8 lg:p-12 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            <div className="w-full max-w-[440px] flex flex-col my-auto py-4">
                {/* Back button */}
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="text-gray-400 hover:text-gray-600 font-medium text-xs sm:text-sm flex items-center gap-1.5 mb-3 sm:mb-4 transition-colors self-start cursor-pointer"
                >
                    <span className="text-base font-light">&lt;</span> Back
                </button>

                {/* Title */}
                <h2 className="text-2xl sm:text-[28px] font-bold text-gray-900 mb-1 tracking-tight">
                    Create your account 🚀
                </h2>
                <p className="text-gray-500 text-xs sm:text-sm mb-4 sm:mb-5">
                    Join FreelanceHub to post projects, hire talent, or offer your freelance services.
                </p>

                {/* Social Login Buttons */}
                <button
                    type="button"
                    onClick={handleGoogleSignUp}
                    disabled={gloading}
                    className="w-full flex items-center justify-center gap-3 border border-gray-200 rounded-2xl py-3 px-4 hover:bg-gray-50 hover:border-gray-300 transition-all cursor-pointer min-h-[44px] mb-4 sm:mb-5 group disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {gloading ? (
                        <div className="w-5 h-5 border-2 border-[#6366F1] border-t-transparent rounded-full animate-spin" />
                    ) : (
                        <>
                            <FcGoogle className="text-xl shrink-0 group-hover:scale-105 transition-transform" />
                            <span className="text-xs sm:text-sm font-semibold text-gray-700">
                                Sign up with Google
                            </span>
                        </>
                    )}
                </button>

                {/* Divider */}
                <div className="flex items-center gap-3 mb-4 sm:mb-5">
                    <div className="h-px bg-gray-200 flex-1" />
                    <span className="text-[11px] sm:text-[12px] text-gray-400 font-medium whitespace-nowrap">
                        or register with email
                    </span>
                    <div className="h-px bg-gray-200 flex-1" />
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
                    {/* First Name & Last Name (Side by Side) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs sm:text-sm font-semibold text-gray-700">
                                First name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                placeholder="John"
                                value={firstName}
                                onChange={(e) => setFirstName(e.target.value)}
                                className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 sm:py-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20 focus:border-[#6366F1] transition-all placeholder-gray-400"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs sm:text-sm font-semibold text-gray-700">
                                Last name <span className="text-gray-400 font-normal text-[11px]">(optional)</span>
                            </label>
                            <input
                                type="text"
                                placeholder="Doe"
                                value={lastName}
                                onChange={(e) => setLastName(e.target.value)}
                                className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 sm:py-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20 focus:border-[#6366F1] transition-all placeholder-gray-400"
                            />
                        </div>
                    </div>

                    {/* Email with Verification */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs sm:text-sm font-semibold text-gray-700">
                            Email address <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <input
                                type="email"
                                placeholder="you@company.com"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    setIsEmailVerified(false);
                                }}
                                className={`w-full border rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm focus:outline-none focus:ring-2 transition-all placeholder-gray-400 pr-24 ${
                                    emailError
                                        ? 'border-red-300 focus:ring-red-200 focus:border-red-400'
                                        : isEmailVerified
                                        ? 'border-emerald-500 ring-1 ring-emerald-500'
                                        : 'border-gray-200 focus:ring-[#6366F1]/20 focus:border-[#6366F1]'
                                }`}
                            />

                            {/* Email Action / Status */}
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
                                {isEmailVerified ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
                                        <IoCheckmarkCircle className="text-sm" /> Verified
                                    </span>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={checkingEmail || !email.includes('@') || !!emailError}
                                        onClick={handleVerifyEmailClick}
                                        className="text-xs font-bold text-[#6366F1] hover:text-[#4F46E5] hover:underline transition-colors cursor-pointer px-1 py-0.5 disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        {checkingEmail ? 'Checking...' : 'Send OTP'}
                                    </button>
                                )}
                            </div>
                        </div>
                        {emailError ? (
                            <p className="text-xs text-red-500 font-medium mt-0.5">{emailError}</p>
                        ) : !isEmailVerified && email.includes('@') ? (
                            <p className="text-[11px] font-semibold text-amber-600 mt-0.5">
                                • Click &quot;Send OTP&quot; to verify your email address
                            </p>
                        ) : null}
                    </div>

                    {/* Mobile Number with Verification & Country Selector */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs sm:text-sm font-semibold text-gray-700">
                            Mobile number <span className="text-red-500">*</span>
                        </label>
                        <div
                            className={`relative flex items-center rounded-xl border transition-all bg-white ${
                                phoneError
                                    ? 'border-red-300 focus-within:ring-2 focus-within:ring-red-200 focus-within:border-red-400'
                                    : isPhoneVerified
                                    ? 'border-emerald-500 ring-1 ring-emerald-500'
                                    : 'border-gray-200 focus-within:ring-2 focus-within:ring-[#6366F1]/20 focus-within:border-[#6366F1]'
                            }`}
                        >
                            {/* Country Code Dropdown Trigger */}
                            <div className="relative" ref={countryDropdownRef}>
                                <button
                                    type="button"
                                    onClick={() => setIsCountryDropdownOpen(!isCountryDropdownOpen)}
                                    className="flex items-center gap-1.5 px-3 py-2.5 sm:py-3 border-r border-gray-200 text-xs sm:text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-l-xl transition-colors cursor-pointer shrink-0"
                                >
                                    <span>{selectedCountry.flag}</span>
                                    <span>{selectedCountry.code}</span>
                                    <IoChevronDown className={`text-xs text-gray-400 transition-transform ${isCountryDropdownOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {/* Country Dropdown Menu */}
                                {isCountryDropdownOpen && (
                                    <div className="absolute left-0 top-full mt-1 w-52 bg-white rounded-xl shadow-lg border border-gray-200 py-1.5 z-50 max-h-52 overflow-y-auto">
                                        {COUNTRIES.map((item) => (
                                            <button
                                                key={`${item.code}-${item.name}`}
                                                type="button"
                                                onClick={() => {
                                                    setCountryCode(item.code);
                                                    setIsCountryDropdownOpen(false);
                                                }}
                                                className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left hover:bg-gray-50 transition-colors ${
                                                    countryCode === item.code ? 'bg-indigo-50 font-semibold text-[#6366F1]' : 'text-gray-700'
                                                }`}
                                            >
                                                <span className="flex items-center gap-2">
                                                    <span>{item.flag}</span>
                                                    <span>{item.name}</span>
                                                </span>
                                                <span className="text-gray-400 text-[11px] font-mono">{item.code}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Phone Input */}
                            <input
                                type="tel"
                                placeholder="9876543210"
                                maxLength={10}
                                value={phone}
                                onChange={(e) => {
                                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                                    setPhone(val);
                                    setIsPhoneVerified(false);
                                }}
                                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm focus:outline-none placeholder-gray-400 bg-transparent pr-24"
                            />

                            {/* Verification status indicator / Action */}
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
                                {isPhoneVerified ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
                                        <IoCheckmarkCircle className="text-sm" /> Verified
                                    </span>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={checkingPhone || phone.length < 10 || !!phoneError}
                                        onClick={handleVerifyPhoneClick}
                                        className="text-xs font-bold text-[#6366F1] hover:text-[#4F46E5] hover:underline transition-colors cursor-pointer px-1 py-0.5 disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        {checkingPhone ? 'Checking...' : 'Send OTP'}
                                    </button>
                                )}
                            </div>
                        </div>
                        {phoneError ? (
                            <p className="text-xs text-red-500 font-medium mt-0.5">{phoneError}</p>
                        ) : !isPhoneVerified && phone.length === 10 ? (
                            <p className="text-[11px] font-semibold text-amber-600 mt-0.5">
                                • Click &quot;Send OTP&quot; to verify your mobile number
                            </p>
                        ) : !isPhoneVerified && phone.length > 0 ? (
                            <p className="text-xs text-amber-500 font-medium mt-0.5">Please enter 10 digits ({phone.length}/10)</p>
                        ) : null}
                    </div>

                    {/* Password */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs sm:text-sm font-semibold text-gray-700">
                            Password <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="At least 6 characters"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full border border-gray-200 rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20 focus:border-[#6366F1] transition-all placeholder-gray-400 pr-10"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                            >
                                {showPassword ? <FiEyeOff className="text-base sm:text-lg" /> : <FiEye className="text-base sm:text-lg" />}
                            </button>
                        </div>
                    </div>

                    {/* Confirm Password */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs sm:text-sm font-semibold text-gray-700">
                            Confirm password <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <input
                                type={showConfirmPassword ? 'text' : 'password'}
                                placeholder="Re-enter your password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className={`w-full border rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm focus:outline-none focus:ring-2 transition-all placeholder-gray-400 pr-10 ${
                                    confirmPassword && confirmPassword !== password
                                        ? 'border-red-300 focus:ring-red-200 focus:border-red-400'
                                        : 'border-gray-200 focus:ring-[#6366F1]/20 focus:border-[#6366F1]'
                                }`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                            >
                                {showConfirmPassword ? <FiEyeOff className="text-base sm:text-lg" /> : <FiEye className="text-base sm:text-lg" />}
                            </button>
                        </div>
                        {confirmPassword && confirmPassword !== password && (
                            <p className="text-xs text-red-500 font-medium mt-0.5">Passwords do not match.</p>
                        )}
                    </div>

                    {/* Terms Checkbox */}
                    <label className="flex items-start gap-2 cursor-pointer mt-0.5 select-none">
                        <input
                            type="checkbox"
                            checked={agreedToTerms}
                            onChange={(e) => setAgreedToTerms(e.target.checked)}
                            className="w-4 h-4 mt-0.5 rounded border-gray-300 text-[#6366F1] focus:ring-[#6366F1] shrink-0"
                        />
                        <span className="text-xs text-gray-600 leading-relaxed">
                            I agree to the{' '}
                            <Link
                                href="/terms"
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="font-semibold text-[#6366F1] hover:underline"
                            >
                                Terms of Service
                            </Link>
                            {' '}and{' '}
                            <Link
                                href="/privacy"
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="font-semibold text-[#6366F1] hover:underline"
                            >
                                Privacy Policy
                            </Link>.
                        </span>
                    </label>

                    {error && <ErrorAlert msg={error} />}

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={loading || !isEmailVerified || !isPhoneVerified || !!emailError || !!phoneError}
                        className="w-full bg-gradient-to-r from-[#6366F1] to-[#3B82F6] hover:from-[#4F46E5] hover:to-[#2563EB] text-white rounded-xl py-3 sm:py-3.5 font-semibold text-xs sm:text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer min-h-[44px] mt-1"
                    >
                        {loading ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <>
                                Create Account <FaArrowRight className="text-xs sm:text-sm" />
                            </>
                        )}
                    </button>
                </form>

                {/* Sign In Link */}
                <p className="text-center text-xs sm:text-sm text-gray-600 mt-5">
                    Already have an account?{' '}
                    <Link
                        href="/login"
                        className="font-semibold text-[#6366F1] hover:text-[#4F46E5] transition-colors"
                    >
                        Sign in
                    </Link>
                </p>
            </div>

            {/* Email OTP Verification Modal */}
            <EmailVerificationModal
                isOpen={isEmailModalOpen}
                onClose={() => setIsEmailModalOpen(false)}
                email={email.trim()}
                onSuccess={() => {
                    setIsEmailVerified(true);
                    setIsEmailModalOpen(false);
                    toast.success('Email verified successfully!', { position: 'top-center' });
                }}
            />

            {/* Phone OTP Verification Modal */}
            <PhoneVerificationModal
                isOpen={isPhoneModalOpen}
                onClose={() => setIsPhoneModalOpen(false)}
                phone={phone.replace(/\D/g, '')}
                countryCode={countryCode}
                onSuccess={() => {
                    setIsPhoneVerified(true);
                    setIsPhoneModalOpen(false);
                    toast.success('Mobile number verified successfully!', { position: 'top-center' });
                }}
            />
        </div>
    );
}

export default function RegisterPage() {
    return (
        <Suspense
            fallback={
                <div className="w-full h-full flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-10 h-10 border-4 border-[#6366F1] border-t-transparent rounded-full animate-spin" />
                        <p className="text-gray-500 font-medium animate-pulse">
                            Loading registration...
                        </p>
                    </div>
                </div>
            }
        >
            <RegisterContent />
        </Suspense>
    );
}
