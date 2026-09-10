import { useState, useRef, useCallback, useEffect } from 'react';

interface VoiceRecorderOptions {
    onStop: (blob: Blob, duration: number) => void;
    maxDuration?: number; // In milliseconds
}

export const useVoiceRecorder = ({ onStop, maxDuration = 120000 }: VoiceRecorderOptions) => {
    const [isRecording, setIsRecording] = useState(false);
    const [duration, setDuration] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isLocked, setIsLocked] = useState(false);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const startTimeRef = useRef<number>(0);
    const pausedTimeRef = useRef<number>(0);
    const totalPausedTimeRef = useRef<number>(0);

    // Use a ref for isPaused so the setInterval closure always reads current value
    const isPausedRef = useRef(false);

    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

    const stopRecording = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
        }
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        setIsRecording(false);
        setIsLocked(false);
        setIsPaused(false);
        isPausedRef.current = false;
    }, []);

    const startRecording = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                }
            });

            streamRef.current = stream;

            // Setup Web Audio API for live visualization
            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
            const analyser = audioContext.createAnalyser();
            analyser.fftSize = 256;
            const source = audioContext.createMediaStreamSource(stream);
            source.connect(analyser);

            audioContextRef.current = audioContext;
            analyserRef.current = analyser;
            sourceRef.current = source;

            // Pick the best supported mime type
            const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : MediaRecorder.isTypeSupported('audio/webm')
                    ? 'audio/webm'
                    : 'audio/ogg;codecs=opus';

            const mediaRecorder = new MediaRecorder(stream, { mimeType });

            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunksRef.current.push(e.data);
                }
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(chunksRef.current, { type: mimeType });
                const finalDuration = Date.now() - startTimeRef.current - totalPausedTimeRef.current;
                onStop(audioBlob, finalDuration);

                // Stop all tracks to release mic
                stream.getTracks().forEach(track => track.stop());

                // Cleanup audio context
                if (audioContext.state !== 'closed') {
                    audioContext.close();
                }
                analyserRef.current = null;
            };

            mediaRecorder.start();
            setIsRecording(true);
            setIsPaused(false);
            setIsLocked(false);
            setDuration(0);
            startTimeRef.current = Date.now();
            totalPausedTimeRef.current = 0;
            isPausedRef.current = false;

            // Use ref-based isPaused check to avoid stale closure
            timerRef.current = setInterval(() => {
                if (!isPausedRef.current) {
                    setDuration(prev => {
                        const newDuration = prev + 100;
                        if (newDuration >= maxDuration) {
                            stopRecording();
                            return maxDuration;
                        }
                        return newDuration;
                    });
                }
            }, 100);

        } catch (error) {
            console.error('Error starting recording:', error);
            alert('Could not access microphone. Please check your permissions.');
        }
    }, [onStop, maxDuration, stopRecording]);

    const pauseRecording = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.pause();
            setIsPaused(true);
            isPausedRef.current = true;
            pausedTimeRef.current = Date.now();
        }
    }, []);

    const resumeRecording = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
            mediaRecorderRef.current.resume();
            setIsPaused(false);
            isPausedRef.current = false;
            totalPausedTimeRef.current += (Date.now() - pausedTimeRef.current);
        }
    }, []);

    const lockRecording = useCallback(() => {
        setIsLocked(true);
        if (navigator.vibrate) navigator.vibrate(50);
    }, []);

    const cancelRecording = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            // Override onstop to skip sending
            mediaRecorderRef.current.onstop = () => {
                if (streamRef.current) {
                    streamRef.current.getTracks().forEach(track => track.stop());
                }
                if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                    audioContextRef.current.close();
                }
                analyserRef.current = null;
            };
            mediaRecorderRef.current.stop();
        }
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        setIsRecording(false);
        setIsLocked(false);
        setIsPaused(false);
        setDuration(0);
        isPausedRef.current = false;
    }, []);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                audioContextRef.current.close();
            }
        };
    }, []);

    return {
        isRecording,
        isPaused,
        isLocked,
        duration,
        analyser: analyserRef.current,
        startRecording,
        stopRecording,
        pauseRecording,
        resumeRecording,
        lockRecording,
        cancelRecording
    };
};
