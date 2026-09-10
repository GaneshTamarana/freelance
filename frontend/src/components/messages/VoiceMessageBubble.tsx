"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, Mic } from 'lucide-react';
import { format } from 'date-fns';
import { useVoicePlaybackStore } from '@/hooks/useVoicePlaybackStore';
import { cn } from "@/lib/utils";

interface VoiceMessageBubbleProps {
    messageId: string;
    audioUrl: string;
    duration: number; 
    createdAt: Date;
    isMine: boolean;
    waveform?: number[];
    senderAvatar?: string | null;
    status?: string;
    className?: string;
}

// Singleton global audio instance
let globalAudio: HTMLAudioElement | null = null;

const VoiceMessageBubble: React.FC<VoiceMessageBubbleProps> = ({
    messageId,
    audioUrl,
    duration: durationMs,
    createdAt,
    isMine = false,
    waveform = [],
    senderAvatar,
    status,
    className
}) => {
    const { 
        activeAudioId, isPlaying, currentTime, playbackRate,
        setActiveAudio, setPlaying, setCurrentTime, setPlaybackRate 
    } = useVoicePlaybackStore();

    const isActive = activeAudioId === messageId;
    const [localTime, setLocalTime] = useState(0);
    const [realAudioDuration, setRealAudioDuration] = useState(durationMs ? durationMs / 1000 : 0);

    // Use default waveform if none provided, memoized to prevent random jumping on re-renders
    const displayWaveform = React.useMemo(() => {
        return (waveform && waveform.length) ? waveform : Array(40).fill(25).map(v => v + Math.random() * 40);
    }, [messageId]); // Depend on messageId instead of waveform to ensure true stability

    const handlePlayPause = useCallback(() => {
        if (!globalAudio) {
            globalAudio = new Audio();
        }

        if (isActive) {
            if (isPlaying) {
                globalAudio.pause();
                setPlaying(false);
            } else {
                globalAudio.play()?.catch((err: any) => {
                    console.log("Global audio playback interrupted:", err);
                });
                setPlaying(true);
            }
        } else {
            // Swapping to a new audio
            globalAudio.pause();
            globalAudio.src = audioUrl;
            globalAudio.playbackRate = playbackRate;
            
            // Extract duration if missing from legacy messages
            if (!realAudioDuration) {
                globalAudio.addEventListener('loadedmetadata', function onLoaded() {
                    if (globalAudio && globalAudio.duration !== Infinity && !isNaN(globalAudio.duration)) {
                        setRealAudioDuration(globalAudio.duration);
                        setActiveAudio(messageId, globalAudio.duration);
                    }
                    globalAudio?.removeEventListener('loadedmetadata', onLoaded);
                });
            }

            globalAudio.play()?.catch((err: any) => {
                console.log("Global audio playback interrupted:", err);
            });
            setActiveAudio(messageId, realAudioDuration || 0.1); // Avoid 0 or NaN
            setPlaying(true);
        }
    }, [isActive, isPlaying, audioUrl, setActiveAudio, setPlaying, realAudioDuration, messageId, playbackRate]);

    // Track global audio updates
    useEffect(() => {
        if (!isActive || !globalAudio) return;

        const updateTime = () => {
            setCurrentTime(globalAudio!.currentTime);
            setLocalTime(globalAudio!.currentTime);
        };
        const handleEnded = () => {
            setPlaying(false);
            setCurrentTime(0);
            setLocalTime(0);
        };

        globalAudio.addEventListener('timeupdate', updateTime);
        globalAudio.addEventListener('ended', handleEnded);
        return () => {
            if (globalAudio) {
                globalAudio.removeEventListener('timeupdate', updateTime);
                globalAudio.removeEventListener('ended', handleEnded);
            }
        };
    }, [isActive, setCurrentTime, setPlaying]);

    // Handle speed cycling
    const handleSpeedToggle = () => {
        const speeds = [1, 1.5, 2];
        const nextSpeed = speeds[(speeds.indexOf(playbackRate) + 1) % speeds.length];
        setPlaybackRate(nextSpeed);
        if (globalAudio && isActive) {
            globalAudio.playbackRate = nextSpeed;
        }
    };

    const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const pct = (e.clientX - rect.left) / rect.width;
        const seekTo = pct * realAudioDuration;

        if (globalAudio && isActive) {
            globalAudio.currentTime = seekTo;
            setCurrentTime(seekTo);
            setLocalTime(seekTo);
        } else {
            // If dragging inactive, we just show locally but don't play yet
            setLocalTime(seekTo);
        }
    };

    const progress = isActive ? (currentTime / realAudioDuration) * 100 : (localTime / realAudioDuration) * 100;
    const displayTime = isActive ? currentTime : (localTime > 0 ? localTime : realAudioDuration);

    const formatTime = (s: number) => {
        const m = Math.floor(s / 60);
        const secs = Math.floor(s % 60);
        return `${m}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className={cn("flex items-end gap-2 group/vn", isMine ? "flex-row-reverse" : "flex-row")}>
            <div className={cn(
                "flex flex-col",
                isMine ? "items-end" : "items-start"
            )}>
                <div
                    className={cn(
                        "px-3 py-2.5 flex items-center gap-2.5 min-w-[240px] max-w-[320px] shadow-[0_2px_8px_rgba(0,0,0,0.06)] border transition-all duration-300",
                        className || "rounded-[22px]",
                        isMine
                            ? "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800"
                            : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800"
                    )}
                >
                    {/* Play / Pause Button */}
                    <button
                        onClick={handlePlayPause}
                        className={cn(
                            "shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90",
                            isMine ? "bg-blue-500 text-white shadow-blue-500/20 shadow-lg" : "bg-blue-500 text-white shadow-blue-500/20 shadow-lg"
                        )}
                    >
                        {isActive && isPlaying
                            ? <Pause size={18} fill="currentColor" />
                            : <Play size={18} fill="currentColor" className="ml-1" />
                        }
                    </button>

                    {/* Waveform Scrubber */}
                    <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                        <div 
                            className="flex items-center h-8 gap-[2px] w-full cursor-pointer group/wave"
                            onClick={handleSeek}
                        >
                            {displayWaveform.map((h, i) => {
                                const barPct = (i / displayWaveform.length) * 100;
                                const isPlayed = barPct <= progress;
                                return (
                                    <div
                                        key={i}
                                        className={cn(
                                            "flex-1 min-w-[2px] rounded-full transition-colors duration-200",
                                            isPlayed ? "bg-blue-500" : "bg-slate-200 dark:bg-slate-700"
                                        )}
                                        style={{ height: `${h}%` }}
                                    />
                                );
                            })}
                        </div>

                        {/* Metadata row */}
                        <div className="flex items-center justify-between px-1">
                            <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                                {formatTime(displayTime)}
                            </span>
                            
                            <div className="flex items-center gap-2">
                                {(isActive || isPlaying) && (
                                    <button 
                                        onClick={handleSpeedToggle}
                                        className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold px-1.5 py-0.5 rounded-full hover:bg-slate-200 transition-colors"
                                    >
                                        {playbackRate}x
                                    </button>
                                )}
                                <div className="flex items-center gap-1">
                                    <span className="text-[10px] text-slate-300 font-medium">
                                        {format(new Date(createdAt), 'h:mm a')}
                                    </span>
                                    {isMine ? (
                                        <div className={cn(
                                            "transition-colors",
                                            (waveform as any)?.isPlayed || status === 'played' ? "text-[#34B7F1]" : "text-slate-300"
                                        )}>
                                            <Mic size={12} fill="currentColor" className="opacity-70" />
                                        </div>
                                    ) : (
                                        <Mic size={12} className={cn(
                                            "transition-colors",
                                            status === 'played' ? "text-[#34B7F1]" : "text-slate-400"
                                        )} />
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VoiceMessageBubble;
