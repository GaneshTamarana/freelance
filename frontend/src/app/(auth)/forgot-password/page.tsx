'use client';

import { useState } from 'react';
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

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!email || !email.includes('@')) {
            setError('Please enter a valid email address.');
            return;
        }

        setLoading(true);
        setError('');
        setSuccess('');

        try {
            const res = await apiClient.post('/auth/forgot-password', { email });
            if (res.data.success) {
                setSuccess(res.data.message || 'Password reset link sent to your email.');
                setEmail('');
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to request password reset. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="absolute inset-0 flex items-center justify-center p-8 md:p-12 overflow-hidden">
            <div className="w-full max-w-[480px] flex flex-col gap-6 items-start">
                <div className="text-start mb-0 w-full">
                    <h2 className="text-2xl font-bold text-gray-900">Forgot Password</h2>
                    <p className="text-sm text-gray-500">Enter your email and we'll send you a link to reset your password.</p>
                </div>

                <form onSubmit={handleSubmit} className="w-full flex flex-col gap-5">
                    <FloatingLabelInput
                        type="email"
                        label="Email Address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        error={!!error}
                    />

                    {error && <ErrorAlert msg={error} />}
                    {success && <SuccessAlert msg={success} />}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-[#6366F1] to-[#3B82F6] hover:from-[#4F46E5] hover:to-[#2563EB] text-white rounded-xl py-3.5 font-semibold text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Send Reset Link'}
                    </button>
                </form>

                <div className="text-center w-full text-sm text-gray-600">
                    Remember your password?{' '}
                    <Link href="/login" className="text-blue-600 hover:underline font-medium">
                        Back to sign in
                    </Link>
                </div>
            </div>
        </div>
    );
}
