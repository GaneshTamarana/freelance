"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { X, Undo, Trash2, Send, Loader2, Pencil, Eraser } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { motion } from "framer-motion";

const COLORS = ["#ffffff", "#000000", "#38bdf8", "#22c55e", "#eab308", "#f97316", "#ef4444", "#ec4899"];

interface Point { x: number; y: number; }
interface Stroke {
    strokeId: string;
    points: Point[];
    color: string;
    width: number;
    tool: "pen" | "eraser";
}

interface InlineDoodlePadProps {
    onSend: (file: File, width: number, height: number) => void;
    onClose: () => void;
}

export default function InlineDoodlePad({ onSend, onClose }: InlineDoodlePadProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const strokesRef = useRef<Stroke[]>([]);
    const currentStrokeRef = useRef<Point[]>([]);
    const isDrawingRef = useRef(false);

    const [color, setColor] = useState("#ffffff");
    const [brushWidth, setBrushWidth] = useState(6);
    const [tool, setTool] = useState<"pen" | "eraser">("pen");
    const [isSending, setIsSending] = useState(false);
    const [hasStrokes, setHasStrokes] = useState(false);

    // Initialise canvas dimensions to match its container
    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;
        const { width, height } = container.getBoundingClientRect();
        canvas.width = Math.round(width) || 600;
        canvas.height = Math.round(height) || 260;
        const ctx = canvas.getContext("2d");
        if (ctx) {
            ctx.fillStyle = "#1e1e2e";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
    }, []);

    const redraw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.fillStyle = "#1e1e2e";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        strokesRef.current.forEach(stroke => drawStrokeOnCtx(ctx, stroke));
    }, []);

    function drawStrokeOnCtx(ctx: CanvasRenderingContext2D, stroke: Stroke) {
        const pts = stroke.points;
        if (pts.length < 1) return;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (stroke.tool === "eraser") {
            ctx.globalCompositeOperation = "destination-out";
            ctx.strokeStyle = "rgba(0,0,0,1)";
        } else {
            ctx.globalCompositeOperation = "source-over";
            ctx.strokeStyle = stroke.color;
        }
        ctx.lineWidth = stroke.width;
        if (pts.length === 1) {
            // Single dot
            ctx.fillStyle = stroke.color;
            ctx.beginPath();
            ctx.arc(pts[0].x, pts[0].y, stroke.width / 2, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
            ctx.stroke();
        }
        ctx.restore();
    }

    const getPoint = (e: React.PointerEvent): Point | null => {
        const canvas = canvasRef.current;
        if (!canvas) return null;
        const rect = canvas.getBoundingClientRect();
        return {
            x: (e.clientX - rect.left) * (canvas.width / rect.width),
            y: (e.clientY - rect.top) * (canvas.height / rect.height),
        };
    };

    const onPointerDown = (e: React.PointerEvent) => {
        e.preventDefault();
        const pt = getPoint(e);
        if (!pt) return;
        isDrawingRef.current = true;
        currentStrokeRef.current = [pt];
        canvasRef.current?.setPointerCapture(e.pointerId);
        // Draw a dot immediately on pointer down
        const ctx = canvasRef.current?.getContext("2d");
        if (ctx) {
            drawStrokeOnCtx(ctx, { strokeId: "", points: [pt], color: tool === "eraser" ? "#000" : color, width: brushWidth, tool });
        }
    };

    const onPointerMove = (e: React.PointerEvent) => {
        e.preventDefault();
        if (!isDrawingRef.current) return;
        const pt = getPoint(e);
        if (!pt) return;
        currentStrokeRef.current.push(pt);
        const ctx = canvasRef.current?.getContext("2d");
        if (!ctx) return;
        const pts = currentStrokeRef.current;
        if (pts.length < 2) return;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (tool === "eraser") {
            ctx.globalCompositeOperation = "destination-out";
            ctx.strokeStyle = "rgba(0,0,0,1)";
        } else {
            ctx.globalCompositeOperation = "source-over";
            ctx.strokeStyle = color;
        }
        ctx.lineWidth = brushWidth;
        ctx.beginPath();
        ctx.moveTo(pts[pts.length - 2].x, pts[pts.length - 2].y);
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
        ctx.stroke();
        ctx.restore();
    };

    const onPointerUp = (e: React.PointerEvent) => {
        e.preventDefault();
        if (!isDrawingRef.current) return;
        isDrawingRef.current = false;
        const pts = [...currentStrokeRef.current];
        currentStrokeRef.current = [];
        if (pts.length < 1) return;
        strokesRef.current.push({
            strokeId: crypto.randomUUID(),
            points: pts,
            color: tool === "eraser" ? "#000" : color,
            width: brushWidth,
            tool,
        });
        setHasStrokes(true);
    };

    const handleUndo = () => {
        strokesRef.current = strokesRef.current.slice(0, -1);
        setHasStrokes(strokesRef.current.length > 0);
        redraw();
    };

    const handleClear = () => {
        strokesRef.current = [];
        setHasStrokes(false);
        redraw();
    };

    const handleSend = async () => {
        if (!hasStrokes) {
            toast.error("Draw something first!");
            return;
        }
        setIsSending(true);
        try {
            const canvas = canvasRef.current!;
            const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, "image/png"));
            if (!blob) throw new Error("Failed to create image");
            const file = new File([blob], `doodle_${Date.now()}.png`, { type: "image/png" });
            onSend(file, canvas.width, canvas.height);
        } catch {
            toast.error("Failed to send doodle.");
        } finally {
            setIsSending(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex flex-col w-full border-t border-slate-200/50 dark:border-slate-700/50 bg-[#1e1e2e] overflow-hidden"
        >
            {/* Canvas area */}
            <div ref={containerRef} className="relative w-full" style={{ height: 260 }}>
                <canvas
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full"
                    style={{ touchAction: "none", cursor: tool === "eraser" ? "cell" : "crosshair" }}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                />
                {/* Close button */}
                <button
                    onClick={onClose}
                    className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-all"
                >
                    <X size={16} />
                </button>
                {/* Draw hint */}
                {!hasStrokes && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <p className="text-white/25 text-sm font-medium select-none">✏️ Draw here...</p>
                    </div>
                )}
            </div>

            {/* Toolbar */}
            <div className="flex items-center gap-2 px-3 py-2.5 bg-black/40 border-t border-white/5">
                {/* Pen / Eraser */}
                <button
                    onClick={() => setTool("pen")}
                    className={cn("w-8 h-8 rounded-full flex items-center justify-center transition-all", tool === "pen" ? "bg-white text-black" : "text-white/60 hover:bg-white/10")}
                    title="Pen"
                >
                    <Pencil size={15} />
                </button>
                <button
                    onClick={() => setTool("eraser")}
                    className={cn("w-8 h-8 rounded-full flex items-center justify-center transition-all", tool === "eraser" ? "bg-white text-black" : "text-white/60 hover:bg-white/10")}
                    title="Eraser"
                >
                    <Eraser size={15} />
                </button>

                <div className="w-px h-5 bg-white/15 mx-1 shrink-0" />

                {/* Colors */}
                <div className="flex items-center gap-1.5 flex-1 overflow-x-auto no-scrollbar">
                    {COLORS.map(c => (
                        <button
                            key={c}
                            onClick={() => { setColor(c); setTool("pen"); }}
                            className={cn(
                                "w-6 h-6 rounded-full shrink-0 border-2 transition-all hover:scale-110 active:scale-95",
                                color === c && tool === "pen" ? "border-white scale-125 shadow-md" : "border-transparent"
                            )}
                            style={{ backgroundColor: c }}
                        />
                    ))}
                </div>

                {/* Brush size slider */}
                <div className="flex items-center gap-1.5 shrink-0">
                    <div
                        className="rounded-full bg-white shrink-0 transition-all"
                        style={{ width: Math.max(brushWidth * 0.7, 4), height: Math.max(brushWidth * 0.7, 4) }}
                    />
                    <input
                        type="range" min="3" max="24" value={brushWidth}
                        onChange={e => setBrushWidth(Number(e.target.value))}
                        className="w-16 accent-white opacity-70"
                        title="Brush size"
                    />
                </div>

                <div className="w-px h-5 bg-white/15 mx-1 shrink-0" />

                {/* Undo / Clear */}
                <button onClick={handleUndo} className="w-8 h-8 rounded-full text-white/60 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all" title="Undo">
                    <Undo size={15} />
                </button>
                <button onClick={handleClear} className="w-8 h-8 rounded-full text-rose-400 hover:bg-white/10 flex items-center justify-center transition-all" title="Clear all">
                    <Trash2 size={15} />
                </button>

                {/* Send */}
                <button
                    onClick={handleSend}
                    disabled={isSending || !hasStrokes}
                    className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 text-white flex items-center justify-center shadow-lg hover:opacity-90 active:scale-95 transition-all disabled:opacity-40"
                    title="Send doodle"
                >
                    {isSending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                </button>
            </div>
        </motion.div>
    );
}
