"use client";

import { CornerUpLeft, Copy, Forward, Pin, Trash2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { createPortal } from "react-dom";

// ─── Standalone PinDurationModal (export so MessageItem can render it outside AnimatePresence) ───
export function PinDurationModal({
    open,
    onClose,
    selectedDuration,
    onSelectDuration,
    onConfirm,
}: {
    open: boolean;
    onClose: () => void;
    selectedDuration: '24h' | '7d' | '30d';
    onSelectDuration: (d: '24h' | '7d' | '30d') => void;
    onConfirm: () => void;
}) {
    if (!open || typeof document === 'undefined') return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4"
            onClick={onClose}
        >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" />

            {/* Modal Card */}
            <div
                className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm px-6 py-6 flex flex-col gap-5"
                onClick={(e) => e.stopPropagation()}
            >
                <div>
                    <h3 className="text-[17px] font-semibold text-neutral-900 mb-1">Choose how long your pin lasts</h3>
                    <p className="text-[13px] text-neutral-500">You can unpin at any time.</p>
                </div>

                <div className="flex flex-col gap-3">
                    {([
                        { value: '24h', label: '24 hours' },
                        { value: '7d', label: '7 days' },
                        { value: '30d', label: '30 days' },
                    ] as { value: '24h' | '7d' | '30d'; label: string }[]).map(({ value, label }) => (
                        <label
                            key={value}
                            className="flex items-center gap-3 cursor-pointer"
                            onClick={() => onSelectDuration(value)}
                        >
                            <div className={cn(
                                "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                                selectedDuration === value
                                    ? "border-[#0066ff] bg-[#0066ff]"
                                    : "border-slate-300"
                            )}>
                                {selectedDuration === value && (
                                    <div className="w-2 h-2 rounded-full bg-white" />
                                )}
                            </div>
                            <span className="text-[15px] text-neutral-800">{label}</span>
                        </label>
                    ))}
                </div>

                <div className="flex items-center justify-end gap-4 pt-1">
                    <button
                        onClick={onClose}
                        className="text-[15px] font-semibold text-[#0066ff] hover:text-blue-700 transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        className="px-5 py-2 rounded-full bg-[#0066ff] hover:bg-blue-700 text-white text-[15px] font-semibold transition-colors cursor-pointer shadow-sm"
                    >
                        Pin
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}

// ─── MessageActionMenu (no pin modal here — rendered by MessageItem outside AnimatePresence) ───
interface MessageActionMenuProps {
    onReply: () => void;
    onCopy?: () => void;
    onForward: () => void;
    onPin: () => void;
    isPinned: boolean;
    onStar?: () => void;
    isStarred?: boolean;
    onSelectMode?: () => void;
    onDelete: () => void;
    onClose: () => void;
    onReact?: (emoji: string) => void;
    userReactions?: string[];
    onShowEmojiPicker?: () => void;
}

export default function MessageActionMenu({
    onReply,
    onCopy,
    onForward,
    onPin,
    isPinned,
    onStar,
    isStarred = false,
    onSelectMode,
    onDelete,
    onClose,
    onReact,
    userReactions = [],
    onShowEmojiPicker,
}: MessageActionMenuProps) {
    return (
        <div className="flex flex-col items-stretch select-none font-sans scale-95 origin-top-left" onClick={(e) => e.stopPropagation()}>
            {/* 1. Quick Reaction Bar */}
            {onReact && (
                <div className="flex items-center justify-between bg-white dark:bg-slate-900 rounded-[20px] shadow-[0_4px_12px_rgba(0,0,0,0.08)] border border-slate-100 dark:border-slate-800/80 p-1 mb-2 w-[280px] mx-auto">
                    {(['👍', '❤️', '😂', '😮', '😢', '🙏'] as const).map((emoji) => {
                        const isReacted = userReactions.includes(emoji);
                        return (
                            <button
                                key={emoji}
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onReact(emoji);
                                    onClose();
                                }}
                                className={cn(
                                    "w-9 h-9 flex items-center justify-center rounded-full text-[22px]",
                                    "transition-all duration-200 ease-out cursor-pointer hover:scale-110 hover:-translate-y-0.5 active:scale-95",
                                    isReacted ? "bg-blue-50 dark:bg-blue-900/40 ring-1 ring-blue-400/50" : ""
                                )}
                            >
                                {emoji}
                            </button>
                        );
                    })}
                    <button
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onShowEmojiPicker?.();
                        }}
                        className="w-9 h-9 flex items-center justify-center rounded-full text-[20px] text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all font-light cursor-pointer"
                    >
                        +
                    </button>
                </div>
            )}

            {/* 2. Main Context Menu */}
            <div className="flex flex-col bg-white dark:bg-slate-900 rounded-[24px] shadow-[0_10px_30px_rgba(0,0,0,0.12)] border border-neutral-100 dark:border-slate-800/80 overflow-hidden w-[280px] pb-2">

                {/* Drag Handle Indicator */}
                <div className="w-full flex justify-center pt-2.5 pb-1">
                    <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700" />
                </div>

                {/* Reply */}
                <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); onReply(); onClose(); }}
                    className="flex items-center gap-4 px-4 py-2 hover:bg-neutral-50 dark:hover:bg-slate-800/50 transition-colors w-full text-left cursor-pointer"
                >
                    <div className="w-8 h-8 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400">
                        <CornerUpLeft size={16} className="stroke-[2]" />
                    </div>
                    <span className="text-[15px] font-medium text-neutral-800 dark:text-slate-200">Reply</span>
                </button>

                {/* Copy */}
                {onCopy && (
                    <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onCopy(); onClose(); }}
                        className="flex items-center gap-4 px-4 py-2 hover:bg-neutral-50 dark:hover:bg-slate-800/50 transition-colors w-full text-left cursor-pointer"
                    >
                        <div className="w-8 h-8 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400">
                            <Copy size={16} className="stroke-[2]" />
                        </div>
                        <span className="text-[15px] font-medium text-neutral-800 dark:text-slate-200">Copy</span>
                    </button>
                )}

                {/* Forward */}
                <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); onForward(); onClose(); }}
                    className="flex items-center gap-4 px-4 py-2 hover:bg-neutral-50 dark:hover:bg-slate-800/50 transition-colors w-full text-left cursor-pointer"
                >
                    <div className="w-8 h-8 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400">
                        <Forward size={16} className="stroke-[2]" />
                    </div>
                    <span className="text-[15px] font-medium text-neutral-800 dark:text-slate-200">Forward</span>
                </button>

                {/* Divider */}
                <div className="h-[1px] bg-neutral-100 dark:bg-slate-800/80 mx-4 my-1" />

                {/* Pin — does NOT call onClose so menu stays until modal opens */}
                <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); onPin(); }}
                    className="flex items-center gap-4 px-4 py-2 hover:bg-neutral-50 dark:hover:bg-slate-800/50 transition-colors w-full text-left cursor-pointer"
                >
                    <div className="w-8 h-8 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400">
                        <Pin size={16} className="stroke-[2]" />
                    </div>
                    <span className="text-[15px] font-medium text-neutral-800 dark:text-slate-200">{isPinned ? "Unpin" : "Pin"}</span>
                </button>

                {/* Select */}
                {onSelectMode && (
                    <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onSelectMode(); onClose(); }}
                        className="flex items-center gap-4 px-4 py-2 hover:bg-neutral-50 dark:hover:bg-slate-800/50 transition-colors w-full text-left cursor-pointer"
                    >
                        <div className="w-8 h-8 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400">
                            <CheckCircle2 size={16} className="stroke-[2]" />
                        </div>
                        <span className="text-[15px] font-medium text-neutral-800 dark:text-slate-200">Select</span>
                        <div className="w-5 h-5 rounded-[6px] border-[1.5px] border-slate-300 dark:border-slate-500 ml-auto" />
                    </button>
                )}

                {/* Delete */}
                <div className="mt-1">
                    <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(); onClose(); }}
                        className="flex items-center gap-4 px-4 py-2 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors w-full text-left cursor-pointer group"
                    >
                        <div className="w-8 h-8 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400 group-hover:text-rose-500 transition-colors">
                            <Trash2 size={16} className="stroke-[2]" />
                        </div>
                        <span className="text-[15px] font-medium text-neutral-800 dark:text-slate-200 group-hover:text-rose-600 transition-colors">Delete</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
