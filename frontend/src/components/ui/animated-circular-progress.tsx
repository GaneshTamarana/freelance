"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface AnimatedCircularProgressProps {
    value: number;
    max?: number;
    size?: number;
    strokeWidth?: number;
    gradientStart?: string;
    gradientEnd?: string;
    color?: string; // Fallback for single color if no gradient
    textColor?: string;
    textSize?: string;
    trackColor?: string;
    glowOpacity?: number;
    className?: string;
    showValue?: boolean;
}

export const AnimatedCircularProgress = ({
    value,
    max = 100,
    size = 100,
    strokeWidth = 10,
    gradientStart,
    gradientEnd,
    color = "#3b82f6",
    textColor = "text-foreground",
    textSize = "text-xl",
    trackColor,
    glowOpacity = 0,
    className,
    showValue = true,
}: AnimatedCircularProgressProps) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const progress = Math.min(Math.max(value, 0), max);
    const dashOffset = circumference - (progress / max) * circumference;

    const uniqueId = React.useId();
    const gradientId = `gradient-${uniqueId}`;

    return (
        <div
            className={cn("relative flex items-center justify-center", className)}
            style={{ width: size, height: size }}
        >
            {/* Background Circle */}
            {glowOpacity > 0 && (
                <div
                    className="absolute inset-0 rounded-full blur-xl"
                    style={{
                        backgroundColor: gradientStart || color,
                        opacity: glowOpacity,
                    }}
                />
            )}

            <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                className="transform -rotate-90"
            >
                <defs>
                    {gradientStart && gradientEnd ? (
                        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor={gradientStart} />
                            <stop offset="100%" stopColor={gradientEnd} />
                        </linearGradient>
                    ) : null}
                </defs>

                {/* Track */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={trackColor || "currentColor"}
                    strokeWidth={strokeWidth}
                    fill="transparent"
                    className={!trackColor ? "text-muted/20" : undefined}
                />

                {/* Progress */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={gradientStart && gradientEnd ? `url(#${gradientId})` : color}
                    strokeWidth={strokeWidth}
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                />
            </svg>

            {/* Text */}
            {showValue && (
                <div className={cn("absolute font-bold", textColor, textSize)}>
                    {Math.round(progress)}%
                </div>
            )}
        </div>
    );
};
