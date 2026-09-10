"use client";

import React, { useState, useEffect, useRef } from "react";

interface TypingTextProps {
    text: string;
    speed?: number; // ms per char
    onComplete?: () => void;
    className?: string;
}

export function TypingText({ text, speed = 30, onComplete, className }: TypingTextProps) {
    const [displayedText, setDisplayedText] = useState("");
    const indexRef = useRef(0);
    const textRef = useRef(text); // Track text changes

    useEffect(() => {
        // Handle Streaming: If new text extends old text, don't reset
        if (text.startsWith(textRef.current) && text.length > textRef.current.length) {
            textRef.current = text;
            // No reset, interval continues and picks up new length
        }
        // Handle content replacement (new message or different text)
        else if (text !== textRef.current) {
            indexRef.current = 0;
            setDisplayedText("");
            textRef.current = text;
        }

        const intervalId = setInterval(() => {
            if (indexRef.current < text.length) {
                setDisplayedText((prev) => prev + text.charAt(indexRef.current));
                indexRef.current++;
            } else {
                // Determine completion only if we reached the end of target text
                if (indexRef.current === text.length) {
                    clearInterval(intervalId); // Stop timer but keep checking in next effects? 
                    // Actually, if we clear interval, and text grows later, we need to restart it?
                    // React Effect dependency on [text] handles restart of effect.
                    if (onComplete) onComplete();
                }
            }
        }, speed);

        return () => clearInterval(intervalId);
    }, [text, speed, onComplete]);

    return (
        <span className={className}>
            {displayedText}
            {indexRef.current < text.length && (
                <span className="inline-block w-1.5 h-4 ml-0.5 align-middle bg-current animate-pulse ring-0" />
            )}
        </span>
    );
}
