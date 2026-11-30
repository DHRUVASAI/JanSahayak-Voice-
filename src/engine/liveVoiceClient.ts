import { GroundingSource, SupportedLanguage } from '../types/welfare';

export interface LiveExtractedFactsPayload {
  age?: number;
  gender?: string;
  village?: string;
  district?: string;
  state?: string;
  occupation?: string;
  incomeBand?: string;
  documents?: string[];
  disabilityUdid?: string;
  category?: string;
}

export interface LiveVoiceClientCallbacks {
  onStatusChange?: (status: 'connecting' | 'connected' | 'disconnected') => void;
  onSpeakingChange?: (speaking: boolean) => void;
  onVoiceLevel?: (level: number, active: boolean) => void;
  onInputTranscript?: (text: string) => void;
  onOutputTranscript?: (text: string) => void;
  onFactsExtracted?: (facts: LiveExtractedFactsPayload) => void;
  onSearchSources?: (sources: GroundingSource[]) => void;
  onError?: (message: string) => void;
}

export interface LiveVoiceSessionHandle {
  setMicMuted: (muted: boolean) => void;
  setSpeakerMuted: (muted: boolean) => void;
  sendText: (text: string) => void;
  disconnect: () => void;
}

const INPUT_SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;

function float32ToBase64Pcm16(float32: Float32Array): string {
  const bytes = new Uint8Array(float32.length * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const byteLen = binary.length - (binary.length % 2);
  const bytes = new Uint8Array(byteLen);
  for (let i = 0; i < byteLen; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = byteLen / 2;
  const float32 = new Float32Array(new ArrayBuffer(sampleCount * 4));
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

/**
 * Full-duplex WebSocket + Web Audio client bridged to server-side `gemini-3.8-live`.
 * - Captures microphone audio at 16kHz PCM little-endian and streams via `sendRealtimeInput`.
 * - Plays back model audio at 24kHz PCM with gapless `nextStartTime` scheduling.
 * - Supports instant barge-in interruption (`interrupted: true`), live transcripts,
 *   and real-time 8-Fact Ledger synchronization via Gemini Live tool calls.
 */
export async function connectLiveVoiceSession(params: {
  language: SupportedLanguage;
  micMuted?: boolean;
  speakerMuted?: boolean;
  callbacks: LiveVoiceClientCallbacks;
}): Promise<LiveVoiceSessionHandle> {
  const { language, callbacks } = params;
  let micMuted = Boolean(params.micMuted);
  let speakerMuted = Boolean(params.speakerMuted);
  let closed = false;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is not supported in this browser.');
  }

  callbacks.onStatusChange?.('connecting');

  // Output AudioContext strictly at 24kHz for Gemini Live native audio output
  const outputAudioCtx = new AudioCtx({ sampleRate: OUTPUT_SAMPLE_RATE });
  if (outputAudioCtx.state === 'suspended') {
    await outputAudioCtx.resume().catch(() => {});
  }

  let inputAudioCtx: AudioContext | null = null;
  let mediaStream: MediaStream | null = null;
  let processorNode: ScriptProcessorNode | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;

  let nextStartTime = 0;
  let activeSources: AudioBufferSourceNode[] = [];
  let speakingResetTimer: number | null = null;

  const clearOutputQueue = () => {
    if (speakingResetTimer !== null) {
      window.clearTimeout(speakingResetTimer);
      speakingResetTimer = null;
    }
    for (const src of activeSources) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    activeSources = [];
    nextStartTime = 0;
    callbacks.onSpeakingChange?.(false);
  };

  const scheduleOutputPcm = (base64Pcm: string) => {
    if (closed || speakerMuted) return;
    if (outputAudioCtx.state === 'suspended') {
      void outputAudioCtx.resume();
    }
    const float32 = base64Pcm16ToFloat32(base64Pcm);
    if (float32.length === 0) return;

    const audioBuffer = outputAudioCtx.createBuffer(1, float32.length, OUTPUT_SAMPLE_RATE);
    audioBuffer.copyToChannel(float32, 0);

    const src = outputAudioCtx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(outputAudioCtx.destination);

    const now = outputAudioCtx.currentTime;
    if (nextStartTime < now + 0.02) {
      nextStartTime = now + 0.02;
    }

    src.start(nextStartTime);
    nextStartTime += audioBuffer.duration;
    activeSources.push(src);
    callbacks.onSpeakingChange?.(true);

    if (speakingResetTimer !== null) {
      window.clearTimeout(speakingResetTimer);
    }
    const remainingMs = Math.max(120, Math.ceil((nextStartTime - outputAudioCtx.currentTime) * 1000) + 120);
    speakingResetTimer = window.setTimeout(() => {
      activeSources = activeSources.filter((item) => item !== src);
      if (outputAudioCtx.currentTime >= nextStartTime - 0.05) {
        callbacks.onSpeakingChange?.(false);
      }
    }, remainingMs);
  };

  const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${wsProto}//${window.location.host}/api/live-voice?lang=${encodeURIComponent(language)}`;
  const ws = new WebSocket(wsUrl);

  const cleanupAll = () => {
    if (closed) return;
    closed = true;
    clearOutputQueue();
    callbacks.onVoiceLevel?.(0, false);
    callbacks.onStatusChange?.('disconnected');

    try {
      processorNode?.disconnect();
      sourceNode?.disconnect();
    } catch {
      // ignore
    }
    processorNode = null;
    sourceNode = null;

    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    if (inputAudioCtx && inputAudioCtx.state !== 'closed') {
      void inputAudioCtx.close().catch(() => {});
    }
    if (outputAudioCtx.state !== 'closed') {
      void outputAudioCtx.close().catch(() => {});
    }
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
      try {
        ws.close();
      } catch {
        // ignore
      }
    }
  };

  const startMicPipeline = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      callbacks.onError?.('Microphone unavailable — you can still type messages into Live AI Voice below.');
      return;
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed) {
        mediaStream.getTracks().forEach((t) => t.stop());
        return;
      }
      inputAudioCtx = new AudioCtx({ sampleRate: INPUT_SAMPLE_RATE });
      sourceNode = inputAudioCtx.createMediaStreamSource(mediaStream);
      processorNode = inputAudioCtx.createScriptProcessor(4096, 1, 1);

      let lastMeterEmit = 0;
      processorNode.onaudioprocess = (event) => {
        if (closed || micMuted || ws.readyState !== WebSocket.OPEN) {
          callbacks.onVoiceLevel?.(0, false);
          return;
        }
        const channelData = event.inputBuffer.getChannelData(0);
        let sumSq = 0;
        for (let i = 0; i < channelData.length; i++) {
          sumSq += channelData[i] * channelData[i];
        }
        const rms = Math.sqrt(sumSq / channelData.length);
        const now = performance.now();
        if (now - lastMeterEmit >= 75) {
          lastMeterEmit = now;
          const level = Math.min(1, rms * 5.2);
          callbacks.onVoiceLevel?.(level, level > 0.1);
        }

        const base64Audio = float32ToBase64Pcm16(channelData);
        ws.send(JSON.stringify({ type: 'audio', data: base64Audio }));
      };

      sourceNode.connect(processorNode);
      processorNode.connect(inputAudioCtx.destination);
    } catch {
      callbacks.onError?.('Microphone permission denied — allow mic access or type below in Live AI Voice.');
    }
  };

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const finishResolve = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    const finishReject = (err: Error) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          type?: string;
          audio?: string;
          text?: string;
          facts?: LiveExtractedFactsPayload;
          sources?: GroundingSource[];
          message?: string;
        };

        if (msg.type === 'ready') {
          callbacks.onStatusChange?.('connected');
          void startMicPipeline();
          finishResolve();
        } else if (msg.type === 'audio' && msg.audio) {
          scheduleOutputPcm(msg.audio);
        } else if (msg.type === 'interrupted') {
          clearOutputQueue();
        } else if (msg.type === 'input_transcript' && msg.text) {
          callbacks.onInputTranscript?.(msg.text);
        } else if (msg.type === 'output_transcript' && msg.text) {
          callbacks.onOutputTranscript?.(msg.text);
        } else if (msg.type === 'facts_extracted' && msg.facts) {
          callbacks.onFactsExtracted?.(msg.facts);
        } else if (msg.type === 'search_sources' && Array.isArray(msg.sources)) {
          callbacks.onSearchSources?.(msg.sources);
        } else if (msg.type === 'error') {
          const errMsg = msg.message || 'Live voice session error.';
          callbacks.onError?.(errMsg);
          finishReject(new Error(errMsg));
        }
      } catch {
        // ignore malformed frame
      }
    };

    ws.onerror = () => {
      const err = new Error('Could not connect to Live AI Voice WebSocket.');
      callbacks.onError?.(err.message);
      cleanupAll();
      finishReject(err);
    };

    ws.onclose = () => {
      cleanupAll();
      finishReject(new Error('Live AI Voice session closed.'));
    };
  });

  return {
    setMicMuted: (muted: boolean) => {
      micMuted = muted;
      if (muted) callbacks.onVoiceLevel?.(0, false);
    },
    setSpeakerMuted: (muted: boolean) => {
      speakerMuted = muted;
      if (muted) clearOutputQueue();
    },
    sendText: (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || closed || ws.readyState !== WebSocket.OPEN) return;
      ws.send(JSON.stringify({ type: 'text', text: trimmed }));
    },
    disconnect: () => {
      cleanupAll();
    },
  };
}
