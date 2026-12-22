'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import apiClient from '@/lib/api-client';
import { useSession, signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import FloatingLabelInput from '@/components/ui/FloatingLabelInput';
import { IoAlertCircleOutline, IoCheckmarkCircleOutline } from 'react-icons/io5';
import { IoPersonOutline } from 'react-icons/io5';

const ErrorAlert = ({ msg }: { msg: string }) => (
    <div className="flex items-center gap-2 p-3.5 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 animate-in fade-in slide-in-from-top-1 duration-200">
        <IoAlertCircleOutline className="text-xl shrink-0" />
        <span className="font-medium">{msg}</span>
    </div>
);

interface ProfileSetupScreenProps {
    /** Whether the screen is visible — used to trigger the slide-in animation */
    isVisible: boolean;
}

export default function ProfileSetupScreen({ isVisible }: ProfileSetupScreenProps) {
    const { data: session, update } = useSession();
    const router = useRouter();

    // Form state
    const [username, setUsername] = useState('');
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [gender, setGender] = useState('');
    const [dob, setDob] = useState('');

    // OTP flow
    const [isOtpSent, setIsOtpSent] = useState(false);
    const [isPhoneVerified, setIsPhoneVerified] = useState(false);
    const [otpTimer, setOtpTimer] = useState(0);
    const [loadingOtp, setLoadingOtp] = useState(false);
    const [verifyingOtp, setVerifyingOtp] = useState(false);

    // Username availability
    const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
    const debounceRef = useRef<NodeJS.Timeout | null>(null);

    // Submit state
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [maxDob, setMaxDob] = useState<string>('');

    useEffect(() => {
        // Minimum age: 13 years
        const thirteenYearsAgo = new Date(Date.now() - 13 * 365.25 * 24 * 60 * 60 * 1000);
        setMaxDob(thirteenYearsAgo.toISOString().split('T')[0]);
    }, []);

    // Derived from session
    const setupToken = (session as any)?.setupToken as string | undefined;
    const existingPhone = (session as any)?.phoneNumber as string | null;
    const hasGoogleId = !!(session as any)?.hasGoogleId;

    // Pre-fill phone for credentials users
    useEffect(() => {
        if (existingPhone) {
            setPhone(existingPhone);
            setIsPhoneVerified(true); // phone was already verified during signup
        }
    }, [existingPhone]);

    // OTP countdown timer
    useEffect(() => {
        if (otpTimer <= 0) return;
        const interval = setInterval(() => setOtpTimer(prev => prev - 1), 1000);
        return () => clearInterval(interval);
    }, [otpTimer]);

    // Debounced username check
    const checkUsername = useCallback(async (val: string) => {
        const trimmed = val.toLowerCase().trim();
        if (!trimmed || trimmed.length < 3) {
            setUsernameStatus(trimmed.length > 0 ? 'invalid' : 'idle');
            return;
        }
        if (!/^[a-z0-9_]+$/.test(trimmed)) {
            setUsernameStatus('invalid');
            return;
        }
        setUsernameStatus('checking');
        try {
            const res = await apiClient.get(`/auth/username-check?username=${encodeURIComponent(trimmed)}`);
            setUsernameStatus(res.data.available ? 'available' : 'taken');
        } catch {
            setUsernameStatus('idle');
        }
    }, []);

    const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value.replace(/\s/g, '');
        setUsername(val);
        setUsernameStatus('idle');
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => checkUsername(val), 500);
    };

    // OTP handlers (for Google users who have no phone)
    const handleSendOtp = async () => {
        if (loadingOtp || !phone || phone.length < 10) return;
        setLoadingOtp(true);
        setError('');
        try {
            const res = await apiClient.post('/otp/phone/send-otp', { phoneNumber: phone });
            setIsOtpSent(true);
            setOtpTimer(30);
            const shownOtp = res.data?.devOtp;
            if (shownOtp) {
                setOtp(String(shownOtp));
                setError('');
                // Show OTP directly in the input field & helper below
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to send OTP.');
        } finally {
            setLoadingOtp(false);
        }
    };

    const handleVerifyOtp = async () => {
        if (verifyingOtp || !otp || otp.length < 4) return;
        setVerifyingOtp(true);
        setError('');
        try {
            const res = await apiClient.post('/auth/verify-pre-login', { phoneNumber: phone, otp });
            if (res.data?.success) {
                setIsPhoneVerified(true);
            } else {
                setError(res.data?.error || 'Invalid OTP.');
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Verification failed.');
        } finally {
            setVerifyingOtp(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!username.trim() || username.trim().length < 3) {
            setError('Please choose a username (minimum 3 characters).');
            return;
        }
        if (usernameStatus === 'taken') {
            setError('That username is already taken. Please choose another.');
            return;
        }
        if (usernameStatus === 'invalid') {
            setError('Username can only contain letters, numbers, and underscores.');
            return;
        }
        if (hasGoogleId && !existingPhone) {
            if (!phone) {
                setError('Please provide your phone number.');
                return;
            }
            if (!isPhoneVerified) {
                setError('Please verify your phone number using the OTP first.');
                return;
            }
        }

        if (!gender) {
            setError('Please select your gender.');
            return;
        }
        if (!dob) {
            setError('Please provide your date of birth.');
            return;
        }

        if (!setupToken) {
            setError('Session expired. Please log in again.');
            return;
        }

        setLoading(true);
        try {
            const res = await apiClient.post(
                '/auth/complete-profile',
                {
                    username: username.trim().toLowerCase(),
                    phoneNumber: (!existingPhone && isPhoneVerified && phone) ? phone : undefined,
                    gender: gender || undefined,
                    dob: dob || undefined,
                },
                { headers: { Authorization: `Bearer ${setupToken}` } }
            );

            if (res.data?.access_token) {
                // Upgrade the NextAuth session with the real token
                await update({ accessToken: res.data.access_token });
                // Use window.location.href to bypass Next.js router cache/prefetch and ensure middleware gets updated session cookies
                const role = session?.user?.role || res.data.user?.role;
                const dashboardMap: Record<string, string> = {
                    SUPER_ADMIN: '/dashboard/admin',
                    ADMIN: '/dashboard/admin',
                    CLIENT: '/client/marketplace',
                    FREELANCER: '/freelance/seller/onboarding',
                };
                window.location.href = dashboardMap[role || 'USER'] || '/freelance';
            } else {
                setError('Something went wrong. Please try again.');
            }
        } catch (err: any) {
            setError(err.response?.data?.message || err.response?.data?.error || 'Failed to save profile. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const usernameRightElement = () => {
        if (usernameStatus === 'checking') {
            return <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />;
        }
        if (usernameStatus === 'available') {
            return <IoCheckmarkCircleOutline className="text-emerald-500 text-xl" />;
        }
        if (usernameStatus === 'taken' || usernameStatus === 'invalid') {
            return <IoAlertCircleOutline className="text-red-500 text-xl" />;
        }
        return null;
    };

    const usernameHelperText = () => {
        if (usernameStatus === 'available') return <p className="text-xs text-emerald-600 mt-1 ml-1">✓ Username is available</p>;
        if (usernameStatus === 'taken') return <p className="text-xs text-red-500 mt-1 ml-1">Username is already taken</p>;
        if (usernameStatus === 'invalid') return <p className="text-xs text-red-500 mt-1 ml-1">Only letters, numbers, and underscores allowed (min 3 chars)</p>;
        return null;
    };

    return (
        <div
            data-lenis-prevent
            className="w-full h-auto flex flex-col items-start justify-center gap-6 pb-4 overflow-y-auto max-h-[calc(100vh-100px)] custom-scrollbar"
            style={{
                transform: isVisible ? 'translateX(0)' : 'translateX(100%)',
                transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                position: isVisible ? 'relative' : 'absolute',
                inset: isVisible ? 'auto' : '0',
                opacity: isVisible ? 1 : 0,
                pointerEvents: isVisible ? 'auto' : 'none',
            }}
        >
            <div className="relative w-full max-w-xl flex flex-col gap-6 items-start">
                {/* Header */}
                <div className="text-start w-full">
                    <div className="flex items-center gap-2 mb-1">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                            <IoPersonOutline className="text-blue-600 text-xl" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900">Set up your profile</h2>
                    </div>
                    <p className="text-sm text-gray-500 ml-11">Almost there! Choose a username to continue</p>
                </div>

                <form onSubmit={handleSubmit} className="w-full flex flex-col gap-5">
                    {/* Username */}
                    <div>
                        <FloatingLabelInput
                            type="text"
                            label="Username *"
                            value={username}
                            onChange={handleUsernameChange}
                            error={usernameStatus === 'taken' || usernameStatus === 'invalid'}
                            rightElement={usernameRightElement()}
                        />
                        {usernameHelperText()}
                    </div>

                    {/* Phone */}
                    {existingPhone ? (
                        // Credentials user — phone is already verified, show read-only
                        <FloatingLabelInput
                            type="tel"
                            label="Mobile Number"
                            value={existingPhone}
                            onChange={() => { }}
                            disabled={true}
                            rightElement={
                                <div className="p-1 bg-emerald-100 rounded-full">
                                    <IoCheckmarkCircleOutline className="text-emerald-600 text-xl" />
                                </div>
                            }
                        />
                    ) : (
                        // Google user — phone is optional but can be added with OTP
                        <div className="flex flex-col gap-2">
                            <FloatingLabelInput
                                type="tel"
                                label="Mobile Number *"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                disabled={isOtpSent || isPhoneVerified}
                                rightElement={
                                    isPhoneVerified ? (
                                        <div className="p-1 bg-emerald-100 rounded-full">
                                            <IoCheckmarkCircleOutline className="text-emerald-600 text-xl" />
                                        </div>
                                    ) : !isOtpSent ? (
                                        phone.length >= 10 ? (
                                            <button
                                                type="button"
                                                onClick={handleSendOtp}
                                                disabled={loadingOtp}
                                                suppressHydrationWarning={true}
                                                className="text-blue-600 text-xs font-semibold pb-2 disabled:text-gray-400 cursor-pointer"
                                            >
                                                {loadingOtp ? (
                                                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                                                ) : 'Get OTP'}
                                            </button>
                                        ) : null
                                    ) : null
                                }
                            />
                            {isOtpSent && !isPhoneVerified && (
                                <div className="animate-in fade-in slide-in-from-top-2 duration-300 flex flex-col gap-2">
                                    <FloatingLabelInput
                                        type="text"
                                        label="Enter OTP"
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        rightElement={
                                            <button
                                                type="button"
                                                onClick={handleVerifyOtp}
                                                disabled={verifyingOtp || otp.length < 4}
                                                suppressHydrationWarning={true}
                                                className="text-blue-600 text-xs font-semibold hover:underline disabled:text-gray-400 cursor-pointer"
                                            >
                                                {verifyingOtp ? (
                                                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                                                ) : 'Verify'}
                                            </button>
                                        }
                                    />
                                    <div className="flex justify-end px-1">
                                        {otpTimer > 0 ? (
                                            <p className="text-xs text-gray-500">
                                                Resend in <span className="text-blue-600 font-bold">{otpTimer}s</span>
                                            </p>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={handleSendOtp}
                                                disabled={loadingOtp}
                                                suppressHydrationWarning={true}
                                                className="text-xs text-blue-600 font-semibold hover:underline cursor-pointer disabled:text-gray-400"
                                            >
                                                {loadingOtp ? 'Resending...' : 'Resend OTP'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Gender */}
                    <div className="relative">
                        <select
                            value={gender}
                            onChange={(e) => setGender(e.target.value)}
                            suppressHydrationWarning={true}
                            className="block px-4 pb-2.5 pt-4 w-full text-sm text-gray-900 bg-white rounded-lg border-2 border-gray-300 focus:border-blue-400 focus:outline-none appearance-none cursor-pointer"
                        >
                            <option value="">Select Gender *</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                        </select>
                    </div>

                    {/* Date of Birth */}
                    <div className="relative">
                        <input
                            type="date"
                            value={dob}
                            onChange={(e) => setDob(e.target.value)}
                            max={new Date(new Date().getFullYear() - 13, new Date().getMonth(), new Date().getDate()).toISOString().split('T')[0]}
                            suppressHydrationWarning
                            className="block px-4 pb-2.5 pt-4 w-full text-sm text-gray-900 bg-white rounded-lg border-2 border-gray-300 focus:border-blue-400 focus:outline-none cursor-pointer"
                        />
                        <label className="absolute text-[11px] text-gray-400 top-1 left-4 pointer-events-none">
                            Date of Birth *
                        </label>
                    </div>


                    {error && <ErrorAlert msg={error} />}

                    <button
                        type="submit"
                        disabled={loading || usernameStatus === 'checking' || usernameStatus === 'taken' || usernameStatus === 'invalid'}
                        suppressHydrationWarning={true}
                        className={`w-full py-3 mt-2 flex items-center justify-center rounded-lg text-white font-semibold bg-blue-600 transition-all duration-200 ease-in-out shadow-md ${loading || usernameStatus !== 'available'
                                ? 'opacity-60 cursor-not-allowed'
                                : 'hover:bg-blue-700 hover:shadow-lg active:scale-95 cursor-pointer'
                            }`}
                    >
                        {loading ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                            'Continue to Dashboard'
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
