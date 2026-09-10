"use client";

import React from "react";
import { Pencil } from "lucide-react";
import { CANVAS_W, CANVAS_H } from "./DoodleTypes";

interface DoodleCursorProps {
    x: number;
    y: number;
    name: string;
    color: string;
    isEraser: boolean;
}

export const DoodleCursor = ({ x, y, name, color, isEraser }: DoodleCursorProps) => (
    <div 
        className="absolute pointer-events-none z-[40] transition-all duration-75"
        style={{ left: `${(x / CANVAS_W) * 100}%`, top: `${(y / CANVAS_H) * 100}%` }}
    >
        <div className="relative">
            {isEraser ? (
                <div className="w-4 h-4 rounded-full border border-slate-400 bg-white/50 -translate-x-1/2 -translate-y-1/2 shadow-sm" />
            ) : (
                <Pencil size={14} className="-translate-x-1/2 -translate-y-1/2 drop-shadow-sm" style={{ color }} fill="currentColor" />
            )}
            <div 
                className="absolute left-3 top-0 px-1.5 py-0.5 rounded-full text-[9px] font-bold text-white whitespace-nowrap shadow-sm"
                style={{ backgroundColor: color }}
            >
                {name}
            </div>
        </div>
    </div>
);
