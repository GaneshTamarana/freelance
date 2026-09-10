"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { format } from 'date-fns';

interface VoiceMessageBubbleProps {
    audioUrl: string;
    duration: number; // In milliseconds
    createdAt: Date;
    isMine: boolean;
}

const VoiceMessageBubble: React.FC<VoiceMessageBubbleProps> = ({
    audioUrl,
    duration,
    createdAt,
    isMine = false,
}) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    const formatTime = (ms: number) => {
        const seconds = Math.floor(ms / 1000);
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handlePlayPause = () => {
        if (!audioRef.current) return;

        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play()?.catch((err: any) => {
                console.log("Audio playback interrupted:", err);
            });
        }
        setIsPlaying(!isPlaying);
    };

    const onTimeUpdate = () => {
        if (!audioRef.current) return;
        setCurrentTime(audioRef.current.currentTime * 1000);
        setProgress((audioRef.current.currentTime * 1000 / duration) * 100);
    };

    const onEnded = () => {
        setIsPlaying(false);
        setProgress(0);
        setCurrentTime(0);
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!audioRef.current) return;
        const seekTime = (parseFloat(e.target.value) / 100) * (duration / 1000);
        audioRef.current.currentTime = seekTime;
        setProgress(parseFloat(e.target.value));
    };

    return (
        <div className={`flex flex-col max-w-[280px] sm:max-w-xs ${isMine ? 'items-end' : 'items-start'}`}>
            <div
                className={`px-4 py-3 rounded-2xl shadow-sm flex items-center gap-3 w-full border ${isMine
                    ? 'bg-blue-600 text-white border-blue-500'
                    : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-100 dark:border-slate-700'}`}
            >
                <button
                    onClick={handlePlayPause}
                    className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all ${isMine
                        ? 'bg-white/20 hover:bg-white/30 text-white'
                        : 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-500/20'}`}
                >
                    {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
                </button>

                <div className="flex-1 flex flex-col gap-1.5 overflow-hidden">
                    <div className="flex items-center gap-1 h-6">
                        {/* Waveform representation */}
                        <div className="flex-1 flex items-end gap-0.5 h-full pt-1">
                            {[...Array(16)].map((_, i) => (
                                <div
                                    key={i}
                                    className={`flex-1 rounded-full transition-all duration-300 ${isMine ? 'bg-white/40' : 'bg-slate-200 dark:bg-slate-700'}`}
                                    style={{
                                        height: `${Math.max(20, Math.sin(i * 1.5 + (isPlaying ? progress : 0) * 0.1) * 60 + 40)}%`,
                                        opacity: (i / 16) * 100 < progress ? 1 : 0.5,
                                        backgroundColor: (i / 16) * 100 < progress ? (isMine ? 'white' : '#2563eb') : undefined
                                    }}
                                />
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-medium ${isMine ? 'text-white/70' : 'text-slate-500'}`}>
                            {isPlaying ? formatTime(currentTime) : formatTime(duration)}
                        </span>
                    </div>

                    <audio
                        ref={audioRef}
                        src={audioUrl}
                        onTimeUpdate={onTimeUpdate}
                        onEnded={onEnded}
                        muted={isMuted}
                        preload="metadata"
                        className="hidden"
                    />
                </div>

                <button
                    onClick={() => setIsMuted(!isMuted)}
                    className={`shrink-0 p-1.5 rounded-lg opacity-60 hover:opacity-100 transition-opacity ${isMine ? 'hover:bg-white/10' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                >
                    {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                </button>
            </div>

            <span className="text-[10px] text-slate-400 mt-1 mx-1 px-1">
                {format(new Date(createdAt), 'h:mm a')}
            </span>
        </div>
    );
};

export default VoiceMessageBubble;
