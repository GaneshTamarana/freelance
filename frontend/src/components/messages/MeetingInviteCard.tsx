"use client";

import React, { useState } from 'react';
import { format, isPast, differenceInMinutes, differenceInSeconds } from 'date-fns';
import { CalendarDays, Clock, Video, ExternalLink, Users, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useMeetingsStore } from '@/stores/useMeetingsStore';
import { toast } from 'sonner';

interface MeetingInviteCardProps {
    meetingData: {
        meetingId: string;
        title: string;
        description?: string;
        startTime: string;
        endTime: string;
        meetingLink: string;
        roomId: string;
        hostId: string;
    };
    isMine: boolean;
}

export default function MeetingInviteCard({ meetingData, isMine }: MeetingInviteCardProps) {
    const { meetingId, title, description, startTime, endTime, meetingLink, roomId } = meetingData;
    const router = useRouter();
    const { data: session } = useSession();
    const cancelMeeting = useMeetingsStore((s) => s.cancelMeeting);
    const meetings = useMeetingsStore((s) => s.meetings);
    const [now] = useState(new Date());

    const start = startTime ? new Date(startTime) : null;
    const end = endTime ? new Date(endTime) : null;

    const isValidStart = start && !isNaN(start.getTime());
    const isValidEnd = end && !isNaN(end.getTime());

    if (!isValidStart || !isValidEnd) {
        return (
            <div className="w-[280px] p-4 rounded-2xl border bg-slate-50 border-slate-200 text-slate-500 text-xs italic">
                Invalid meeting invitation data.
            </div>
        );
    }

    const isStarted = now >= start!;
    const isEnded = now > end!;

    // Find live status from store if available
    const liveMeeting = meetings.find((m) => m._id === meetingId);
    const isCancelled = liveMeeting?.status === 'cancelled';

    const minutesUntilStart = differenceInMinutes(start!, now);
    const canJoin = isStarted && !isEnded && !isCancelled;

    const handleJoin = () => {
        const roomName = `meeting:${roomId}`;
        router.push(`/dashboard/meet/${encodeURIComponent(roomName)}`);
    };

    const handleCancel = async () => {
        if (!meetingId) return;
        await cancelMeeting(meetingId);
    };

    const statusBadge = () => {
        if (isCancelled) return { label: 'Cancelled', color: 'bg-red-100 text-red-700' };
        if (isEnded) return { label: 'Ended', color: 'bg-slate-100 text-slate-500' };
        if (isStarted) return { label: 'Live Now', color: 'bg-green-100 text-green-700' };
        if (minutesUntilStart <= 10) return { label: 'Starting Soon', color: 'bg-amber-100 text-amber-700' };
        return { label: 'Scheduled', color: 'bg-blue-100 text-blue-700' };
    };

    const status = statusBadge();

    return (
        <div className={`w-[280px] rounded-2xl border overflow-hidden shadow-sm my-1 ${isMine
            ? 'bg-linear-to-br from-violet-600 to-indigo-700 border-violet-700 text-white'
            : 'bg-white border-slate-200 text-slate-800'
            }`}>
            {/* Header */}
            <div className={`px-4 pt-4 pb-3 flex items-start justify-between gap-2`}>
                <div className="flex items-center gap-2 min-w-0">
                    <div className={`p-1.5 rounded-lg shrink-0 ${isMine ? 'bg-white/20' : 'bg-violet-100'}`}>
                        <Video size={14} className={isMine ? 'text-white' : 'text-violet-600'} />
                    </div>
                    <div className="min-w-0">
                        <p className={`text-[10px] font-semibold uppercase tracking-widest ${isMine ? 'text-white/70' : 'text-violet-500'}`}>
                            Meeting Invite
                        </p>
                        <p className={`text-sm font-bold leading-tight truncate ${isMine ? 'text-white' : 'text-slate-800'}`}>
                            {title}
                        </p>
                    </div>
                </div>
                <span className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${isMine
                    ? (isCancelled ? 'bg-red-500/30 text-red-200' : isEnded ? 'bg-slate-500/30 text-slate-300' : isStarted ? 'bg-green-400/30 text-green-200' : 'bg-white/20 text-white/80')
                    : status.color
                    }`}>
                    {status.label}
                </span>
            </div>

            {/* Description */}
            {description && (
                <p className={`px-4 text-xs leading-relaxed mb-2 ${isMine ? 'text-white/70' : 'text-slate-500'}`}>
                    {description}
                </p>
            )}

            {/* Time */}
            <div className={`px-4 pb-3 flex flex-col gap-1.5`}>
                <div className="flex items-center gap-2">
                    <CalendarDays size={12} className={isMine ? 'text-white/60' : 'text-slate-400'} />
                    <span className={`text-xs ${isMine ? 'text-white/80' : 'text-slate-600'}`}>
                        {format(start!, 'EEE, MMM d, yyyy')}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <Clock size={12} className={isMine ? 'text-white/60' : 'text-slate-400'} />
                    <span className={`text-xs ${isMine ? 'text-white/80' : 'text-slate-600'}`}>
                        {format(start!, 'h:mm a')} – {format(end!, 'h:mm a')}
                    </span>
                </div>

                {/* Countdown */}
                {!isStarted && !isCancelled && (
                    <div className="flex items-center gap-2">
                        <AlertCircle size={12} className={isMine ? 'text-amber-300' : 'text-amber-500'} />
                        <span className={`text-xs font-medium ${isMine ? 'text-amber-200' : 'text-amber-600'}`}>
                            Starts in {minutesUntilStart < 60
                                ? `${minutesUntilStart}m`
                                : `${Math.round(minutesUntilStart / 60)}h`}
                        </span>
                    </div>
                )}
            </div>

            {/* Actions */}
            {!isCancelled && !isEnded && (
                <div className={`px-4 pb-4 flex gap-2`}>
                    <button
                        onClick={handleJoin}
                        disabled={!canJoin}
                        className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${canJoin
                            ? isMine
                                ? 'bg-white text-violet-700 hover:bg-white/90 active:scale-95'
                                : 'bg-violet-600 text-white hover:bg-violet-700 active:scale-95'
                            : isMine
                                ? 'bg-white/20 text-white/50 cursor-not-allowed'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                    >
                        <Video size={12} />
                        {canJoin ? 'Join Now' : 'Join'}
                    </button>

                    {isMine && (
                        <button
                            onClick={handleCancel}
                            className="px-3 rounded-xl py-2 text-xs font-semibold bg-white/10 text-white/70 hover:bg-white/20 transition-all active:scale-95"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            )}

            {isCancelled && (
                <div className={`px-4 pb-4`}>
                    <div className={`flex items-center gap-2 rounded-xl py-2 px-3 ${isMine ? 'bg-white/10' : 'bg-red-50'}`}>
                        <AlertCircle size={12} className={isMine ? 'text-red-300' : 'text-red-500'} />
                        <span className={`text-xs ${isMine ? 'text-red-200' : 'text-red-600'}`}>
                            This meeting was cancelled
                        </span>
                    </div>
                </div>
            )}

            {isEnded && !isCancelled && (
                <div className={`px-4 pb-4`}>
                    <div className={`flex items-center gap-2 rounded-xl py-2 px-3 ${isMine ? 'bg-white/10' : 'bg-slate-50'}`}>
                        <CheckCircle2 size={12} className={isMine ? 'text-white/50' : 'text-slate-400'} />
                        <span className={`text-xs ${isMine ? 'text-white/50' : 'text-slate-500'}`}>
                            Meeting has ended
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
