"use client";

import { useEffect, useState } from "react";
import { motion, useSpring, useMotionValue, useTransform } from "framer-motion";

export const CuteRobot = () => {
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);

    // Smooth spring animation for the robot body - slightly heavy mass for "floaty" feel
    const springConfig = { damping: 20, stiffness: 300, mass: 0.5 };
    const robotX = useSpring(mouseX, springConfig);
    const robotY = useSpring(mouseY, springConfig);

    // Eye movement - subtle tracking
    // We can't easily calculate relative position without ref, but simple translation based on screen position works for "looking around" effect
    // ACTUALLY: Let's just make the eyes blink and maybe move slightly with velocity if possible, 
    // but simpler to just keep them centered or looking forward for "cute" appeal.

    // Instead of complex eye tracking, let's add a "float" animation that plays constantly atop the mouse movement

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            // Position the robot slightly offset from the cursor so it doesn't block text being read
            mouseX.set(e.clientX + 20);
            mouseY.set(e.clientY + 20);
        };

        window.addEventListener("mousemove", handleMouseMove);
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, [mouseX, mouseY]);

    // Blink animation state
    const [isBlinking, setIsBlinking] = useState(false);

    useEffect(() => {
        const blinkLoop = () => {
            setIsBlinking(true);
            setTimeout(() => setIsBlinking(false), 150);

            // Random blink interval between 2s and 6s
            const nextBlink = Math.random() * 4000 + 2000;
            setTimeout(blinkLoop, nextBlink);
        };

        const timeout = setTimeout(blinkLoop, 2000);
        return () => clearTimeout(timeout);
    }, []);

    return (
        <motion.div
            style={{ x: robotX, y: robotY }}
            className="fixed top-0 left-0 z-[100] pointer-events-none touch-none mix-blend-normal"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
        >
            <div className="relative">
                {/* Antenna */}
                <motion.div
                    animate={{ rotate: [0, 5, 0, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                    className="absolute -top-3 left-1/2 -translate-x-1/2 flex flex-col items-center"
                >
                    <div className="w-[1px] h-3 bg-stone-300" />
                    <div className="w-2 h-2 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 shadow-[0_0_10px_2px_rgba(168,85,247,0.4)] animate-pulse -mt-4 relative z-10" />
                </motion.div>

                {/* Body Container for Float Animation */}
                <motion.div
                    animate={{ y: [0, -4, 0] }}
                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                    className="relative"
                >
                    {/* Shadow */}
                    {/* <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-8 h-2 bg-black/5 blur-md rounded-[100%]" /> */}

                    {/* Main Body */}
                    <div className="w-12 h-[34px] bg-gradient-to-b from-white to-stone-100 rounded-[14px] shadow-[0_4px_20px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.04)] flex items-center justify-center gap-[6px] relative overflow-hidden backdrop-blur-sm">

                        {/* Glass Reflection */}
                        <div className="absolute top-1 left-2 w-3 h-1.5 bg-white/60 rounded-full blur-[0.5px]" />

                        {/* Eyes */}
                        <motion.div
                            className="flex gap-[6px]"
                            animate={{ scaleY: isBlinking ? 0.1 : 1 }}
                            transition={{ duration: 0.1 }}
                        >
                            <div className="w-[5px] h-2.5 bg-stone-800 rounded-full relative overflow-hidden">
                                <div className="absolute top-0.5 right-0.5 w-[1.5px] h-[1.5px] bg-white rounded-full opacity-60" />
                            </div>
                            <div className="w-[5px] h-2.5 bg-stone-800 rounded-full relative overflow-hidden">
                                <div className="absolute top-0.5 right-0.5 w-[1.5px] h-[1.5px] bg-white rounded-full opacity-60" />
                            </div>
                        </motion.div>

                        {/* Cheeks */}
                        <div className="absolute top-[18px] left-1.5 w-1.5 h-1 bg-pink-400/20 rounded-full blur-[1px]" />
                        <div className="absolute top-[18px] right-1.5 w-1.5 h-1 bg-pink-400/20 rounded-full blur-[1px]" />

                        {/* Smile (very subtle, maybe skip for purely robot look? No, user said cute/childish) */}
                        {/* <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-2 h-1 border-b-[1.5px] border-stone-800/20 rounded-full" /> */}
                    </div>

                    {/* Little Arms (Optional details) */}
                    <div className="absolute top-1/2 -left-1 w-2 h-3 bg-white border border-stone-100 rounded-l-full -translate-y-1/2 shadow-sm" />
                    <div className="absolute top-1/2 -right-1 w-2 h-3 bg-white border border-stone-100 rounded-r-full -translate-y-1/2 shadow-sm" />
                </motion.div>
            </div>
        </motion.div>
    );
};
