export interface StrokePoint {
    x: number;
    y: number;
    pressure?: number;
}

export interface Stroke {
    strokeId: string;
    userId: string;
    points: StrokePoint[];
    color: string;
    width: number;
    tool: "pen" | "eraser";
    glow?: boolean;
}

export interface CursorData {
    x: number;
    y: number;
    name: string;
    color: string;
    tool: string;
}

export const CANVAS_W = 400;
export const CANVAS_H = 300;
export const MAX_STROKES = 500;
export const CURSOR_THROTTLE_MS = 33;
export const CURSOR_TIMEOUT_MS = 3000;

export const COLORS = [
    "#1E293B", "#EF4444", "#22C55E", "#3B82F6", "#F59E0B", "#A855F7", "#06B6D4", "#EC4899",
];

export const WIDTHS = [
    { label: 'thin', value: 2 },
    { label: 'medium', value: 4 },
    { label: 'thick', value: 8 }
];
