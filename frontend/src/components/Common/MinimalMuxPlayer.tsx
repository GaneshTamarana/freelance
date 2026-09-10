import React from 'react';
import dynamic from 'next/dynamic';

const MuxPlayer = dynamic(() => import('@mux/mux-player-react'), {
    ssr: false,
    loading: () => <div className="w-full h-full bg-slate-900 animate-pulse flex items-center justify-center text-white/20 text-[10px] font-bold uppercase tracking-widest">Loading...</div>
});

interface VideoSource {
    type: 'mux';
    playbackId: string;
    url?: string;
}

interface MinimalMuxPlayerProps {
    source: VideoSource | null;
    autoPlay?: boolean;
    className?: string;
}

// Improved error handling - suppress only spurious warnings, but log critical HLS errors
if (typeof window !== 'undefined') {
    const originalError = console.error;
    const originalWarn = console.warn;

    console.error = (...args: any[]) => {
        const isForbidden = args.some(arg => {
            try {
                const s = String(arg || '');
                // Only suppress truly benign errors, NOT HLS playback failures
                return s.includes('Canceled') || 
                       s.includes('canceled');
            } catch (e) {
                return false;
            }
        });

        if (!isForbidden) {
            originalError.apply(console, args);
        }
    };

    console.warn = (...args: any[]) => {
        const isForbidden = args.some(arg => {
            try {
                const s = String(arg || '');
                // Only suppress truly benign warnings
                return s.includes('Deprecated');
            } catch (e) {
                return false;
            }
        });

        if (!isForbidden) {
            originalWarn.apply(console, args);
        }
    };
}

const MinimalMuxPlayer: React.FC<MinimalMuxPlayerProps> = ({
    source,
    autoPlay = false,
    className = ""
}) => {
    if (!source || source.type !== 'mux' || !source.playbackId) {
        return (
            <div className={`flex items-center justify-center bg-gray-900 ${className}`}>
                <p className="text-white">No video available</p>
            </div>
        );
    }

    return (
        <div className={`w-full h-full ${className}`} style={{ transform: 'translate3d(0,0,0)', backfaceVisibility: 'hidden' }}>
            <MuxPlayer
                playbackId={source.playbackId}
                streamType="on-demand"
                autoPlay={autoPlay}
                muted={false}
                playsInline
                className="w-full h-full"
                style={{
                    transform: 'translate3d(0,0,0)',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                } as any}
            />
        </div>
    );
};

export default MinimalMuxPlayer;

