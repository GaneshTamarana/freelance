'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import apiClient from '@/lib/api-client';
import FloatingLabelInput from '@/components/ui/FloatingLabelInput';
import { IoAlertCircleOutline, IoCheckmarkCircleOutline } from 'react-icons/io5';

const SuccessAlert = ({ msg }: { msg: string }) => (
    <div className="flex items-center gap-2 p-3.5 bg-emerald-50 text-emerald-600 text-sm rounded-xl border border-emerald-100 animate-in fade-in slide-in-from-top-1 duration-200">
        <IoCheckmarkCircleOutline className="text-xl shrink-0" />
        <span className="font-medium">{msg}</span>
    </div>
);

const ErrorAlert = ({ msg }: { msg: string }) => (
    <div className="flex items-center gap-2 p-3.5 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 animate-in fade-in slide-in-from-top-1 duration-200">
        <IoAlertCircleOutline className="text-xl shrink-0" />
        <span className="font-medium">{msg}</span>
    </div>
);

// We need to wrap the component that uses useSearchParams in a Suspense boundary 
// which Next.js requires for client components using searchParams, but we can do that in the default export.
const ResetPasswordContent = () => {
    const searchParams = useSearchParams();
    const router = useRouter();
    const token = searchParams?.get('token');

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!token) {
            setError('Invalid or missing password reset token.');
        }
    }, [token]);

    const passwordRequirements = [
        { label: 'At least 8 characters', met: password.length >= 8 },
        { label: 'One uppercase letter', met: /[A-Z]/.test(password) },
        { label: 'One number', met: /[0-9]/.test(password) },
        { label: 'One special character', met: /[^A-Za-z0-9]/.test(password) },
    ];

    const isPasswordValid = passwordRequirements.every(req => req.met);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!token) {
            setError('Invalid token.');
            return;
        }

        if (!isPasswordValid) {
            setError('Please meet all password requirements.');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const res = await apiClient.post('/auth/reset-password', { token, newPassword: password });
            if (res.data.success) {
                setSuccess(true);
                setTimeout(() => {
                    router.push('/login');
                }, 3000);
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to reset password. The link might have expired or been used already.');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="absolute inset-0 flex items-center justify-center p-8 md:p-12 overflow-hidden">
                <div className="w-full max-w-[480px] flex flex-col gap-6 items-center text-center">
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                        <IoCheckmarkCircleOutline className="text-4xl text-emerald-600" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">Password Reset!</h2>
                        <p className="text-sm text-gray-500 mt-2">Your password has been successfully reset.</p>
                    </div>
                    <p className="text-sm text-gray-600">Redirecting to login...</p>
                    <Link href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium mt-4 hover:bg-blue-700 transition-colors">
                        Go to Sign In
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="absolute inset-0 flex items-center justify-center p-8 md:p-12 overflow-hidden">
            <div className="w-full max-w-[480px] flex flex-col gap-6 items-start">
                <div className="text-start mb-0 w-full">
                    <h2 className="text-2xl font-bold text-gray-900">Choose New Password</h2>
                    <p className="text-sm text-gray-500">Please enter your new password below.</p>
                </div>

                <form onSubmit={handleSubmit} className="w-full flex flex-col gap-5">
                    <div className="flex flex-col gap-3">
                        <FloatingLabelInput
                            type="password"
                            label="New Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            error={!!error && error.includes('password')}
                            disabled={!token}
                        />

                        {/* Password Requirements UI */}
                        <div className="grid grid-cols-2 gap-2 px-1">
                            {passwordRequirements.map((req, idx) => (
                                <div key={idx} className="flex items-center gap-1.5">
                                    <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${req.met ? 'bg-emerald-500' : 'bg-gray-200'}`}>
                                        <IoCheckmarkCircleOutline className={`text-[10px] ${req.met ? 'text-white' : 'text-gray-400'}`} />
                                    </div>
                                    <span className={`text-[11px] ${req.met ? 'text-emerald-600 font-medium' : 'text-gray-500'}`}>
                                        {req.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <FloatingLabelInput
                        type="password"
                        label="Confirm New Password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        error={password !== confirmPassword && confirmPassword.length > 0}
                        disabled={!token}
                    />
                    {password !== confirmPassword && confirmPassword.length > 0 && (
                        <p className="text-xs text-red-500 -mt-4 ml-1">Passwords do not match</p>
                    )}

                    {error && <ErrorAlert msg={error} />}

                    <button
                        type="submit"
                        disabled={loading || !token || !isPasswordValid || password !== confirmPassword}
                        className="w-full bg-gradient-to-r from-[#6366F1] to-[#3B82F6] hover:from-[#4F46E5] hover:to-[#2563EB] text-white rounded-xl py-3.5 font-semibold text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Reset Password'}
                    </button>
                </form>

                <div className="text-center w-full text-sm text-gray-600">
                    <Link href="/login" className="text-blue-600 hover:underline font-medium">
                        Back to sign in
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default function ResetPassword() {
    return (
        <Suspense fallback={<div className="w-full flex items-center justify-center p-10"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>}>
            <ResetPasswordContent />
        </Suspense>
    );
}
