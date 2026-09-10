"use client";

import React from "react";
import { Pencil, Eraser, Sparkles, Undo, Trash2, X, Send, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { COLORS, WIDTHS } from "./DoodleTypes";

interface DoodleToolbarProps {
    tool: "pen" | "eraser";
    setTool: (tool: "pen" | "eraser") => void;
    color: string;
    setColor: (color: string) => void;
    brushWidth: number;
    setBrushWidth: (width: number) => void;
    glowEnabled: boolean;
    setGlowEnabled: (enabled: boolean) => void;
    handleUndo: () => void;
    handleClear: () => void;
    onClose?: () => void;
    onSend?: () => void;
    isUploading?: boolean;
    isMe?: boolean;
    isOverlay?: boolean;
    myCount: number;
    strokeCount: number;
    maxStrokes: number;
}

export const DoodleToolbar = ({
    tool, setTool,
    color, setColor,
    brushWidth, setBrushWidth,
    glowEnabled, setGlowEnabled,
    handleUndo, handleClear,
    onClose, onSend,
    isUploading, isMe, isOverlay,
    myCount, strokeCount, maxStrokes
}: DoodleToolbarProps) => {
    return (
        <div className="flex flex-col items-center gap-4">
            <div className={cn(
                "flex items-stretch gap-2 md:gap-3 p-2 md:p-3 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-2xl rounded-[24px] md:rounded-3xl shadow-[0_0_30px_rgba(59,130,246,0.2)] border border-white/10 text-white w-[96vw] max-w-[500px] md:w-auto md:max-w-none mx-auto ring-1 ring-blue-500/20 group/toolbar"
            )}>
                {/* Tools & Colors */}
                <div className="flex flex-col md:flex-row flex-1 items-center justify-center gap-2 md:gap-3">
                    <div className="flex items-center justify-between w-full md:w-auto">
                        <div className="flex items-center gap-1 bg-white/5 p-1 rounded-2xl shadow-inner shrink-0">
                            <button onClick={() => setTool("pen")} className={cn("p-2 rounded-xl transition-all cursor-pointer", tool === "pen" ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-md" : "hover:bg-white/10 text-slate-400")}><Pencil size={18} /></button>
                            <button onClick={() => setTool("eraser")} className={cn("p-2 rounded-xl transition-all cursor-pointer", tool === "eraser" ? "bg-gradient-to-br from-red-500 to-red-600 text-white shadow-md" : "hover:bg-white/10 text-slate-400")}><Eraser size={18} /></button>
                            <button onClick={() => setGlowEnabled(!glowEnabled)} className={cn("p-2 rounded-xl transition-all cursor-pointer", glowEnabled ? "bg-gradient-to-br from-yellow-400 to-orange-500 text-white shadow-md" : "hover:bg-white/10 text-slate-400")}><Sparkles size={18} /></button>
                        </div>
                        <div className="flex md:hidden items-center gap-1 shrink-0">
                            <button onClick={handleUndo} disabled={myCount === 0} className="p-2 rounded-xl hover:bg-white/10 text-slate-400 disabled:opacity-20 cursor-pointer"><Undo size={18} /></button>
                            <button onClick={handleClear} disabled={myCount === 0} className="p-2 rounded-xl hover:bg-red-500/20 text-red-400 disabled:opacity-20 cursor-pointer"><Trash2 size={18} /></button>
                        </div>
                    </div>

                    <div className="hidden md:block w-px h-8 bg-white/10" />

                    {/* Colors */}
                    <div className="flex flex-wrap gap-1.5 justify-center items-center w-full md:w-auto px-2">
                        {COLORS.map(c => (
                            <button 
                                key={c} 
                                onClick={() => { setColor(c); setTool("pen"); }} 
                                className={cn(
                                    "w-6 h-6 rounded-full border border-white/50 transition-all cursor-pointer shadow-sm", 
                                    color === c && tool === "pen" ? "scale-125 border-white shadow-[0_0_12px_rgba(255,255,255,0.3)] ring-2 ring-white/20" : "hover:scale-110"
                                )} 
                                style={{ backgroundColor: c, boxShadow: color === c && tool === "pen" ? `0 0 15px ${c}80` : undefined }} 
                            />
                        ))}
                    </div>
                    
                    {/* Desktop Undo/Clear */}
                    <div className="hidden md:flex items-center gap-1">
                        <div className="w-px h-8 bg-white/10 mx-2" />
                        <button onClick={handleUndo} disabled={myCount === 0} className="p-2 rounded-xl hover:bg-white/10 text-slate-400 disabled:opacity-20 cursor-pointer"><Undo size={18} /></button>
                        <button onClick={handleClear} disabled={myCount === 0} className="p-2 rounded-xl hover:bg-red-500/20 text-red-400 disabled:opacity-20 cursor-pointer"><Trash2 size={18} /></button>
                    </div>
                </div>

                {isOverlay && (
                    <>
                        <div className="w-px bg-white/10 my-1 md:my-0 shrink-0" />
                        <div className="flex flex-col gap-1.5 w-[90px] md:w-[110px] shrink-0 justify-center">
                            <button onClick={onClose} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl hover:bg-white/10 text-slate-300 transition-all cursor-pointer">
                                <X size={16} />
                                <span className="text-[12px] font-bold">Cancel</span>
                            </button>
                            {isMe && (
                                <button onClick={onSend} disabled={isUploading} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 hover:from-blue-400 hover:to-purple-400 rounded-xl text-white font-black text-[13px] shadow-[0_0_15px_rgba(99,102,241,0.4)] disabled:opacity-50 cursor-pointer">
                                    {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Send size={14} strokeWidth={3} />}
                                    <span>{isUploading ? "..." : "Send"}</span>
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
            {isOverlay && (
                <div className="flex justify-center">
                    <span className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em] bg-slate-100/50 backdrop-blur rounded-full px-4 py-1.5 border border-slate-200">
                        {strokeCount} / {maxStrokes} Strokes used
                    </span>
                </div>
            )}
        </div>
    );
};
