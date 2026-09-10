import { AudioRecorder } from "@/features/communication/utils/audio-recorder";
import { useRef, useState } from "react";

export function useAudio() {
    const audioRef = useRef<HTMLAudioElement | null>(null);

    const playAudio = (base64Audio: string) => {
        if (!audioRef.current) return;

        audioRef.current.pause(); // stop current if playing
        audioRef.current.currentTime = 0;

        audioRef.current.src = `data:audio/mp3;base64,${base64Audio}`;
        audioRef.current.play().catch((e) => console.error("Audio playback failed", e));
    };

    const stopAudio = () => {
        if (!audioRef.current) return;

        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current.src = ""; // optional: clears the audio
    };

    return { audioRef, playAudio, stopAudio };
}

export function useListen() {
    const [isRecording, setIsRecording] = useState(false);
    const audioRecorderRef = useRef<AudioRecorder | null>(null);
    // const toggleRecording = async () => {
    //     if (isRecording) {
    //         stopRecording();
    //     } else {
    //         if (!audioRecorderRef.current) {
    //             alert("Audio Recorder is not initialized yet. Please wait a moment or refresh.");
    //             console.error("audioRecorderRef.current is null");
    //             return;
    //         }

    //         try {
    //             console.log("Starting recorder...");
    //             const context = new (window.AudioContext || (window as any).webkitAudioContext)();
    //             if (context.state === 'suspended') {
    //                 await context.resume();
    //             }

    //             await audioRecorderRef.current.start();
    //             console.log("Recorder started.");
    //             setIsRecording(true);
    //             if (socket && userId) {
    //                 console.log('Emitting audio_stream_start');
    //                 socket.emit('audio_stream_start', { userId });
    //             } else if (!userId) {
    //                 console.warn("User ID missing, cannot emit audio_stream_start");
    //             }
    //         } catch (err) {
    //             console.error("Failed to start recording:", err);
    //             alert("Failed to access microphone: " + (err instanceof Error ? err.message : String(err)));
    //         }
    //     }
    // };
}

export function useGeminiLive() {

}