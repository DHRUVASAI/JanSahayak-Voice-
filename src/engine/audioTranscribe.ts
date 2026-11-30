/**
 * Microphone audio clip recorder for server-side `gemini-3.5-transcribe`.
 * Works across all modern browsers (including Firefox and noisy rural lines where
 * browser Web Speech Recognition fails or is unsupported).
 */

export interface RecordedAudioClip {
  audioBase64: string;
  mimeType: string;
  durationMs: number;
}

export interface AudioClipRecorderHandle {
  stopAndEncode: () => Promise<RecordedAudioClip>;
  cancel: () => void;
}

export function isAudioClipRecordingSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

function pickSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const candidate of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return 'audio/webm';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx >= 0) {
        resolve(result.slice(commaIdx + 1));
      } else {
        reject(new Error('Failed to encode audio clip.'));
      }
    };
    reader.onerror = () => reject(new Error('Audio read error.'));
    reader.readAsDataURL(blob);
  });
}

export async function startAudioClipRecording(options?: {
  onLevel?: (level: number, voiceActive: boolean) => void;
}): Promise<AudioClipRecorderHandle> {
  if (!isAudioClipRecordingSupported()) {
    throw new Error('Microphone recording is not supported in this browser.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const chosenMime = pickSupportedAudioMimeType();
  const baseMime = chosenMime.split(';')[0] || 'audio/webm';
  const recorder = new MediaRecorder(stream, chosenMime ? { mimeType: chosenMime } : undefined);
  const chunks: Blob[] = [];
  const startedAt = Date.now();

  let vadCleanup: (() => void) | null = null;
  if (options?.onLevel) {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        let active = true;
        let rafId = 0;
        let lastEmit = 0;
        const sample = (now: number) => {
          if (!active) return;
          if (now - lastEmit >= 60) {
            lastEmit = now;
            analyser.getByteTimeDomainData(dataArray);
            let sumSq = 0;
            for (let i = 0; i < dataArray.length; i++) {
              const centered = (dataArray[i] - 128) / 128;
              sumSq += centered * centered;
            }
            const rms = Math.sqrt(sumSq / dataArray.length);
            const normalized = Math.min(1, rms * 4.5);
            options.onLevel?.(normalized, normalized > 0.1);
          }
          rafId = window.requestAnimationFrame(sample);
        };
        rafId = window.requestAnimationFrame(sample);
        vadCleanup = () => {
          active = false;
          window.cancelAnimationFrame(rafId);
          try {
            source.disconnect();
            void ctx.close();
          } catch {
            // ignore
          }
          options.onLevel?.(0, false);
        };
      }
    } catch {
      // optional VAD meter failure should never block recording
    }
  }

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.start(200);

  const cleanupStreams = () => {
    vadCleanup?.();
    vadCleanup = null;
    stream.getTracks().forEach((track) => track.stop());
  };

  return {
    stopAndEncode: () =>
      new Promise<RecordedAudioClip>((resolve, reject) => {
        if (recorder.state === 'inactive') {
          cleanupStreams();
          reject(new Error('Recording already stopped.'));
          return;
        }
        recorder.onstop = async () => {
          try {
            const blob = new Blob(chunks, { type: baseMime });
            cleanupStreams();
            const audioBase64 = await blobToBase64(blob);
            resolve({
              audioBase64,
              mimeType: baseMime,
              durationMs: Date.now() - startedAt,
            });
          } catch (err) {
            cleanupStreams();
            reject(err);
          }
        };
        recorder.onerror = () => {
          cleanupStreams();
          reject(new Error('Audio recorder encountered an error.'));
        };
        recorder.stop();
      }),
    cancel: () => {
      try {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      } catch {
        // ignore
      }
      cleanupStreams();
    },
  };
}
