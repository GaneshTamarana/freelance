"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    X,
    ChevronLeft,
    ChevronRight,
    Download,
    ZoomIn,
    ZoomOut,
    RotateCw,
    FileText,
    Loader2,
    AlertCircle,
    Maximize2,
} from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { cn } from "@/lib/utils";
import { downloadFile } from "@/lib/upload-utils";

// ── PDF.js worker ───────────────────────────────────────────────────────────
// Use the locally served worker (copied to /public by scripts/copy-vad.js)
// to avoid CORS blocks from the Cross-Origin-Opener-Policy: same-origin header.
if (typeof window !== 'undefined') {
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
}

// ─────────────────────────────────────────────────────────────────────────────

interface PDFViewerModalProps {
    url: string;
    fileName?: string;
    downloadUrl?: string;
    onClose: () => void;
}

export default function PDFViewerModal({
    url,
    fileName = "Document.pdf",
    downloadUrl,
    onClose,
}: PDFViewerModalProps) {
    const [numPages, setNumPages] = useState<number>(0);
    const [pageNumber, setPageNumber] = useState(1);
    const [scale, setScale] = useState(1.0);
    const [rotation, setRotation] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [mounted, setMounted] = useState(false);
    const [containerWidth, setContainerWidth] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Measure container width for responsive page fit
    useEffect(() => {
        if (!containerRef.current) return;
        const observer = new ResizeObserver((entries) => {
            const width = entries[0]?.contentRect.width ?? 0;
            setContainerWidth(width);
        });
        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    // Close on Escape
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            if (e.key === "ArrowLeft") setPageNumber((p) => Math.max(1, p - 1));
            if (e.key === "ArrowRight") setPageNumber((p) => Math.min(numPages, p + 1));
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [onClose, numPages]);

    // ── Fetch file as Blob for robust loading ────────────────────────────────────
    const [fileBlobUrl, setFileBlobUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!url) return;

        let isMounted = true;
        const fetchFile = async () => {
            setIsLoading(true);
            try {
                // Fetch the URL exactly as provided to maintain signature integrity
                console.log("PDFViewerModal: Fetching PDF binary from:", url);
                
                const response = await fetch(url, {
                    method: 'GET',
                    // No custom headers to avoid CORS preflight failures
                });

                if (!response.ok) {
                    throw new Error(`Server responded with ${response.status} while fetching file binary.`);
                }

                const blob = await response.blob();
                if (isMounted) {
                    const blobUrl = URL.createObjectURL(blob);
                    console.log("PDFViewerModal: Successfully created local Blob URL");
                    setFileBlobUrl(blobUrl);
                    setError(null);
                }
            } catch (err: any) {
                console.error("PDFViewerModal.fetchFile Error:", err);
                if (isMounted) {
                    setError(err.message || "Failed to fetch file binary data");
                    setIsLoading(false);
                }
            }
        };

        fetchFile();

        return () => {
            isMounted = false;
        };
    }, [url]);

    // Separate effect for revoking Blob URLs to avoid memory leaks
    useEffect(() => {
        return () => {
            if (fileBlobUrl) {
                console.log("PDFViewerModal: Revoking Blob URL:", fileBlobUrl);
                URL.revokeObjectURL(fileBlobUrl);
            }
        };
    }, [fileBlobUrl]);

    const onDocumentLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
        setNumPages(numPages);
        setIsLoading(false);
        setError(null);
    }, []);

    const onDocumentLoadError = useCallback((err: Error) => {
        setIsLoading(false);
        setError(err.message || "Failed to load PDF");
    }, []);

    const handleZoomIn = () => setScale((s) => Math.min(s + 0.2, 3.0));
    const handleZoomOut = () => setScale((s) => Math.max(s - 0.2, 0.4));
    const handleRotate = () => setRotation((r) => (r + 90) % 360);

    const goToPrev = () => setPageNumber((p) => Math.max(1, p - 1));
    const goToNext = () => setPageNumber((p) => Math.min(numPages, p + 1));

    // Effective page width considering container constraints and scale
    const pageWidth = containerWidth > 0
        ? Math.min(containerWidth - 48, 900) * scale
        : 800 * scale;

    if (!mounted) return null;

    return createPortal(
        <AnimatePresence>
            <motion.div
                key="pdf-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-9999 flex flex-col bg-black/80 backdrop-blur-md"
                onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
            >
                {/* ── Top Bar ───────────────────────────────────────────── */}
                <motion.div
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.05 }}
                    className="flex items-center justify-between px-4 py-3 bg-slate-900/90 backdrop-blur-xl border-b border-white/10 shrink-0"
                >
                    {/* File Info */}
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0">
                            <FileText size={18} className="text-blue-400" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-white truncate max-w-[280px]">
                                {decodeURIComponent(fileName)}
                            </p>
                            {numPages > 0 && (
                                <p className="text-[11px] text-slate-400">
                                    {numPages} page{numPages !== 1 ? "s" : ""}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center gap-2">
                        {/* Zoom controls */}
                        <div className="hidden sm:flex items-center gap-1 bg-white/5 rounded-xl p-1">
                            <button
                                onClick={handleZoomOut}
                                disabled={scale <= 0.4}
                                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                title="Zoom out"
                            >
                                <ZoomOut size={16} />
                            </button>
                            <span className="text-[12px] font-bold text-slate-300 min-w-[44px] text-center">
                                {Math.round(scale * 100)}%
                            </span>
                            <button
                                onClick={handleZoomIn}
                                disabled={scale >= 3.0}
                                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                title="Zoom in"
                            >
                                <ZoomIn size={16} />
                            </button>
                        </div>

                        {/* Rotate */}
                        <button
                            onClick={handleRotate}
                            className="hidden sm:flex p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-all"
                            title="Rotate 90°"
                        >
                            <RotateCw size={16} />
                        </button>

                        {/* Download */}
                        {downloadUrl && (
                            <button
                                onClick={() => downloadFile(url, fileName)}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[13px] font-semibold transition-all shadow-lg hover:shadow-blue-500/30 active:scale-95 cursor-pointer"
                                title="Download PDF"
                            >
                                <Download size={14} />
                                <span className="hidden sm:inline">Download</span>
                            </button>
                        )}

                        {/* Close */}
                        <button
                            onClick={onClose}
                            className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-all"
                            title="Close (Esc)"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </motion.div>

                {/* ── PDF Scroll Area ────────────────────────────────────── */}
                <div
                    ref={containerRef}
                    className="flex-1 overflow-auto flex flex-col items-center py-6 px-4"
                >
                    {/* Loading skeleton */}
                    {isLoading && !error && (
                        <div className="flex flex-col items-center justify-center gap-4 py-20 text-slate-400">
                            <Loader2 size={36} className="animate-spin text-blue-400" />
                            <p className="text-[14px] font-medium">Loading PDF…</p>
                        </div>
                    )}

                    {/* Error state */}
                    {error && !isLoading && (
                        <div className="flex flex-col items-center justify-center gap-4 py-20 text-slate-400 max-w-sm text-center">
                            <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center">
                                <AlertCircle size={32} className="text-red-400" />
                            </div>
                            <div>
                                <p className="text-[16px] font-bold text-white mb-1">Failed to load PDF</p>
                                <p className="text-[13px] text-slate-400">{error}</p>
                            </div>
                            <button
                                onClick={() => downloadFile(downloadUrl || url, fileName)}
                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-[14px] font-semibold hover:bg-blue-700 transition-all cursor-pointer"
                            >
                                <Download size={16} />
                                Download instead
                            </button>
                        </div>
                    )}

                    {/* Render Document only if we have binary data and no error */}
                    {!error && fileBlobUrl && (
                        <Document
                            file={fileBlobUrl}
                            onLoadSuccess={onDocumentLoadSuccess}
                            onLoadError={onDocumentLoadError}
                            loading={null}
                            className="flex flex-col items-center gap-4"
                        >
                        <motion.div
                            key={pageNumber}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            className="shadow-2xl rounded-xl overflow-hidden bg-white"
                        >
                            <Page
                                pageNumber={pageNumber}
                                width={pageWidth}
                                rotate={rotation}
                                renderTextLayer={true}
                                renderAnnotationLayer={true}
                                loading={
                                    <div
                                        className="bg-white flex items-center justify-center"
                                        style={{ width: pageWidth, height: pageWidth * 1.414 }}
                                    >
                                        <Loader2 size={28} className="animate-spin text-slate-300" />
                                    </div>
                                }
                            />
                        </motion.div>
                        </Document>
                    )}
                </div>

                {/* ── Bottom Pagination Bar ──────────────────────────────── */}
                {numPages > 0 && (
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.1 }}
                        className="flex items-center justify-center gap-3 py-3 px-4 bg-slate-900/90 backdrop-blur-xl border-t border-white/10 shrink-0"
                    >
                        <button
                            onClick={goToPrev}
                            disabled={pageNumber <= 1}
                            className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                            <ChevronLeft size={20} />
                        </button>

                        <div className="flex items-center gap-2 bg-white/5 rounded-xl px-4 py-1.5">
                            <input
                                type="number"
                                min={1}
                                max={numPages}
                                value={pageNumber}
                                onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    if (!isNaN(val) && val >= 1 && val <= numPages) {
                                        setPageNumber(val);
                                    }
                                }}
                                className="w-10 text-center bg-transparent text-white font-bold text-[14px] outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <span className="text-slate-400 text-[14px]">/</span>
                            <span className="text-slate-300 font-medium text-[14px]">{numPages}</span>
                        </div>

                        <button
                            onClick={goToNext}
                            disabled={pageNumber >= numPages}
                            className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </motion.div>
                )}
            </motion.div>
        </AnimatePresence>,
        document.body
    );
}
