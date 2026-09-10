"use client";

import React, { useEffect, useCallback } from 'react';
import { Mic, ChevronLeft, Loader2, Pause, Play, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { cn } from "@/lib/utils";

interface VoiceRecorderProps {
    onSend: (blob: Blob, duration: number, waveform?: number[]) => void;
    isSending?: boolean;
    disabled?: boolean;
    onRecordingChange?: (isRecording: boolean) => void;
}

const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
    onSend,
    isSending = false,
    disabled = false,
    onRecordingChange,
}) => {
    const {
        isRecording,
        isPaused,
        duration,
        startRecording,
        stopRecording,
        pauseRecording,
        resumeRecording,
        cancelRecording,
    } = useVoiceRecorder({
        onStop: async (blob, finalDuration) => {
            if (finalDuration >= 500) {
                const waveform = await generateWaveform(blob);
                onSend(blob, finalDuration, waveform);
            }
            onRecordingChange?.(false);
        },
        maxDuration: 600000,
    });

    // Notify parent when recording state changes
    useEffect(() => {
        onRecordingChange?.(isRecording);
    }, [isRecording]);

    const generateWaveform = async (blob: Blob): Promise<number[]> => {
        try {
            const arrayBuffer = await blob.arrayBuffer();
            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
            const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
            const rawData = audioBuffer.getChannelData(0);
            const samples = 40;
            const blockSize = Math.floor(rawData.length / samples);
            const filteredData: number[] = [];
            for (let i = 0; i < samples; i++) {
                let sum = 0;
                for (let j = 0; j < blockSize; j++) sum += Math.abs(rawData[blockSize * i + j]);
                filteredData.push(sum / blockSize);
            }
            const max = Math.max(...filteredData, 0.001);
            return filteredData.map(n => Math.max(15, Math.round((n / max) * 85)));
        } catch {
            return Array(40).fill(30);
        }
    };

    const formatTime = (ms: number) => {
        const s = Math.floor(ms / 1000);
        const m = Math.floor(s / 60);
        return `${m}:${(s % 60).toString().padStart(2, '0')}`;
    };

    const handleMicClick = useCallback(() => {
        if (disabled || isSending) return;
        if (!isRecording) {
            startRecording();
        } else {
            if (isPaused) {
                resumeRecording();
            } else {
                pauseRecording();
            }
        }
    }, [disabled, isSending, isRecording, isPaused, startRecording, resumeRecording, pauseRecording]);

    const handleCancel = useCallback(() => {
        cancelRecording();
        onRecordingChange?.(false);
    }, [cancelRecording, onRecordingChange]);

    return (
        <div className="flex items-center gap-1 shrink-0">

            {/* Recording indicator — slides in when recording starts */}
            <AnimatePresence>
                {isRecording && (
                    <motion.div
                        key="rec"
                        initial={{ opacity: 0, maxWidth: 0 }}
                        animate={{ opacity: 1, maxWidth: 260 }}
                        exit={{ opacity: 0, maxWidth: 0 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="flex items-center gap-2 overflow-hidden"
                    >
                        {/* ● red dot + timer */}
                        <div className="flex items-center gap-2 shrink-0">
                            <motion.div
                                animate={{ opacity: [1, 0.15, 1] }}
                                transition={{ repeat: Infinity, duration: 1.0 }}
                                className="w-3 h-3 rounded-full bg-red-500"
                            />
                            <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200 text-[15px] md:text-[16px] min-w-[40px]">
                                {formatTime(duration)}
                            </span>
                        </div>

                        {/* ‹ Slide to cancel */}
                        <button
                            onClick={handleCancel}
                            className="flex items-center gap-1 text-slate-400 hover:text-red-400 transition-colors cursor-pointer whitespace-nowrap shrink-0 ml-1"
                        >
                            <ChevronLeft size={18} strokeWidth={2.5} />
                            <span className="text-[14px] md:text-[15px] font-medium">Slide to cancel</span>
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Mic / Pause button — always visible */}
            <motion.button
                onClick={handleMicClick}
                disabled={isSending || disabled}
                whileTap={{ scale: 0.88 }}
                animate={isRecording && !isPaused ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                transition={isRecording && !isPaused
                    ? { repeat: Infinity, duration: 1.6, ease: 'easeInOut' }
                    : { duration: 0.15 }
                }
                className={cn(
                    "p-2 md:p-2.5 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer",
                    isRecording
                        ? "text-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20",
                    "disabled:opacity-40 disabled:cursor-not-allowed"
                )}
                title={isRecording ? (isPaused ? "Resume recording" : "Pause recording") : "Record voice message"}
            >
                {isSending
                    ? <Loader2 size={24} className="animate-spin" />
                    : isRecording
                        ? (isPaused ? <Play size={24} strokeWidth={2} className="ml-0.5" /> : <Pause size={24} strokeWidth={2} />)
                        : <Mic size={24} strokeWidth={2} />
                }
            </motion.button>

            {/* Send button (only visible when recording) */}
            <AnimatePresence>
                {isRecording && (
                    <motion.button
                        key="send-btn"
                        initial={{ opacity: 0, scale: 0.5, marginLeft: 0 }}
                        animate={{ opacity: 1, scale: 1, marginLeft: 4 }}
                        exit={{ opacity: 0, scale: 0.5, marginLeft: 0 }}
                        transition={{ duration: 0.2 }}
                        onClick={() => stopRecording()}
                        disabled={isSending || duration < 500}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className={cn(
                            "w-10 h-10 md:w-[44px] md:h-[44px]",
                            "flex items-center justify-center shrink-0 bg-linear-to-r from-blue-600 to-indigo-600 text-white rounded-full hover:shadow-lg hover:shadow-blue-200/50 disabled:opacity-40 disabled:hover:shadow-none disabled:cursor-not-allowed transition-all cursor-pointer overflow-hidden"
                        )}
                        title="Send voice message"
                    >
                        <Send size={18} className="md:w-[20px] md:h-[20px]" strokeWidth={2.2} />
                    </motion.button>
                )}
            </AnimatePresence>
        </div>
    );
};

export default VoiceRecorder;
