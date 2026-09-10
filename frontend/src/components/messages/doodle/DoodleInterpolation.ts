import { StrokePoint, Stroke, CANVAS_W, CANVAS_H } from "./DoodleTypes";

export function catmullRomPoints(pts: StrokePoint[], segments = 8): StrokePoint[] {
    if (pts.length < 3) return pts;
    const result: StrokePoint[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[Math.min(pts.length - 1, i + 1)];
        const p3 = pts[Math.min(pts.length - 1, i + 2)];
        for (let t = 0; t < segments; t++) {
            const tt = t / segments;
            const tt2 = tt * tt;
            const tt3 = tt2 * tt;
            const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * tt + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * tt2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * tt3);
            const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * tt + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * tt2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * tt3);
            result.push({ x, y });
        }
    }
    result.push(pts[pts.length - 1]);
    return result;
}

export function drawStrokeOnCtx(ctx: CanvasRenderingContext2D, stroke: Stroke, scaleX: number, scaleY: number) {
    if (!stroke.points || stroke.points.length === 0) return;
    const smoothed = catmullRomPoints(stroke.points);

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = stroke.width * scaleX;

    if (stroke.tool === "eraser") {
        ctx.globalCompositeOperation = "destination-out";
        ctx.strokeStyle = "rgba(0,0,0,1)";
        ctx.shadowBlur = 0;
    } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = stroke.color;
        if (stroke.glow !== false) {
            ctx.shadowBlur = (stroke.width * scaleX) * 4;
            ctx.shadowColor = stroke.color;
        } else {
            ctx.shadowBlur = 0;
        }
    }

    ctx.beginPath();
    ctx.moveTo(smoothed[0].x * scaleX, smoothed[0].y * scaleY);
    for (let i = 1; i < smoothed.length; i++) {
        ctx.lineTo(smoothed[i].x * scaleX, smoothed[i].y * scaleY);
    }
    ctx.stroke();
    ctx.restore();
}
