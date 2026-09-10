'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Play, Pause, Scissors, Check, Volume2, VolumeX, Clock } from 'lucide-react';
import * as Slider from '@radix-ui/react-slider';

interface VideoTrimmerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (allTrims: { startTime: number; endTime: number; isMuted: boolean }[]) => void;
    videoUrls: string[];
    maxDuration: number;
    initialMuted?: boolean;
    onMuteStateChange?: (muted: boolean) => void;
}

export default function VideoTrimmerModal({
    isOpen, onClose, onConfirm, videoUrls, maxDuration, initialMuted = false, onMuteStateChange
}: VideoTrimmerModalProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [aspectRatio, setAspectRatio] = useState<number>(9/16);
    const videoRef = useRef<HTMLVideoElement>(null);

    // Track trims for all videos
    const [trimsState, setTrimsState] = useState<Record<number, { startTime: number; endTime: number; isMuted: boolean }>>({});

    // Current video state
    const [isInbuiltAudioMuted, setIsInbuiltAudioMuted] = useState(initialMuted);
    const [trimRange, setTrimRange] = useState<[number, number]>([0, maxDuration]);
    
    const startTime = trimRange[0];
    const endTime = trimRange[1];

    // Sync current video state when index changes
    useEffect(() => {
        if (trimsState[currentIndex]) {
            const t = trimsState[currentIndex];
            setTrimRange([t.startTime, t.endTime]);
            setIsInbuiltAudioMuted(t.isMuted);
            if (videoRef.current) {
                videoRef.current.muted = t.isMuted;
            }
        } else {
            setTrimRange([0, maxDuration]);
            setIsInbuiltAudioMuted(initialMuted);
            if (videoRef.current) {
                videoRef.current.muted = initialMuted;
            }
        }
        setIsPlaying(false);
        if (videoRef.current) {
            videoRef.current.currentTime = trimsState[currentIndex]?.startTime || 0;
        }
    }, [currentIndex, maxDuration, initialMuted]);

    // Save current state to trimsState before changing index or confirming
    const saveCurrentState = useCallback(() => {
        setTrimsState(prev => ({
            ...prev,
            [currentIndex]: { startTime, endTime, isMuted: isInbuiltAudioMuted }
        }));
    }, [currentIndex, startTime, endTime, isInbuiltAudioMuted]);
    const trimDuration = endTime - startTime;

    useEffect(() => {
        if (isOpen && videoRef.current) {
            videoRef.current.currentTime = trimsState[currentIndex]?.startTime || 0;
            videoRef.current.play().then(() => {
                setIsPlaying(true);
            }).catch(() => {
                setIsPlaying(false);
            });
        }
    }, [isOpen, videoUrls, currentIndex]);

    const handleLoadedMetadata = () => {
        if (videoRef.current) {
            const vidDur = videoRef.current.duration;
            const width = videoRef.current.videoWidth;
            const height = videoRef.current.videoHeight;
            
            if (width && height) {
                setAspectRatio(width / height);
            }
            
            setDuration(vidDur);
            
            // Only set default trim if one doesn't exist for this index
            if (!trimsState[currentIndex]) {
                setTrimRange([0, Math.min(maxDuration, vidDur)]);
            }
        }
    };

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            const time = videoRef.current.currentTime;
            setCurrentTime(time);
            
            // Auto-loop within trim range
            if (time >= endTime - 0.1) {
                videoRef.current.currentTime = startTime;
                videoRef.current.play().catch(() => {});
            }
        }
    };

    const togglePlay = () => {
        if (!videoRef.current) return;
        if (isPlaying) {
            videoRef.current.pause();
            setIsPlaying(false);
        } else {
            if (videoRef.current.currentTime >= endTime) {
                videoRef.current.currentTime = startTime;
            }
            videoRef.current.play().catch(() => {});
            setIsPlaying(true);
        }
    };

    const toggleMute = () => {
        const newMuted = !isInbuiltAudioMuted;
        setIsInbuiltAudioMuted(newMuted);
        if (videoRef.current) {
            videoRef.current.muted = newMuted;
        }
        onMuteStateChange?.(newMuted);
    };

    const handleConfirm = () => {
        // Save current one last time
        const finalTrimsMap = {
            ...trimsState,
            [currentIndex]: { startTime, endTime, isMuted: isInbuiltAudioMuted }
        };

        // Convert map to array in order of videoUrls
        const results = videoUrls.map((_, i) => {
            return finalTrimsMap[i] || { startTime: 0, endTime: maxDuration, isMuted: initialMuted };
        });

        onConfirm(results);
    };

    const handleNext = () => {
        saveCurrentState();
        if (currentIndex < videoUrls.length - 1) {
            setCurrentIndex(currentIndex + 1);
        }
    };

    const handlePrev = () => {
        saveCurrentState();
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            >
                <motion.div 
                    initial={{ scale: 0.95, opacity: 0, y: 15 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0, y: 15 }}
                    className="w-full max-w-md bg-neutral-950 border border-neutral-800/80 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
                >
                    {/* Header */}
                    <div className="px-5 py-4 border-b border-neutral-800/50 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <Scissors size={16} className="text-neutral-400" />
                            <div>
                                <h3 className="text-sm font-semibold text-white tracking-tight">Trim Video</h3>
                                <p className="text-[10px] text-neutral-500">Select up to {maxDuration} seconds</p>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-1.5 hover:bg-white/5 rounded-full text-neutral-500 hover:text-white transition-colors cursor-pointer">
                            <X size={16} />
                        </button>
                    </div>

                    {/* Preview Area */}
                    <div className="px-5 pt-4 flex-1 flex flex-col justify-center items-center">
                        <div 
                            className="relative max-h-[35vh] bg-black border border-neutral-800/40 rounded-xl overflow-hidden group shadow-lg"
                            style={{ 
                                aspectRatio: `${aspectRatio}`,
                                width: aspectRatio > 1 ? '100%' : 'auto',
                                height: aspectRatio > 1 ? 'auto' : '35vh'
                            }}
                        >
                            <video 
                                ref={videoRef}
                                src={videoUrls[currentIndex]}
                                onLoadedMetadata={handleLoadedMetadata}
                                onTimeUpdate={handleTimeUpdate}
                                className="w-full h-full object-contain"
                                muted={isInbuiltAudioMuted}
                                playsInline
                            />
                            
                            {/* Play/Pause Overlay */}
                            <div 
                                className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer animate-duration-150"
                                onClick={togglePlay}
                            >
                                <div className="w-11 h-11 rounded-full bg-black/55 backdrop-blur-md flex items-center justify-center text-white border border-white/10 hover:scale-105 active:scale-95 transition-all shadow-md">
                                    {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
                                </div>
                            </div>

                            {/* Mute Toggle */}
                            <button 
                                onClick={toggleMute}
                                className="absolute bottom-3 right-3 p-2 rounded-full bg-black/60 backdrop-blur-md text-white border border-white/10 hover:bg-black/80 transition-all cursor-pointer z-20"
                            >
                                {isInbuiltAudioMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                            </button>
                        </div>
                    </div>

                    {/* Trimmer UI */}
                    <div className="p-5 space-y-4 bg-neutral-900/20 border-t border-neutral-900 mt-2">
                        <div className="space-y-2.5">
                            <div className="flex justify-between items-end">
                                <div className="flex flex-col gap-0.5">
                                    <span className="text-[9px] font-bold uppercase tracking-[0.25em] text-neutral-500">Duration</span>
                                    <span className="text-xl font-black text-white tabular-nums">
                                        {trimDuration.toFixed(1)}s
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 bg-neutral-900/60 px-3 py-1.5 rounded-lg border border-neutral-800/80">
                                    <Clock size={12} className="text-sky-400" />
                                    <span className="text-[10px] font-bold text-neutral-300 tabular-nums">
                                        {startTime.toFixed(1)}s — {endTime.toFixed(1)}s
                                    </span>
                                </div>
                            </div>
                            
                            <div className="relative h-14 bg-neutral-900 border border-neutral-800/50 rounded-xl overflow-hidden group">
                                {/* Visual Frames Placeholder / Waveform */}
                                <div className="absolute inset-x-2 inset-y-2 flex gap-1 opacity-20">
                                    {Array.from({ length: 15 }).map((_, i) => (
                                        <div key={i} className="flex-1 bg-white/20 rounded-xs" />
                                    ))}
                                </div>

                                {/* Current Playhead */}
                                <motion.div 
                                    className="absolute top-0 bottom-0 w-0.5 bg-white z-10 shadow-[0_0_4px_rgba(255,255,255,0.4)]"
                                    animate={{ left: `${(currentTime / Math.max(0.1, duration)) * 100}%` }}
                                    transition={{ duration: 0, ease: 'linear' }}
                                />

                                {/* Draggable Slider for Trim Range */}
                                <Slider.Root
                                    className="absolute inset-0 z-20 flex items-center px-0"
                                    value={[startTime, endTime]}
                                    max={duration || 100}
                                    minStepsBetweenThumbs={1}
                                    step={0.1}
                                    onValueChange={(vals) => {
                                        const [newStart, newEnd] = vals as [number, number];
                                        const newDur = newEnd - newStart;
                                        
                                        if (newDur > maxDuration) {
                                            if (newEnd !== endTime) {
                                                setTrimRange([Math.max(0, newEnd - maxDuration), newEnd]);
                                            } else {
                                                setTrimRange([newStart, Math.min(duration, newStart + maxDuration)]);
                                            }
                                        } else if (newDur < 1) {
                                            if (newEnd !== endTime) {
                                                setTrimRange([Math.max(0, newEnd - 1), newEnd]);
                                            } else {
                                                setTrimRange([newStart, Math.min(duration, newStart + 1)]);
                                            }
                                        } else {
                                            setTrimRange([newStart, newEnd]);
                                        }

                                        if (videoRef.current) {
                                            if (newStart !== startTime) {
                                                videoRef.current.currentTime = newStart;
                                            }
                                        }
                                    }}
                                >
                                    <Slider.Track className="relative grow h-full cursor-pointer">
                                        <Slider.Range className="absolute h-full bg-sky-500/10 border-x-2 border-sky-400" style={{
                                            left: `${(startTime / Math.max(0.1, duration)) * 100}%`,
                                            width: `${(trimDuration / Math.max(0.1, duration)) * 100}%`
                                        }} />
                                    </Slider.Track>
                                    <Slider.Thumb className="block w-1 h-full bg-sky-400 shadow-md cursor-ew-resize focus:outline-none z-30" />
                                    <Slider.Thumb className="block w-1 h-full bg-sky-400 shadow-md cursor-ew-resize focus:outline-none z-30" />
                                </Slider.Root>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-3">
                            {videoUrls.length > 1 && currentIndex > 0 ? (
                                <button 
                                    onClick={handlePrev}
                                    className="flex-1 h-10 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer border border-neutral-800/80 active:scale-98"
                                >
                                    Back
                                </button>
                            ) : (
                                <button 
                                    onClick={onClose}
                                    className="flex-1 h-10 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer border border-neutral-800/80 active:scale-98"
                                >
                                    Cancel
                                </button>
                            )}

                            {videoUrls.length > 1 && currentIndex < videoUrls.length - 1 ? (
                                <button 
                                    onClick={handleNext}
                                    className="flex-[2] h-10 bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer shadow-md shadow-sky-500/10 active:scale-98 flex items-center justify-center gap-1.5"
                                >
                                    <Check size={14} />
                                    Next
                                </button>
                            ) : (
                                <button 
                                    onClick={handleConfirm}
                                    className="flex-[2] h-10 bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer shadow-md shadow-sky-500/10 active:scale-98 flex items-center justify-center gap-1.5"
                                >
                                    <Check size={14} />
                                    {videoUrls.length > 1 ? 'Apply All' : 'Apply Trim'}
                                </button>
                            )}
                        </div>

                        {/* Thumbnail Strip for Multi-video */}
                        {videoUrls.length > 1 && (
                            <div className="pt-3 border-t border-neutral-850">
                                <p className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2">Your Videos ({videoUrls.length})</p>
                                <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                                    {videoUrls.map((url, i) => (
                                        <button
                                            key={i}
                                            onClick={() => {
                                                saveCurrentState();
                                                setCurrentIndex(i);
                                            }}
                                            className={`relative flex-shrink-0 w-16 aspect-video rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                                                currentIndex === i ? 'border-sky-500 scale-105 shadow-md shadow-sky-500/20' : 'border-transparent opacity-40 hover:opacity-80'
                                            }`}
                                        >
                                            <video src={url} className="w-full h-full object-cover" />
                                            {trimsState[i] && (
                                                <div className="absolute top-1 right-1 bg-green-500 rounded-full p-0.5">
                                                    <Check size={6} className="text-white" />
                                                </div>
                                            )}
                                            <div className="absolute inset-0 bg-black/10" />
                                            <div className="absolute bottom-1 left-1 bg-black/70 rounded px-1 py-0.5">
                                                <p className="text-[7px] text-white font-bold">V{i+1}</p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
