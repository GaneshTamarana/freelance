"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { 
    Pencil, 
    Eraser, 
    Undo, 
    Trash2, 
    X, 
    Send,
    Loader2,
    Sparkles,
    TrendingUp
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

// ── Constants ─────────────────────────────────────────────────────────────────
const COLORS = [
    "#ffffff", "#38bdf8", "#22c55e", "#eab308", "#f97316", "#ef4444", "#ec4899",
];

interface Point {
    x: number;
    y: number;
}

interface Stroke {
    strokeId: string;
    userId: string;
    points: Point[];
    color: string;
    width: number;
    tool: "pen" | "eraser";
    glow?: boolean;
    arrow?: boolean;
}

interface DoodleOverlayCanvasProps {
    canvasId: string;
    mode?: 'create' | 'view';
    /** The scrollable container that the doodle lives inside */
    scrollContainerRef: React.RefObject<HTMLDivElement | null>;
    onClose: () => void;
    hasMessages?: boolean;
    chatId?: string;
    onSend?: (data: { doodleUrl: string; scrollOffset: number; canvasWidth: number; canvasHeight: number; file: File; strokes: Stroke[] }) => void;
}

export default function DoodleOverlayCanvas({ 
    canvasId, 
    mode = 'create', 
    scrollContainerRef, 
    onClose, 
    hasMessages = false,
    onSend 
}: DoodleOverlayCanvasProps) {
    const { data: session } = useSession();
    const currentUserId = (session?.user as any)?.id || (session?.user as any)?._id;

    // ── Refs ──
    const committedCanvasRef = useRef<HTMLCanvasElement>(null);
    const activeCanvasRef = useRef<HTMLCanvasElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const hasInitializedRef = useRef(false);
    const strokesRef = useRef<Stroke[]>([]);
    const currentStrokeRef = useRef<Point[]>([]);
    const isDrawingRef = useRef(false);
    const scrollOffsetRef = useRef(0);

    // ── State ──
    const [color, setColor] = useState("#ffffff");
    const [brushWidth, setBrushWidth] = useState(8);
    const [tool, setTool] = useState<"pen" | "eraser">("pen");
    const [glowEnabled, setGlowEnabled] = useState(false);
    const [arrowEnabled, setArrowEnabled] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [canvasDims, setCanvasDims] = useState({ width: 0, height: 0 });

    const initCanvas = useCallback(() => {
        const scrollEl = scrollContainerRef.current;
        if (!scrollEl) return;
        const width = scrollEl.clientWidth;
        const height = Math.max(scrollEl.scrollHeight, scrollEl.clientHeight);
        scrollOffsetRef.current = scrollEl.scrollTop;
        setCanvasDims({ width, height });

        if (!hasInitializedRef.current) {
            hasInitializedRef.current = true;
            [committedCanvasRef.current, activeCanvasRef.current].forEach(canvas => {
                if (!canvas) return;
                const rect = canvas.getBoundingClientRect();
                canvas.width = rect.width || width;
                canvas.height = rect.height || height;
                canvas.style.width = `${width}px`;
                canvas.style.height = `${height}px`;
                const ctx = canvas.getContext("2d");
                if (ctx) {
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.globalAlpha = 1;
                    ctx.globalCompositeOperation = 'source-over';
                    ctx.shadowBlur = 0;
                    ctx.shadowColor = 'transparent';
                }
            });
        } else {
            [committedCanvasRef.current, activeCanvasRef.current].forEach(canvas => {
                if (!canvas) return;
                canvas.style.width = `${width}px`;
                canvas.style.height = `${height}px`;
            });
        }
        redrawCommitted();
    }, [scrollContainerRef]);

    const redrawCommitted = useCallback((extraStroke?: Stroke) => {
        const canvas = committedCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
        
        strokesRef.current.forEach(stroke => drawStroke(ctx, stroke));
        if (extraStroke) {
            drawStroke(ctx, extraStroke);
        }
    }, []);

    const drawStroke = (ctx: CanvasRenderingContext2D, stroke: Stroke) => {
        const pts = stroke.points;
        if (pts.length === 0) return;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        if (stroke.tool === "eraser") {
            ctx.globalCompositeOperation = "destination-out";
            ctx.strokeStyle = "rgba(0,0,0,1)";
            ctx.lineWidth = stroke.width;
            if (pts.length >= 2) {
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                for (let i = 1; i < pts.length; i++) {
                    ctx.lineTo(pts[i].x, pts[i].y);
                }
                ctx.stroke();
            }
            ctx.restore();
            return;
        }

        ctx.globalCompositeOperation = "source-over";

        if (stroke.glow) {
            // Draw background neon glow
            ctx.save();
            ctx.strokeStyle = stroke.color;
            ctx.lineWidth = stroke.width * 2.8;
            ctx.shadowColor = stroke.color;
            ctx.shadowBlur = 16;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
            if (pts.length >= 2) {
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                for (let i = 1; i < pts.length; i++) {
                    ctx.lineTo(pts[i].x, pts[i].y);
                }
                ctx.stroke();
            }
            ctx.restore();

            // Draw bright white core
            ctx.save();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = stroke.width;
            if (pts.length >= 2) {
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                for (let i = 1; i < pts.length; i++) {
                    ctx.lineTo(pts[i].x, pts[i].y);
                }
                ctx.stroke();
            }
            ctx.restore();
        } else {
            // Standard Pen/Marker
            ctx.strokeStyle = stroke.color;
            ctx.lineWidth = stroke.width;
            if (pts.length >= 2) {
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                for (let i = 1; i < pts.length; i++) {
                    ctx.lineTo(pts[i].x, pts[i].y);
                }
                ctx.stroke();
            }
        }

        // Draw Arrowhead if arrow brush was active
        if (stroke.arrow && pts.length >= 2) {
            const pLast = pts[pts.length - 1];
            const pPrev = pts[pts.length - 2];
            const angle = Math.atan2(pLast.y - pPrev.y, pLast.x - pPrev.x);
            const arrowLength = Math.max(stroke.width * 3.5, 12);
            ctx.save();
            ctx.strokeStyle = stroke.color;
            ctx.lineWidth = stroke.width;
            ctx.beginPath();
            ctx.moveTo(pLast.x, pLast.y);
            ctx.lineTo(
                pLast.x - arrowLength * Math.cos(angle - Math.PI / 6),
                pLast.y - arrowLength * Math.sin(angle - Math.PI / 6)
            );
            ctx.moveTo(pLast.x, pLast.y);
            ctx.lineTo(
                pLast.x - arrowLength * Math.cos(angle + Math.PI / 6),
                pLast.y - arrowLength * Math.sin(angle + Math.PI / 6)
            );
            ctx.stroke();
            ctx.restore();
        }

        ctx.restore();
    };

    useEffect(() => {
        initCanvas();
        window.addEventListener('resize', initCanvas);
        return () => {
            window.removeEventListener('resize', initCanvas);
            hasInitializedRef.current = false;
        };
    }, [initCanvas]);

    useEffect(() => {
        if (!canvasId) return;
        const bubbleEl = document.getElementById("msg-bubble-" + canvasId);
        if (!bubbleEl) return;

        // Save original styles
        const origStyle = {
            position: bubbleEl.style.position,
            zIndex: bubbleEl.style.zIndex,
            pointerEvents: bubbleEl.style.pointerEvents,
            boxShadow: bubbleEl.style.boxShadow,
            transition: bubbleEl.style.transition,
            outline: bubbleEl.style.outline,
        };

        // Apply premium highlight style
        bubbleEl.style.position = "relative";
        bubbleEl.style.zIndex = "41";
        bubbleEl.style.pointerEvents = "none";
        bubbleEl.style.transition = "all 0.3s ease";
        bubbleEl.style.boxShadow = "0 0 25px 5px rgba(168, 85, 247, 0.8), 0 0 0 4px rgba(168, 85, 247, 0.4)";
        bubbleEl.style.outline = "2px solid rgba(168, 85, 247, 0.9)";

        return () => {
            // Restore original styles
            bubbleEl.style.position = origStyle.position;
            bubbleEl.style.zIndex = origStyle.zIndex;
            bubbleEl.style.pointerEvents = origStyle.pointerEvents;
            bubbleEl.style.boxShadow = origStyle.boxShadow;
            bubbleEl.style.transition = origStyle.transition;
            bubbleEl.style.outline = origStyle.outline;
        };
    }, [canvasId]);

    const getCanvasPoint = (e: React.PointerEvent | MouseEvent | Touch | any): Point | null => {
        const canvas = activeCanvasRef.current;
        if (!canvas) return null;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const clientX = 'touches' in e ? (e as any).clientX : (e as any).clientX;
        const clientY = 'touches' in e ? (e as any).clientY : (e as any).clientY;
        const x = (clientX - rect.left) * scaleX;
        const y = (clientY - rect.top) * scaleY;
        if (isNaN(x) || isNaN(y)) return null;
        return { x, y };
    };

    const handlePointerDown = (e: React.PointerEvent) => {
        const pt = getCanvasPoint(e);
        if (!pt) return;
        isDrawingRef.current = true;
        currentStrokeRef.current = [pt];
        activeCanvasRef.current?.setPointerCapture(e.pointerId);

        if (tool !== "eraser" && !glowEnabled) {
            const ctx = activeCanvasRef.current?.getContext("2d");
            if (ctx) {
                ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha = 1;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = color;
                ctx.lineWidth = brushWidth;
                ctx.shadowBlur = 0;
                ctx.shadowColor = 'transparent';
                ctx.beginPath();
                ctx.moveTo(pt.x, pt.y);
            }
        }
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        const pt = getCanvasPoint(e);
        if (!pt) return;
        if (!isDrawingRef.current) return;
        currentStrokeRef.current.push(pt);

        if (tool === "eraser" || glowEnabled) {
            const tempStroke: Stroke = {
                strokeId: "",
                userId: currentUserId || "",
                points: currentStrokeRef.current,
                color: tool === "eraser" ? "#000" : color,
                width: brushWidth,
                tool,
                glow: glowEnabled,
                arrow: arrowEnabled
            };
            redrawCommitted(tempStroke);
        } else {
            const ctx = activeCanvasRef.current?.getContext("2d");
            if (!ctx) return;
            ctx.lineTo(pt.x, pt.y);
            ctx.stroke();
        }
    };

    const handlePointerUp = () => {
        if (!isDrawingRef.current) return;
        isDrawingRef.current = false;
        const points = [...currentStrokeRef.current];

        const ctxAct = activeCanvasRef.current?.getContext("2d");
        if (ctxAct) {
            const ac = activeCanvasRef.current!;
            ctxAct.save();
            ctxAct.setTransform(1, 0, 0, 1, 0, 0);
            ctxAct.clearRect(0, 0, ac.width, ac.height);
            ctxAct.restore();
        }

        if (points.length < 1) {
            if (tool === "eraser" || glowEnabled) redrawCommitted();
            return;
        }
        const strokeId = crypto.randomUUID();
        const stroke: Stroke = { 
            strokeId, 
            userId: currentUserId || "", 
            points, 
            color: tool === "eraser" ? "#000" : color, 
            width: brushWidth, 
            tool, 
            glow: glowEnabled, 
            arrow: arrowEnabled 
        };
        strokesRef.current.push(stroke);

        redrawCommitted();
    };

    const handleUndo = () => {
        const my = strokesRef.current.filter(s => s.userId === currentUserId);
        if (my.length === 0) return;
        const last = my[my.length - 1];
        strokesRef.current = strokesRef.current.filter(s => s.strokeId !== last.strokeId);
        redrawCommitted();
    };

    const handleClear = () => {
        strokesRef.current = strokesRef.current.filter(s => s.userId !== currentUserId);
        redrawCommitted();
    };

    const handleActionSend = async () => {
        if (strokesRef.current.length === 0) { toast.error("Draw something first!"); return; }
        setIsUploading(true);
        try {
            const canvas = committedCanvasRef.current;
            if (!canvas) return;

            const scrollEl = scrollContainerRef.current;
            if (!scrollEl) throw new Error("Scroll container not found");

            const { toCanvas } = await import("html-to-image");

            let finalCanvasToUse: HTMLCanvasElement = canvas;
            let finalWidth = canvasDims.width || canvas.width;
            let finalHeight = canvasDims.height || canvas.height;

            const targetEl = canvasId ? document.getElementById("msg-bubble-" + canvasId) : null;

            if (targetEl) {
                const rectTarget = targetEl.getBoundingClientRect();
                const rectScroll = scrollEl.getBoundingClientRect();

                // Compute exact layout position of target relative to scroll container content
                const msgX = rectTarget.left - rectScroll.left + scrollEl.scrollLeft;
                const msgY = rectTarget.top - rectScroll.top + scrollEl.scrollTop;
                const msgWidth = rectTarget.width;
                const msgHeight = rectTarget.height;

                // Render the target message to its own canvas
                const msgCanvas = await toCanvas(targetEl, {
                    pixelRatio: 2,
                });

                // Create the destination flattened canvas matching the exact message size
                const mergedCanvas = document.createElement("canvas");
                mergedCanvas.width = msgWidth;
                mergedCanvas.height = msgHeight;
                const ctx = mergedCanvas.getContext("2d");

                if (ctx) {
                    // Draw original message representation
                    ctx.drawImage(msgCanvas, 0, 0, msgWidth, msgHeight);

                    // Overlay drawings from the doodle layer matching the message viewport rect
                    ctx.drawImage(
                        canvas,
                        msgX, msgY, msgWidth, msgHeight, // source rectangle
                        0, 0, msgWidth, msgHeight        // destination rectangle
                    );
                }

                finalCanvasToUse = mergedCanvas;
                finalWidth = msgWidth;
                finalHeight = msgHeight;
            } else {
                // Fallback to capturing the whole container if no target message is selected
                const capturedCanvas = await toCanvas(scrollEl, {
                    pixelRatio: 2,
                    filter: (node: any) => {
                        if (node && node.getAttribute && node.getAttribute('data-html2canvas-ignore') === 'true') {
                            return false;
                        }
                        return true;
                    }
                });

                const ctx = capturedCanvas.getContext("2d");
                if (ctx) {
                    ctx.save();
                    ctx.scale(capturedCanvas.width / finalWidth, capturedCanvas.height / finalHeight);
                    ctx.drawImage(canvas, 0, 0);
                    ctx.restore();
                }
                finalCanvasToUse = capturedCanvas;
            }

            const blob = await new Promise<Blob | null>(resolve => finalCanvasToUse.toBlob(resolve, 'image/png'));
            if (!blob) throw new Error("Failed to generate image from canvas");
            
            const file = new File([blob], `doodle_${Date.now()}.png`, { type: 'image/png' });

            console.info("Sending doodle from DoodleOverlayCanvas:", {
                scrollOffset: scrollOffsetRef.current,
                canvasWidth: finalWidth,
                canvasHeight: finalHeight
            });

            onSend?.({
                doodleUrl: "",
                scrollOffset: scrollOffsetRef.current,
                canvasWidth: finalWidth,
                canvasHeight: finalHeight,
                file: file,
                strokes: strokesRef.current
            });

            strokesRef.current = [];
            redrawCommitted();

            setTimeout(() => {
                onClose();
                setIsUploading(false);
            }, 600);
        } catch (error) {
            console.error("Failed to prepare doodle:", error);
            toast.error("Failed to prepare doodle.");
            setIsUploading(false);
        }
    };

    return (
        <>
            {/* Main canvases with dark translucent Instagram backdrop */}
            <div 
                ref={overlayRef}
                className="absolute inset-0 pointer-events-none select-none overflow-hidden bg-black/75 backdrop-blur-[2px] transition-all duration-300"
                style={{ height: canvasDims.height || '100%', zIndex: 40 }}
            >
                <canvas data-html2canvas-ignore="true" ref={committedCanvasRef} className="absolute inset-0 opacity-100 animate-in fade-in duration-300" style={{ background: 'transparent', zIndex: 42 }} />
                <canvas 
                    data-html2canvas-ignore="true"
                    ref={activeCanvasRef} 
                    className="absolute inset-0"
                    style={{ touchAction: "none", zIndex: 43, pointerEvents: mode === 'create' ? 'auto' : 'none', cursor: mode === 'create' ? (tool === 'eraser' ? 'cell' : 'crosshair') : 'default' }}
                    onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handlePointerDown(e);
                    }}
                    onPointerMove={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handlePointerMove(e);
                    }}
                    onPointerUp={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handlePointerUp();
                    }}
                    onPointerCancel={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handlePointerUp();
                    }}
                />
            </div>

            {/* Top Centered Brush Selection Toolbar */}
            {mode === 'create' && (
                <div data-html2canvas-ignore="true" className="absolute top-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-3 bg-black/40 backdrop-blur-lg px-4.5 py-2 rounded-full border border-white/10 shadow-2xl animate-in slide-in-from-top duration-300 pointer-events-auto">
                    {/* Pen Brush */}
                    <button
                        onClick={() => { setTool("pen"); setGlowEnabled(false); setArrowEnabled(false); }}
                        className={cn(
                            "w-10 h-10 rounded-full transition-all text-white flex items-center justify-center hover:scale-115 active:scale-95",
                            (tool === "pen" && !glowEnabled && !arrowEnabled) ? "bg-white text-black shadow-lg" : "opacity-60 hover:opacity-90"
                        )}
                        title="Standard Pen"
                    >
                        <Pencil size={18} />
                    </button>
                    
                    {/* Arrow Marker Brush */}
                    <button
                        onClick={() => { setTool("pen"); setGlowEnabled(false); setArrowEnabled(true); }}
                        className={cn(
                            "w-10 h-10 rounded-full transition-all text-white flex items-center justify-center hover:scale-115 active:scale-95",
                            (tool === "pen" && arrowEnabled) ? "bg-white text-black shadow-lg" : "opacity-60 hover:opacity-90"
                        )}
                        title="Arrow Pen"
                    >
                        <TrendingUp size={18} />
                    </button>
                    
                    {/* Neon Glow Brush */}
                    <button
                        onClick={() => { setTool("pen"); setGlowEnabled(true); setArrowEnabled(false); }}
                        className={cn(
                            "w-10 h-10 rounded-full transition-all text-white flex items-center justify-center hover:scale-115 active:scale-95",
                            (tool === "pen" && glowEnabled) ? "bg-white text-black shadow-lg" : "opacity-60 hover:opacity-90"
                        )}
                        title="Neon Brush"
                    >
                        <Sparkles size={18} />
                    </button>
                    
                    {/* Eraser */}
                    <button
                        onClick={() => setTool("eraser")}
                        className={cn(
                            "w-10 h-10 rounded-full transition-all text-white flex items-center justify-center hover:scale-115 active:scale-95",
                            tool === "eraser" ? "bg-white text-black shadow-lg" : "opacity-60 hover:opacity-90"
                        )}
                        title="Eraser"
                    >
                        <Eraser size={18} />
                    </button>
                </div>
            )}

            {/* Left Side Vertical Slider for Brush Size */}
            {mode === 'create' && (
                <div data-html2canvas-ignore="true" className="absolute left-5 top-1/2 -translate-y-1/2 z-[100] flex flex-col items-center gap-4.5 animate-in slide-in-from-left duration-300 pointer-events-auto">
                    <div className="relative w-8 h-[160px] bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center border border-white/10 shadow-xl">
                        <input
                            type="range"
                            min="3"
                            max="26"
                            value={brushWidth}
                            onChange={(e) => setBrushWidth(Number(e.target.value))}
                            className="w-[130px] accent-white cursor-pointer opacity-85 rotate-270 origin-center absolute bg-transparent"
                            style={{
                                transform: 'rotate(-90deg)',
                                WebkitAppearance: 'none'
                            }}
                        />
                    </div>
                    {/* Dynamic Brush Indicator Circle */}
                    <div className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center shadow-lg">
                        <div 
                            className="rounded-full transition-all duration-75"
                            style={{
                                width: `${Math.max(brushWidth, 3)}px`,
                                height: `${Math.max(brushWidth, 3)}px`,
                                backgroundColor: tool === 'eraser' ? '#ffffff' : color,
                                boxShadow: glowEnabled && tool !== 'eraser' ? `0 0 10px ${color}` : 'none'
                            }}
                        />
                    </div>
                </div>
            )}

            {/* Bottom Controls Bar (Instagram Style) */}
            <div data-html2canvas-ignore="true" className="sticky bottom-0 z-50 w-full flex flex-col items-center pointer-events-none">
                <div className="w-full max-w-5xl pointer-events-auto flex items-center justify-between p-6 pb-8 md:pb-6 animate-in slide-in-from-bottom duration-300">
                    
                    {/* Left: Close, Undo, Trash */}
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={onClose}
                            className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center border border-white/15 hover:bg-black/60 transition-all active:scale-90 shadow-xl"
                            title="Cancel"
                        >
                            <X size={20} />
                        </button>
                        <button 
                            onClick={handleUndo}
                            className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center border border-white/15 hover:bg-black/60 transition-all active:scale-90 shadow-xl"
                            title="Undo"
                        >
                            <Undo size={20} />
                        </button>
                        <button 
                            onClick={handleClear}
                            className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-md text-rose-400 flex items-center justify-center border border-white/15 hover:bg-black/60 transition-all active:scale-90 shadow-xl"
                            title="Clear All"
                        >
                            <Trash2 size={18} />
                        </button>
                    </div>

                    {/* Center: Colors List Swatches */}
                    <div className="flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-black/40 backdrop-blur-md border border-white/15 shadow-xl overflow-x-auto no-scrollbar max-w-[55%] sm:max-w-none">
                        {COLORS.map(c => (
                            <button 
                                key={c} 
                                onClick={() => { setColor(c); setTool("pen"); }} 
                                className={cn(
                                    "w-7.5 h-7.5 rounded-full border-2 transition-all duration-150 hover:scale-115 active:scale-90 shrink-0", 
                                    (color === c && tool === "pen") ? "scale-120 border-white ring-2 ring-white/50" : "border-white/10"
                                )} 
                                style={{ backgroundColor: c }} 
                            />
                        ))}
                    </div>

                    {/* Right: Instagram Style Purple/Pink Send Button */}
                    <div className="flex items-center">
                        {mode === 'create' && (
                            <button 
                                onClick={handleActionSend} 
                                disabled={isUploading} 
                                className={cn(
                                    "w-14 h-14 rounded-full bg-gradient-to-tr from-[#D946EF] via-[#A855F7] to-[#7C3AED] text-white flex items-center justify-center shadow-2xl transition-all active:scale-95 disabled:opacity-50",
                                    "hover:shadow-[0_0_20px_rgba(217,70,239,0.5)]"
                                )}
                                title="Send"
                            >
                                {isUploading ? (
                                    <Loader2 size={22} className="animate-spin" />
                                ) : (
                                    <Send size={22} className="translate-x-[2px] -translate-y-[1px]" strokeWidth={2.5} />
                                )}
                            </button>
                        )}
                    </div>

                </div>
            </div>
        </>
    );
}
