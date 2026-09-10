export type AudioChunkHandler = (chunk: ArrayBuffer) => void;

export interface AudioRecorderOptions {
    targetSampleRate?: number; // default 16000
    bufferSize?: number; // fallback only (ScriptProcessor)
    debug?: boolean;
}

export class AudioRecorder {
    private context: AudioContext | null = null;
    private stream: MediaStream | null = null;
    private input: MediaStreamAudioSourceNode | null = null;
    private workletNode: AudioWorkletNode | null = null;

    private onAudio: AudioChunkHandler;
    private isRecording = false;

    private targetSampleRate: number;
    private debug: boolean;

    constructor(onAudio: AudioChunkHandler, options: AudioRecorderOptions = {}) {
        this.onAudio = onAudio;
        this.targetSampleRate = options.targetSampleRate ?? 16000;
        this.debug = options.debug ?? false;
    }

    getStream(): MediaStream | null {
        return this.stream;
    }

    async start() {
        if (this.isRecording) return;

        // 1) Mic - Try optimal constraints first, then fallback
        try {
            this.stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                },
            });
        } catch (error) {
            console.warn("Optimal audio constraints failed, trying fallback:", error);
            // Fallback: minimal constraints
            this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }

        // 2) AudioContext
        this.context = new AudioContext({ latencyHint: "interactive" });

        if (this.context.state === "suspended") {
            await this.context.resume();
        }

        this.input = this.context.createMediaStreamSource(this.stream);

        // 3) AudioWorklet support check
        if (!this.context.audioWorklet) {
            throw new Error("AudioWorklet is not supported in this browser.");
        }

        // 4) Load inline worklet module
        const workletUrl = this.createWorkletURL();
        await this.context.audioWorklet.addModule(workletUrl);
        URL.revokeObjectURL(workletUrl);

        // 5) Create node
        this.workletNode = new AudioWorkletNode(this.context, "pcm-capture");

        // 6) Receive Float32 frames from worklet
        this.workletNode.port.onmessage = (event: MessageEvent) => {
            if (!this.isRecording) return;

            const float32 = event.data as Float32Array;

            // Convert to 16k PCM16
            const pcm16 = this.toPCM16(float32, this.context!.sampleRate, this.targetSampleRate);

            if (this.debug) {
                const rms = this.calculateRMS(pcm16);
                if (Math.random() < 0.02) {
                    console.log("[AudioRecorder] Client RMS:", rms.toFixed(2));
                }
            }

            // IMPORTANT: pcm16.buffer is ArrayBufferLike in TS, cast safely
            this.onAudio(pcm16.buffer as ArrayBuffer);
        };

        // 7) Connect graph
        this.input.connect(this.workletNode);

        // Keep alive (some browsers need this)
        this.workletNode.connect(this.context.destination);

        this.isRecording = true;

        if (this.debug) {
            console.log("[AudioRecorder] Started (AudioWorklet)");
            console.log("[AudioRecorder] Context sampleRate:", this.context.sampleRate);
        }
    }

    stop() {
        this.isRecording = false;

        try {
            this.workletNode?.disconnect();
        } catch { }
        try {
            this.input?.disconnect();
        } catch { }

        this.workletNode = null;
        this.input = null;

        if (this.stream) {
            this.stream.getTracks().forEach((t) => t.stop());
            this.stream = null;
        }

        if (this.context) {
            this.context.close();
            this.context = null;
        }
    }

    // -------------------------
    // Worklet code
    // -------------------------
    private createWorkletURL(): string {
        const code = `
      class PCMCaptureProcessor extends AudioWorkletProcessor {
        constructor() {
          super();
          this.bufferSize = 1600; // 100ms chunk at 16000Hz
          this.buffer = new Float32Array(this.bufferSize);
          this.offset = 0;
        }
        process(inputs) {
          const input = inputs[0];
          if (!input || !input[0]) return true;

          const channel = input[0];
          
          for (let i = 0; i < channel.length; i++) {
             this.buffer[this.offset] = channel[i];
             this.offset++;
             if (this.offset >= this.bufferSize) {
                 this.port.postMessage(this.buffer.slice(0));
                 this.offset = 0;
              }
          }

          return true;
        }
      }

      registerProcessor("pcm-capture", PCMCaptureProcessor);
    `;

        const blob = new Blob([code], { type: "application/javascript" });
        return URL.createObjectURL(blob);
    }

    // -------------------------
    // Conversion helpers
    // -------------------------
    private toPCM16(input: Float32Array, inRate: number, outRate: number): Int16Array {
        const resampled = inRate === outRate ? input : this.downsample(input, inRate, outRate);
        return this.floatTo16(resampled);
    }

    private downsample(buffer: Float32Array, inRate: number, outRate: number): Float32Array {
        if (outRate > inRate) throw new Error("outRate must be <= inRate");

        const ratio = inRate / outRate;
        const newLength = Math.round(buffer.length / ratio);
        const result = new Float32Array(newLength);

        let offsetResult = 0;
        let offsetBuffer = 0;

        while (offsetResult < result.length) {
            const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);

            let sum = 0;
            let count = 0;

            for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
                sum += buffer[i];
                count++;
            }

            result[offsetResult] = count > 0 ? sum / count : 0;
            offsetResult++;
            offsetBuffer = nextOffsetBuffer;
        }

        return result;
    }

    private floatTo16(buffer: Float32Array): Int16Array {
        const out = new Int16Array(buffer.length);

        for (let i = 0; i < buffer.length; i++) {
            const s = Math.max(-1, Math.min(1, buffer[i]));
            out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }

        return out;
    }

    private calculateRMS(int16: Int16Array): number {
        let sum = 0;
        for (let i = 0; i < int16.length; i++) {
            const v = int16[i];
            sum += v * v;
        }
        return Math.sqrt(sum / int16.length);
    }
}
