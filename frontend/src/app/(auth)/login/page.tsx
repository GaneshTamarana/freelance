'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, getSession, useSession } from 'next-auth/react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FcGoogle } from 'react-icons/fc';
import { FaArrowRight } from 'react-icons/fa';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { IoAlertCircleOutline } from 'react-icons/io5';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import ConfirmationModal from '@/components/ui/ConfirmationModal';
import { loginSchema, LoginFormValues } from '@/lib/validations/auth';
import { useSecurityHeader, detectDevTools } from '@/hooks/useSecurity';
import ProfileSetupScreen from '@/components/auth/ProfileSetupScreen';

const ErrorAlert = ({ msg }: { msg: string }) => (
    <div className="flex items-center gap-2 p-3.5 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 animate-in fade-in slide-in-from-top-1 duration-200">
        <IoAlertCircleOutline className="text-xl shrink-0" />
        <span className="font-medium">{msg}</span>
    </div>
);

const LoginContent: React.FC = () => {
    const { data: session, status } = useSession();

    // UI States
    const [showPassword, setShowPassword] = useState(false);

    // Security measures
    useSecurityHeader();
    const [isDevToolsOpen, setIsDevToolsOpen] = useState(false);

    useEffect(() => {
        detectDevTools(() => {
            setIsDevToolsOpen(true);
        });
    }, []);

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [gloading, setGloading] = useState(false);

    // Slide animation state
    const [showProfileSetup, setShowProfileSetup] = useState(false);

    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get('callbackUrl');
    const authError = searchParams.get('error');

    useEffect(() => {
        if (authError === 'Configuration') {
            setError('Authentication is temporarily misconfigured on the server. Please contact support or try again shortly.');
        } else if (authError === 'AccessDenied') {
            setError('Access denied. Please sign in with an authorized account.');
        } else if (authError && authError !== 'CredentialsSignin') {
            setError('Unable to complete sign-in. Please try again.');
        }
    }, [authError]);

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: '',
            password: '',
            remember: true,
        },
    });

    const email = watch('email');
    const password = watch('password');

    // Honeypot field state (bots will fill this)
    const [honeypot, setHoneypot] = useState('');

    // Watch for auth changes. If requires setup -> slide panel. Otherwise redirect logged-in users.
    // Note: after Google OAuth the page fully remounts so gloading is always false here — we must
    // redirect in all cases where no email/password load is in progress.
    useEffect(() => {
        if (status === 'authenticated') {
            const requiresSetup = (session as any)?.requiresProfileSetup;
            if (requiresSetup) {
                setShowProfileSetup(true);
                setGloading(false);
            } else if (!loading) {
                performPostLoginRedirect();
            }
        }
    }, [session, status]);

    // Warn on unsaved changes
    const hasUnsavedChanges = !!(email || password) && !loading && !gloading && !showProfileSetup;
    const { showModal, confirmLeave, cancelLeave } = useUnsavedChanges(hasUnsavedChanges);

    const performPostLoginRedirect = async () => {
        const freshSession = await getSession();
        const roles: string[] = (freshSession?.user as any)?.roles ?? (session?.user as any)?.roles ?? [];
        const hasFreelancer = roles.some(
            (r: string) => r.toLowerCase() === 'freelancer' || r.toLowerCase() === 'seller'
        );
        const hasClient = roles.some(
            (r: string) => r.toLowerCase() === 'client'
        );

        // No roles at all → must complete onboarding before going anywhere else.
        // This is the strict gate for fresh Google OAuth registrations.
        if (!hasFreelancer && !hasClient) {
            router.replace('/onboarding');
            return;
        }

        // Role-based routing — honour a valid callbackUrl only for users who already have a role.
        if (
            callbackUrl &&
            callbackUrl.startsWith('/') &&
            !callbackUrl.startsWith('/login') &&
            !callbackUrl.startsWith('/setup-profile') &&
            !callbackUrl.startsWith('/onboarding') &&
            !callbackUrl.startsWith('/register')
        ) {
            router.replace(callbackUrl);
            return;
        }

        if (hasFreelancer) {
            router.replace('/seller/marketplace');
            return;
        }

        if (hasClient) {
            router.replace('/client/marketplace');
            return;
        }
    };

    const handleEmailLogin = async (data: LoginFormValues) => {
        if (honeypot) {
            setError('Security check failed.');
            return;
        }

        setError('');
        setLoading(true);

        try {
            const result = await signIn('credentials', {
                redirect: false,
                email: data.email,
                password: data.password,
                remember: data.remember?.toString() || 'false',
            });

            if (result?.error) {
                const message = (result.error !== 'CredentialsSignin' && result.error) ? result.error : 'Invalid email or password';
                setError(message);
            } else if (result?.ok) {
                await performPostLoginRedirect();
            }
        } catch (err) {
            setError('Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        if (gloading) return;
        try {
            setGloading(true);
            // After Google OAuth, land back on /login so the session effect can run
            // performPostLoginRedirect() with correct role-based routing (seller/client/onboarding).
            // If a valid non-login callbackUrl exists we honour it instead.
            const finalCallbackUrl =
                callbackUrl &&
                    !callbackUrl.includes('/login') &&
                    !callbackUrl.includes('/register')
                    ? callbackUrl
                    : '/login';
            await signIn('google', { callbackUrl: finalCallbackUrl });
        } catch (error) {
            console.error(error);
            setGloading(false);
        }
    };

    if (isDevToolsOpen) {
        return (
            <div className="w-full h-screen flex items-center justify-center p-6 text-center z-[9999] relative bg-white">
                <div className="max-w-md space-y-4">
                    <IoAlertCircleOutline className="text-6xl text-red-500 mx-auto" />
                    <h2 className="text-2xl font-bold">Security Access Denied</h2>
                    <p className="text-gray-600">
                        Please close the browser console to access the login page. This is a security measure to protect user data.
                    </p>
                    <button
                        onClick={() => window.location.reload()}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                    >
                        I have closed it
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full h-full relative overflow-hidden">
            {/* Slide wrapper — panel 1 (form) and panel 2 (profile setup) */}
            <div
                className="flex h-full transition-transform duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]"
                style={{ transform: showProfileSetup ? 'translateX(-50%)' : 'translateX(0)', width: '200%' }}
            >
                {/* ─── Panel 1: Login Form ─── */}
                <div className="w-1/2 h-full flex items-center justify-center p-4 sm:p-6 md:p-8 lg:p-12 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    <div className="w-full max-w-[440px] flex flex-col my-auto py-4">
                        <button type="button" onClick={() => {
                            router.back()
                            setTimeout(() => {
                                window.scrollTo({
                                    top: 0,
                                    behavior: "smooth"
                                })
                            }, 100)
                        }} className="text-gray-400 hover:text-gray-600 font-medium text-xs sm:text-sm flex items-center gap-1.5 mb-3 sm:mb-4 transition-colors self-start cursor-pointer">
                            <span className="text-base font-light">&lt;</span> Back
                        </button>

                        <h2 className="text-2xl sm:text-[28px] font-bold text-gray-900 mb-1 tracking-tight">Welcome back, 👋</h2>
                        <p className="text-gray-500 text-xs sm:text-sm mb-1">Login to your FreelanceHub account to continue.</p>
                        <p className="text-[#6366F1] font-semibold text-[11px] sm:text-xs mb-4 sm:mb-5">
                            Already have an FreelanceHub account? Sign in using your existing email and password.
                        </p>

                        <button
                            type="button"
                            onClick={handleGoogleLogin}
                            disabled={gloading}
                            className="w-full flex items-center justify-center gap-3 border border-gray-200 rounded-2xl py-3 px-4 hover:bg-gray-50 hover:border-gray-300 transition-all cursor-pointer min-h-[44px] mb-4 sm:mb-5 group disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {gloading ? (
                                <div className="w-5 h-5 border-2 border-[#6366F1] border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <>
                                    <FcGoogle className="text-xl shrink-0 group-hover:scale-105 transition-transform" />
                                    <span className="text-xs sm:text-sm font-semibold text-gray-700">Sign in with Google</span>
                                </>
                            )}
                        </button>

                        <div className="flex items-center gap-3 mb-5">
                            <div className="h-px bg-gray-200 flex-1" />
                            <span className="text-[11px] sm:text-[12px] text-gray-400 font-medium whitespace-nowrap">or continue with email</span>
                            <div className="h-px bg-gray-200 flex-1" />
                        </div>

                        <form method="POST" onSubmit={handleSubmit(handleEmailLogin)} className="flex flex-col gap-3">
                            <div style={{ display: 'none' }} aria-hidden="true">
                                <input type="text" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} suppressHydrationWarning={true} />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs sm:text-sm font-semibold text-gray-700">Email address <span className="text-red-500">*</span></label>
                                <input type="email" placeholder="you@company.com" {...register('email')} className="w-full border border-gray-200 rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20 focus:border-[#6366F1] transition-all placeholder-gray-400" />
                                {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs sm:text-sm font-semibold text-gray-700">Password <span className="text-red-500">*</span></label>
                                <div className="relative">
                                    <input type={showPassword ? 'text' : 'password'} placeholder="Enter your password" {...register('password')} className="w-full border border-gray-200 rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20 focus:border-[#6366F1] transition-all placeholder-gray-400 pr-10" />
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1">
                                        {showPassword ? <FiEyeOff className="text-base sm:text-lg" /> : <FiEye className="text-base sm:text-lg" />}
                                    </button>
                                </div>
                                {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                                <label className="flex items-center gap-2 cursor-pointer group">
                                    <input type="checkbox" {...register('remember')} className="w-4 h-4 rounded border-gray-300 text-[#6366F1] focus:ring-[#6366F1] shrink-0" />
                                    <span className="text-xs sm:text-sm text-gray-600 group-hover:text-gray-900 transition-colors">Remember me</span>
                                </label>
                                <Link href="/forgot-password" className="text-xs sm:text-sm font-semibold text-[#6366F1] hover:text-[#4F46E5] transition-colors">
                                    Forgot password?
                                </Link>
                            </div>

                            {error && <ErrorAlert msg={error} />}

                            <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-[#6366F1] to-[#3B82F6] hover:from-[#4F46E5] hover:to-[#2563EB] text-white rounded-xl py-3 sm:py-3.5 font-semibold text-xs sm:text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer min-h-[44px]">
                                {loading ? (
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : (
                                    <>Sign In <FaArrowRight className="text-xs sm:text-sm" /></>
                                )}
                            </button>
                        </form>

                        <p className="text-center text-xs sm:text-sm text-gray-600 mt-5 sm:mt-6">
                            Don&apos;t have an account?{' '}
                            <Link href="/register" className="font-semibold text-[#6366F1] hover:text-[#4F46E5] transition-colors">Register</Link>
                        </p>
                    </div>
                </div>

                {/* ─── Panel 2: Profile Setup (slides in after Google sign-in) ─── */}
                <div className="w-1/2 h-full flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    <ProfileSetupScreen isVisible={showProfileSetup} />
                </div>
            </div>

            <ConfirmationModal
                isOpen={showModal}
                onConfirm={confirmLeave}
                onCancel={cancelLeave}
                title="Unsaved Changes"
                message="Logging in... your progress will be lost if you leave now."
            />
        </div>
    );
};

export default function Login() {
    return (
        <Suspense fallback={
            <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-4 border-[#6366F1] border-t-transparent rounded-full animate-spin" />
                    <p className="text-gray-500 font-medium animate-pulse">Initializing secure login...</p>
                </div>
            </div>
        }>
            <LoginContent />
        </Suspense>
    );
}
