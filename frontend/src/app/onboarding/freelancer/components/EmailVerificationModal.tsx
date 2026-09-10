"use client";

import React, { useState, useEffect, useRef } from "react";
import { IoClose, IoMailUnreadOutline, IoCheckmarkCircleOutline } from "react-icons/io5";

interface EmailVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  onSuccess: () => void;
}

export default function EmailVerificationModal({
  isOpen,
  onClose,
  email,
  onSuccess,
}: EmailVerificationModalProps) {
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [timer, setTimer] = useState(30);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isOpen) {
      setOtp(["", "", "", "", "", ""]);
      setError("");
      setTimer(30);
      setVerifiedSuccess(false);
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 150);
    }
  }, [isOpen]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timer > 0 && isOpen) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer, isOpen]);

  if (!isOpen) return null;

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    setError("");

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").trim().slice(0, 6);
    if (!/^\d+$/.test(pastedData)) return;

    const newOtp = [...otp];
    for (let i = 0; i < pastedData.length; i++) {
      newOtp[i] = pastedData[i];
    }
    setOtp(newOtp);
    setError("");
    if (pastedData.length === 6) {
      inputRefs.current[5]?.focus();
    }
  };

  const handleVerify = () => {
    const fullOtp = otp.join("");
    if (fullOtp.length < 6) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }

    setLoading(true);
    setError("");

    setTimeout(() => {
      setLoading(false);
      setVerifiedSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 400);
    }, 600);
  };

  const handleResend = () => {
    if (timer > 0) return;
    setTimer(30);
    setOtp(["", "", "", "", "", ""]);
    setError("");
    inputRefs.current[0]?.focus();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 font-plus-jakarta">
      <div className="relative w-full max-w-md bg-white dark:bg-zinc-950 rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200/80 dark:border-zinc-800 animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors"
        >
          <IoClose className="text-xl" />
        </button>

        {/* Modal Icon */}
        <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-2xl mb-5 shadow-inner">
          <IoMailUnreadOutline />
        </div>

        {/* Title & Email */}
        <h3 className="text-heading-h4 font-extrabold text-slate-900 dark:text-white tracking-tight">
          Verify your Email Address
        </h3>
        <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1.5 leading-relaxed">
          We sent a 6-digit verification code to{" "}
          <span className="font-bold text-slate-800 dark:text-zinc-200">{email || "your email"}</span>.
        </p>

        {/* OTP Input Grid */}
        <div className="my-6">
          <div className="flex items-center justify-between gap-2 sm:gap-3" onPaste={handlePaste}>
            {otp.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className={`w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-bold font-mono tabular-nums rounded-xl border transition-all outline-none bg-slate-50 dark:bg-zinc-900 ${
                  digit
                    ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 ring-2 ring-indigo-500/20"
                    : "border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20"
                }`}
              />
            ))}
          </div>

          {/* Error Banner */}
          {error && (
            <p className="text-xs font-semibold text-rose-500 mt-3 text-center animate-in fade-in duration-150">
              {error}
            </p>
          )}

          {/* Verified Check Indicator */}
          {verifiedSuccess && (
            <div className="flex items-center justify-center gap-2 text-emerald-600 font-bold text-sm mt-3 animate-in fade-in duration-200">
              <IoCheckmarkCircleOutline className="text-lg" />
              <span>Email Verified Successfully!</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <button
          onClick={handleVerify}
          disabled={loading || verifiedSuccess}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-blue-500/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer text-sm"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            "Verify Email"
          )}
        </button>

        {/* Resend Timer */}
        <div className="mt-5 text-center text-xs font-medium text-slate-500">
          Didn&apos;t receive the code?{" "}
          {timer > 0 ? (
            <span className="font-bold text-slate-700 dark:text-slate-300">
              Resend in 00:{timer < 10 ? `0${timer}` : timer}
            </span>
          ) : (
            <button
              onClick={handleResend}
              className="font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
            >
              Resend OTP
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
