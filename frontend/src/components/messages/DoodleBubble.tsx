"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { Undo, Palette } from "lucide-react";
import { cn } from "@/lib/utils";
import { useChatSocket } from "@/context/ChatSocketContext";
import { useSession } from "next-auth/react";
import apiClient from "@/lib/api-client";
import { 
    Stroke, CursorData, 
    CANVAS_W, CANVAS_H, MAX_STROKES, 
    CURSOR_THROTTLE_MS, CURSOR_TIMEOUT_MS 
} from "./doodle/DoodleTypes";
import { drawStrokeOnCtx } from "./doodle/DoodleInterpolation";
import { DoodleCursor } from "./doodle/DoodleCursor";
import { DoodleToolbar } from "./doodle/DoodleToolbar";

interface DoodleBubbleProps {
    canvasId: string;
    messageId: string;
    isMe: boolean;
    conversationId: string;
    isOverlay?: boolean;
    onClose?: () => void;
    initialStrokes?: Stroke[];
    onSend?: (data: { doodleUrl: string; scrollOffset: number; canvasWidth: number; canvasHeight: number; file: File; strokes?: Stroke[] }) => void;
}

export default function DoodleBubble({ canvasId, messageId, isMe, conversationId, isOverlay, onClose, initialStrokes, onSend }: DoodleBubbleProps) {
    const { data: session } = useSession();
    const currentUserId = session?.user?.id;
    const { socket } = useChatSocket();

    // Refs
    const committedCanvasRef = useRef<HTMLCanvasElement>(null);
    const activeCanvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const currentStrokeRef = useRef<Array<{ x: number; y: number }>>([]);
    const isDrawingRef = useRef(false);
    const lastCursorEmitRef = useRef(0);
    const timeoutsRef = useRef<Record<string, NodeJS.Timeout>>({});
    const strokesRef = useRef<Stroke[]>(initialStrokes || []);

    // State
    const [cursors, setCursors] = useState<Record<string, CursorData>>({});
    const [color, setColor] = useState("#3B82F6");
    const [brushWidth, setBrushWidth] = useState(4);
    const [tool, setTool] = useState<"pen" | "eraser">("pen");
    const [glowEnabled, setGlowEnabled] = useState(true);
    const [showToolbar, setShowToolbar] = useState(true);
    const [strokeCount, setStrokeCount] = useState(initialStrokes?.length || 0);
    const [isFull, setIsFull] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    // ── Initialize canvases ──────────────────────────────────────────────────
    const setupCanvas = useCallback((canvas: HTMLCanvasElement | null) => {
        if (!canvas || !containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;
        const ctx = canvas.getContext("2d");
        if (ctx) ctx.scale(dpr, dpr);
    }, []);

    const redrawCommitted = useCallback(() => {
        const canvas = committedCanvasRef.current;
        if (!canvas || !containerRef.current) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const rect = containerRef.current.getBoundingClientRect();
        const scaleX = rect.width / CANVAS_W;
        const scaleY = rect.height / CANVAS_H;

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();

        strokesRef.current.forEach((s) => drawStrokeOnCtx(ctx, s, scaleX, scaleY));
    }, []);

    // Handle window resize for full-screen mode
    useEffect(() => {
        if (!isOverlay) return;
        const handleResize = () => {
            setupCanvas(committedCanvasRef.current);
            setupCanvas(activeCanvasRef.current);
            redrawCommitted();
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [isOverlay, setupCanvas, redrawCommitted]);

    // ── Fetch initial data ───────────────────────────────────────────────────
    useEffect(() => {
        if (!canvasId) return;
        
        if (initialStrokes && initialStrokes.length > 0) {
            setLoaded(true);
            setupCanvas(committedCanvasRef.current);
            setupCanvas(activeCanvasRef.current);
            redrawCommitted();
            return;
        }

        let cancelled = false;
        const load = async () => {
            if (!canvasId || canvasId.startsWith('local_')) {
                setLoaded(true);
                return;
            }
            try {
                const res = await apiClient.get(`/doodle/${canvasId}`);
                if (cancelled) return;
                const data = res.data;
                
                strokesRef.current = (data.strokes || []).map((s: any) => ({
                    ...s,
                    userId: s.userId?._id?.toString() || s.userId?.toString() || s.userId,
                }));
                setStrokeCount(strokesRef.current.length);
                setIsFull(strokesRef.current.length >= MAX_STROKES);
                setLoaded(true);

                setupCanvas(committedCanvasRef.current);
                setupCanvas(activeCanvasRef.current);
                redrawCommitted();
            } catch (e: any) {
                console.error(`[DoodleBubble] Failed to load doodle canvas ${canvasId}:`, e.message);
                setLoaded(true);
            }
        };

        load();
        return () => { cancelled = true; };
    }, [canvasId, setupCanvas, redrawCommitted, initialStrokes]);

    // ── WebSocket Events ─────────────────────────────────────────────────────
    useEffect(() => {
        if (!socket || !canvasId) return;

        const handleStrokeBroadcast = (data: { canvasId: string; stroke: any }) => {
            if (data.canvasId !== canvasId) return;
            const stroke: Stroke = {
                ...data.stroke,
                userId: data.stroke.userId?.toString(),
            };
            strokesRef.current.push(stroke);
            setStrokeCount(strokesRef.current.length);
            if (strokesRef.current.length >= MAX_STROKES) setIsFull(true);

            const canvas = committedCanvasRef.current;
            const container = containerRef.current;
            if (canvas && container) {
                const ctx = canvas.getContext("2d");
                if (ctx) {
                    const rect = container.getBoundingClientRect();
                    drawStrokeOnCtx(ctx, stroke, rect.width / CANVAS_W, rect.height / CANVAS_H);
                }
            }
        };

        const handleUndoBroadcast = (data: { canvasId: string; strokeId: string }) => {
            if (data.canvasId !== canvasId) return;
            strokesRef.current = strokesRef.current.filter((s) => s.strokeId !== data.strokeId);
            setStrokeCount(strokesRef.current.length);
            setIsFull(false);
            redrawCommitted();
        };

        const handleClearBroadcast = (data: { canvasId: string; userId: string }) => {
            if (data.canvasId !== canvasId) return;
            strokesRef.current = strokesRef.current.filter((s) => s.userId !== data.userId);
            setStrokeCount(strokesRef.current.length);
            setIsFull(false);
            redrawCommitted();
        };

        const handleCursorBroadcast = (data: { canvasId: string; userId: string; x: number; y: number; tool?: string; color?: string; name?: string }) => {
            if (data.canvasId !== canvasId || data.userId === currentUserId) return;
            
            setCursors(prev => ({
                ...prev,
                [data.userId]: {
                    x: data.x,
                    y: data.y,
                    name: data.name || "Artist",
                    color: data.color || "#3B82F6",
                    tool: data.tool || "pen"
                }
            }));

            if (timeoutsRef.current[data.userId]) clearTimeout(timeoutsRef.current[data.userId]);
            timeoutsRef.current[data.userId] = setTimeout(() => {
                setCursors(prev => {
                    const next = { ...prev };
                    delete next[data.userId];
                    return next;
                });
            }, CURSOR_TIMEOUT_MS);
        };

        socket.on("doodle:stroke:broadcast", handleStrokeBroadcast);
        socket.on("doodle:undo:broadcast", handleUndoBroadcast);
        socket.on("doodle:clear:broadcast", handleClearBroadcast);
        socket.on("doodle:cursor:broadcast", handleCursorBroadcast);

        return () => {
            socket.off("doodle:stroke:broadcast", handleStrokeBroadcast);
            socket.off("doodle:undo:broadcast", handleUndoBroadcast);
            socket.off("doodle:clear:broadcast", handleClearBroadcast);
            socket.off("doodle:cursor:broadcast", handleCursorBroadcast);
            Object.values(timeoutsRef.current).forEach(clearTimeout);
        };
    }, [socket, canvasId, currentUserId, redrawCommitted]);

    // ── Drawing Logic ────────────────────────────────────────────────────────
    const getCanvasPoint = useCallback((e: React.PointerEvent): { x: number; y: number } | null => {
        const container = containerRef.current;
        if (!container) return null;
        const rect = container.getBoundingClientRect();
        return {
            x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
            y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
        };
    }, []);

    const handlePointerDown = (e: React.PointerEvent) => {
        if (isFull) return;
        const pt = getCanvasPoint(e);
        if (!pt) return;
        isDrawingRef.current = true;
        currentStrokeRef.current = [pt];
        (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        const pt = getCanvasPoint(e);
        if (!pt) return;

        if (socket && Date.now() - lastCursorEmitRef.current > CURSOR_THROTTLE_MS) {
            lastCursorEmitRef.current = Date.now();
            socket.emit("doodle:cursor", { 
                canvasId, x: pt.x, y: pt.y, conversationId, tool, color,
                name: session?.user?.name || "Me"
            });
        }

        if (!isDrawingRef.current) return;
        currentStrokeRef.current.push(pt);

        const canvas = activeCanvasRef.current;
        if (!canvas || !containerRef.current) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const rect = containerRef.current.getBoundingClientRect();
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();

        const tempStroke: Stroke = {
            strokeId: "",
            userId: currentUserId || "",
            points: currentStrokeRef.current,
            color: tool === "eraser" ? "#000" : color,
            width: brushWidth,
            tool,
            glow: glowEnabled,
        };
        drawStrokeOnCtx(ctx, tempStroke, rect.width / CANVAS_W, rect.height / CANVAS_H);
    };

    const handlePointerUp = () => {
        if (!isDrawingRef.current) return;
        isDrawingRef.current = false;

        const points = [...currentStrokeRef.current];
        if (points.length < 2) {
             const ac = activeCanvasRef.current;
             if (ac) {
                 const ctx = ac.getContext("2d");
                 if (ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ac.width, ac.height); ctx.restore(); }
             }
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
        };

        strokesRef.current.push(stroke);
        setStrokeCount(strokesRef.current.length);
        redrawCommitted();

        const ac = activeCanvasRef.current;
        if (ac) {
            const ctx = ac.getContext("2d");
            if (ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ac.width, ac.height); ctx.restore(); }
        }

        if (socket) {
            socket.emit("doodle:stroke", {
                canvasId,
                stroke: { strokeId, points, color: stroke.color, width: brushWidth, tool, glow: glowEnabled },
            });
        }
        if (strokesRef.current.length >= MAX_STROKES) setIsFull(true);
    };

    const handleUndo = () => {
        const my = strokesRef.current.filter(s => s.userId === currentUserId);
        if (my.length === 0) return;
        const last = my[my.length - 1];
        strokesRef.current = strokesRef.current.filter(s => s.strokeId !== last.strokeId);
        setStrokeCount(strokesRef.current.length);
        setIsFull(false);
        redrawCommitted();
        if (socket) socket.emit("doodle:undo", { canvasId, strokeId: last.strokeId });
    };

    const handleClear = () => {
        strokesRef.current = strokesRef.current.filter(s => s.userId !== currentUserId);
        setStrokeCount(strokesRef.current.length);
        setIsFull(false);
        redrawCommitted();
        if (socket) socket.emit("doodle:clear", { canvasId });
    };

    const handleActionSend = async () => {
        if (strokesRef.current.length === 0) return;
        setIsUploading(true);
        try {
            const canvas = committedCanvasRef.current;
            if (!canvas) return;
            
            const tempCanvas = document.createElement("canvas");
            tempCanvas.width = canvas.width;
            tempCanvas.height = canvas.height;
            const tempCtx = tempCanvas.getContext("2d");
            if (!tempCtx) return;

            const dpr = window.devicePixelRatio || 1;
            tempCtx.scale(dpr, dpr);
            
            const rect = containerRef.current?.getBoundingClientRect();
            if (!rect) return;
            const scaleX = rect.width / CANVAS_W;
            const scaleY = rect.height / CANVAS_H;

            strokesRef.current.forEach(s => drawStrokeOnCtx(tempCtx, s, scaleX, scaleY));

            const dataURL = tempCanvas.toDataURL('image/png');
            const blob = await (await fetch(dataURL)).blob();
            const file = new File([blob], `doodle_${Date.now()}.png`, { type: 'image/png' });
            
            onSend?.({
                doodleUrl: URL.createObjectURL(blob),
                scrollOffset: 0,
                canvasWidth: CANVAS_W,
                canvasHeight: CANVAS_H,
                file,
                strokes: strokesRef.current
            });
            onClose?.();
        } catch (error) {
            console.error("[DoodleBubble] Failed to send doodle:", error);
        } finally {
            setIsUploading(false);
        }
    };

    const myCount = strokesRef.current.filter(s => s.userId === currentUserId).length;

    return (
        <div 
            ref={containerRef}
            className={cn(
                "relative transition-all duration-300 group/doodle cursor-crosshair select-none",
                isOverlay 
                    ? "w-full h-full bg-gradient-to-b from-white/95 to-slate-50/95 backdrop-blur-md rounded-[32px] shadow-[0_10px_40px_rgba(59,130,246,0.15)] overflow-hidden animate-in zoom-in-95 duration-500 border border-slate-200" 
                    : "rounded-3xl overflow-hidden bg-gradient-to-b from-white to-slate-50 aspect-4/3 w-full",
                isMe && !isOverlay ? "border-none ring-2 ring-blue-500/30 shadow-[0_0_30px_rgba(59,130,246,0.2)]" : (!isOverlay ? "border border-slate-200 shadow-slate-100 shadow-lg" : "")
            )}
            style={!isOverlay ? { maxWidth: 320 } : {}}
            onMouseEnter={() => setShowToolbar(true)}
            onMouseLeave={() => !isDrawingRef.current && setShowToolbar(false)}
        >
            {/* Overlay Header */}
            {isOverlay && (
                <div className="absolute top-0 left-0 right-0 p-6 z-40 flex items-center justify-between pointer-events-none">
                    <div className="flex items-center gap-3 bg-white/50 backdrop-blur-xl px-4 py-2 rounded-2xl border border-slate-200/50 shadow-sm pointer-events-auto">
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
                        <span className="text-[13px] font-bold text-slate-800 uppercase tracking-widest">Collaborative Canvas</span>
                    </div>
                    <button 
                        onClick={onClose}
                        className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center hover:bg-slate-800 transition-all active:scale-95 shadow-xl pointer-events-auto"
                    >
                        <Undo className="rotate-90" size={20} />
                    </button>
                </div>
            )}

            {/* Layers */}
            <canvas ref={committedCanvasRef} className="absolute inset-0 w-full h-full" style={{ touchAction: "none" }} />
            <canvas 
                ref={activeCanvasRef} 
                className="absolute inset-0 w-full h-full z-10" 
                style={{ touchAction: "none" }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
            />

            {/* Cursors Overlay */}
            {Object.entries(cursors).map(([uid, c]) => (
                <DoodleCursor key={uid} {...c} isEraser={c.tool === "eraser"} />
            ))}

            {/* Toolbar */}
            <div className={cn(
                "absolute bottom-6 left-1/2 -translate-x-1/2 z-30 transition-all duration-300",
                showToolbar || isOverlay ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
            )}>
                <DoodleToolbar 
                    tool={tool} setTool={setTool}
                    color={color} setColor={setColor}
                    brushWidth={brushWidth} setBrushWidth={setBrushWidth}
                    glowEnabled={glowEnabled} setGlowEnabled={setGlowEnabled}
                    handleUndo={handleUndo} handleClear={handleClear}
                    onClose={onClose} onSend={handleActionSend}
                    isUploading={isUploading} isMe={isMe} isOverlay={isOverlay}
                    myCount={myCount} strokeCount={strokeCount} maxStrokes={MAX_STROKES}
                />
            </div>

            {/* Badges */}
            {!isOverlay && (
                <div className="absolute top-3 left-3 z-20 flex items-center gap-2 pointer-events-none">
                    <div className="flex items-center gap-1.5 bg-white/80 backdrop-blur-md border border-slate-100 px-2 py-1 rounded-full shadow-sm">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                        <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Live Canvas</span>
                    </div>
                </div>
            )}

            {strokeCount === 0 && loaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-3">
                    <div className="p-4 rounded-full bg-slate-50 text-slate-300 border border-slate-100 shadow-inner scale-125">
                        <Palette size={32} />
                    </div>
                    <div className="text-center">
                        <span className="text-slate-400 text-[12px] font-bold uppercase tracking-[0.3em] block">Collaborative Space</span>
                        {isOverlay && <span className="text-slate-300 text-[11px] mt-1 block">Pick a color and start drawing</span>}
                    </div>
                </div>
            )}
        </div>
    );
}

