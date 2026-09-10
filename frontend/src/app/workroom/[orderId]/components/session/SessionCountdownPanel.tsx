"use client";

import React, { useEffect, useState } from "react";
import { Video, ShieldCheck, ExternalLink, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { format, formatDistanceToNow, isPast } from "date-fns";
import { freelanceApi } from "@/lib/freelance-api";
import { useWorkroomStore } from "../../store/workroomStore";

interface Props {
    onStatusChange: () => void;
}

function useCountdown(targetDate: Date) {
    const [timeLeft, setTimeLeft] = useState(() => Math.max(0, targetDate.getTime() - Date.now()));

    useEffect(() => {
        if (timeLeft <= 0) return;
        const interval = setInterval(() => {
            const remaining = Math.max(0, targetDate.getTime() - Date.now());
            setTimeLeft(remaining);
            if (remaining <= 0) clearInterval(interval);
        }, 1000);
        return () => clearInterval(interval);
    }, [targetDate]);

    const totalSeconds = Math.floor(timeLeft / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return { days, hours, minutes, seconds, isLive: timeLeft === 0 };
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
    return (
        <div className="flex flex-col items-center gap-1">
            <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg shadow-indigo-200">
                {String(value).padStart(2, "0")}
            </div>
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{label}</span>
        </div>
    );
}

export default function SessionCountdownPanel({ onStatusChange }: Props) {
    const { order } = useWorkroomStore();
    const [startingSession, setStartingSession] = useState(false);

    if (!order) return null;

    const sessionDetails = (order as any).sessionDetails;
    const scheduledAt = sessionDetails?.scheduledAt ? new Date(sessionDetails.scheduledAt) : null;
    const meetingLink = sessionDetails?.meetingLink || `https://meet.jit.si/eduprova-${order._id}`;
    const isLive = scheduledAt ? isPast(scheduledAt) : false;
    const { days, hours, minutes, seconds } = useCountdown(scheduledAt || new Date());

    const handleJoin = async () => {
        // Mark session as started on first join
        if (isLive && !sessionDetails?.joinedAt) {
            setStartingSession(true);
            try {
                await freelanceApi.startSession(order._id!);
                onStatusChange();
            } catch {
                // Non-blocking — still open the link
            } finally {
                setStartingSession(false);
            }
        }
        window.open(meetingLink, "_blank", "noopener,noreferrer");
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[32px] p-8 border border-black/[0.03] shadow-xl shadow-black/5 flex flex-col gap-6"
        >
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${isLive ? "bg-emerald-500 text-white" : "bg-indigo-50 text-indigo-600"}`}>
                    <Video size={20} />
                </div>
                <div>
                    <h3 className="text-sm font-black text-[#0A1F44] uppercase tracking-widest">
                        {isLive ? "Session is Live!" : "Session Scheduled"}
                    </h3>
                    {scheduledAt && (
                        <p className="text-[10px] font-medium text-gray-400 mt-0.5">
                            {isLive
                                ? `Started ${formatDistanceToNow(scheduledAt)} ago`
                                : format(scheduledAt, "EEE, MMM dd · hh:mm a")}
                        </p>
                    )}
                </div>
                {isLive && (
                    <div className="ml-auto flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 rounded-full">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Live</span>
                    </div>
                )}
            </div>

            {/* Countdown or live indicator */}
            {!isLive && scheduledAt ? (
                <div className="bg-indigo-50/50 rounded-2xl p-5 border border-indigo-100/50">
                    <p className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest text-center mb-4">Session Starts In</p>
                    <div className="flex items-center justify-center gap-3">
                        {days > 0 && <CountdownUnit value={days} label="Days" />}
                        <CountdownUnit value={hours} label="Hrs" />
                        <CountdownUnit value={minutes} label="Min" />
                        <CountdownUnit value={seconds} label="Sec" />
                    </div>
                </div>
            ) : (
                <div className="bg-emerald-50/50 rounded-2xl p-5 border border-emerald-100/50 flex flex-col items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                    <p className="text-[11px] font-bold text-emerald-700">Your session room is ready</p>
                    <p className="text-[10px] font-medium text-emerald-500">Click Join to enter the video call</p>
                </div>
            )}

            {/* Session details */}
            {scheduledAt && (
                <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-gray-50 rounded-2xl">
                        <p className="text-[9px] font-bold text-gray-300 uppercase tracking-widest mb-1">Date</p>
                        <p className="text-[11px] font-black text-gray-800">{format(scheduledAt, "MMM dd, yyyy")}</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-2xl">
                        <p className="text-[9px] font-bold text-gray-300 uppercase tracking-widest mb-1">Time</p>
                        <p className="text-[11px] font-black text-gray-800">{format(scheduledAt, "hh:mm a")}</p>
                    </div>
                    {sessionDetails?.durationMinutes && (
                        <div className="col-span-2 p-3 bg-gray-50 rounded-2xl">
                            <p className="text-[9px] font-bold text-gray-300 uppercase tracking-widest mb-1">Duration</p>
                            <p className="text-[11px] font-black text-gray-800">{sessionDetails.durationMinutes} minutes</p>
                        </div>
                    )}
                </div>
            )}

            {/* Join button */}
            <button
                onClick={handleJoin}
                disabled={startingSession}
                className={`h-14 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-xl cursor-pointer ${
                    isLive
                        ? "bg-emerald-500 text-white shadow-emerald-200 hover:bg-emerald-600"
                        : "bg-indigo-600 text-white shadow-indigo-200 hover:bg-indigo-700"
                } disabled:opacity-60`}
            >
                {startingSession ? (
                    <Loader2 size={16} className="animate-spin" />
                ) : (
                    <ExternalLink size={16} />
                )}
                {isLive ? "Join Session Now" : "Open Meeting Room"}
            </button>

            <div className="flex items-start gap-3 p-4 bg-indigo-50/30 rounded-2xl border border-indigo-100/50">
                <ShieldCheck size={16} className="text-indigo-400 shrink-0 mt-0.5" />
                <p className="text-[10px] font-medium text-indigo-600 leading-relaxed">
                    Payment is held securely in escrow and released after both parties confirm the session is complete.
                </p>
            </div>
        </motion.div>
    );
}
