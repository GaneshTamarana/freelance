"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, X, Send, Trash2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';

interface VoiceRecorderProps {
    onSend: (blob: Blob, duration: number) => void;
    isSending?: boolean;
}

const VoiceRecorder: React.FC<VoiceRecorderProps> = ({ onSend, isSending = false }) => {
    const [isPressing, setIsPressing] = useState(false);
    const [cancelStatus, setCancelStatus] = useState(0); // 0 = default, 1 = partial cancel, 2 = canceled
    const [isCanceled, setIsCanceled] = useState(false);
    const [isTouched, setIsTouched] = useState(false);

    const startX = useRef(0);
    const cancelThreshold = -80; // Distance in pixels to cancel recording

    const {
        isRecording,
        duration,
        startRecording,
        stopRecording,
        cancelRecording
    } = useVoiceRecorder({
        onStop: (blob, finalDuration) => {
            if (!isCanceled && finalDuration >= 1000) {
                onSend(blob, finalDuration);
            }
            setIsCanceled(false);
            setIsPressing(false);
            setCancelStatus(0);
        },
        maxDuration: 120000 // 2 minutes
    });

    const handleStart = useCallback(async (e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault();
        startX.current = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
        setIsPressing(true);
        setIsTouched(true);
        setIsCanceled(false);
        startRecording();
    }, [startRecording]);

    const handleEnd = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault();
        if (!isRecording) return;

        if (cancelStatus >= 0.8) {
            cancelRecording();
            setIsCanceled(true);
        } else {
            stopRecording();
        }
    }, [isRecording, cancelStatus, cancelRecording, stopRecording]);

    const handleMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        if (!isPressing || !isRecording) return;

        const currentX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
        const diff = currentX - startX.current;

        if (diff < 0) {
            const percent = Math.min(Math.abs(diff) / Math.abs(cancelThreshold), 1);
            setCancelStatus(percent);
            if (percent >= 1) {
                setIsCanceled(true);
            }
        } else {
            setCancelStatus(0);
        }
    }, [isPressing, isRecording, cancelThreshold]);

    const formatTime = (ms: number) => {
        const seconds = Math.floor(ms / 1000);
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    useEffect(() => {
        if (isRecording) {
            window.addEventListener('mousemove', handleMove as any);
            window.addEventListener('mouseup', handleEnd as any);
            return () => {
                window.removeEventListener('mousemove', handleMove as any);
                window.removeEventListener('mouseup', handleEnd as any);
            };
        }
    }, [isRecording, handleMove, handleEnd]);

    return (
        <div className="relative flex items-center justify-center">
            {isRecording && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="absolute right-12 bottom-0 h-12 flex items-center bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-full py-2 px-6 shadow-xl z-20 min-w-[280px]"
                    style={{
                        boxShadow: `0 8px 32px rgba(0,0,0,${0.1 + cancelStatus * 0.1})`,
                        transform: `translateX(${Math.max(-40, cancelStatus * -40)}px)`
                    }}
                >
                    {/* Recording Dot */}
                    <motion.div
                        animate={{ opacity: [1, 0.4, 1] }}
                        transition={{ repeat: Infinity, duration: 1 }}
                        className="w-2.5 h-2.5 bg-red-500 rounded-full mr-3"
                    />

                    <span className="font-bold text-slate-800 dark:text-slate-100 tabular-nums min-w-[36px]">
                        {formatTime(duration)}
                    </span>

                    <div className="mx-6 h-1 w-24 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden relative">
                        <motion.div
                            className="absolute inset-y-0 left-0 bg-red-500 rounded-full"
                            animate={{
                                scaleX: isRecording ? [1, 1.1, 1] : 1,
                            }}
                            style={{ width: '100%', transformOrigin: 'left' }}
                            transition={{ repeat: Infinity, duration: 0.8 }}
                        />
                        <motion.div
                            className={`absolute inset-0 bg-white dark:bg-slate-800 transition-all duration-100`}
                            style={{ left: `${(1 - cancelStatus) * 100}%` }}
                        />
                    </div>

                    <span className={`text-slate-400 text-sm font-medium transition-opacity ${cancelStatus > 0.5 ? 'opacity-30' : 'opacity-100'}`}>
                        Slide left to cancel
                    </span>

                    <div className="ml-4 flex items-center">
                        {cancelStatus >= 1 ? (
                            <Trash2 size={18} className="text-red-500 animate-bounce" />
                        ) : (
                            <X size={18} className="text-slate-400 cursor-pointer hover:text-red-500" onClick={cancelRecording} />
                        )}
                    </div>
                </motion.div>
            )}

            <motion.button
                onMouseDown={handleStart}
                onTouchStart={handleStart}
                onTouchMove={handleMove}
                onTouchEnd={handleEnd}
                animate={{
                    scale: isPressing ? 1.4 : 1,
                    backgroundColor: isRecording ? '#ef4444' : isPressing ? '#f87171' : 'transparent',
                    color: isRecording || isPressing ? '#ffffff' : '#94a3b8'
                }}
                className={`p-2.5 rounded-full transition-colors relative z-30 flex items-center justify-center ${isRecording ? 'cursor-pointer' : 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                disabled={isSending}
            >
                {isSending ? (
                    <Loader2 className="animate-spin" size={24} />
                ) : (
                    <Mic size={24} strokeWidth={2} />
                )}
            </motion.button>
        </div>
    );
};

export default VoiceRecorder;
