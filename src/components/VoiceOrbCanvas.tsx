import { useEffect, useRef } from 'react';

export type OrbStatus = 'idle' | 'listening' | 'speaking' | 'warning' | 'complete';

interface VoiceOrbCanvasProps {
  status: OrbStatus;
  size?: number;
  voiceLevel?: number;
  voiceDetected?: boolean;
}

/**
 * Fault-isolated 2D Canvas Voice Orb visualizer.
 * - Caps devicePixelRatio at <= 2
 * - Draws on-demand when idle/complete (zero idle CPU burn)
 * - Throttles active listening/speaking animation to ~24fps and pauses when hidden
 * - Reacts to live microphone voice amplitude (voiceLevel 0..1) and speech detection
 * - Respects prefers-reduced-motion
 */
export function VoiceOrbCanvas({
  status,
  size = 132,
  voiceLevel = 0,
  voiceDetected = false,
}: VoiceOrbCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const voiceLevelRef = useRef<number>(voiceLevel);
  const voiceDetectedRef = useRef<boolean>(voiceDetected);

  voiceLevelRef.current = voiceLevel;
  voiceDetectedRef.current = voiceDetected;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isAnimated =
      !reducedMotion && (status === 'listening' || status === 'speaking' || status === 'warning');

    let rafId = 0;
    let phase = 0;
    let lastDraw = 0;

    const paletteFor = (mode: OrbStatus, activeVoice: boolean) => {
      switch (mode) {
        case 'listening':
          return {
            core: '#C85A3A',
            ring: activeVoice ? 'rgba(200, 90, 58, 0.34)' : 'rgba(200, 90, 58, 0.22)',
            outer: activeVoice ? 'rgba(200, 90, 58, 0.16)' : 'rgba(200, 90, 58, 0.09)',
          };
        case 'speaking':
          return { core: '#1B7A56', ring: 'rgba(27, 122, 86, 0.24)', outer: 'rgba(27, 122, 86, 0.10)' };
        case 'warning':
          return { core: '#B4690E', ring: 'rgba(180, 105, 14, 0.26)', outer: 'rgba(180, 105, 14, 0.10)' };
        case 'complete':
          return { core: '#1B7A56', ring: 'rgba(27, 122, 86, 0.18)', outer: 'rgba(27, 122, 86, 0.08)' };
        default:
          return { core: '#4D535E', ring: 'rgba(21, 24, 28, 0.12)', outer: 'rgba(21, 24, 28, 0.05)' };
      }
    };

    const drawFrame = () => {
      if (!ctx) return;
      const liveLevel = status === 'listening' ? Math.max(0, Math.min(1, voiceLevelRef.current)) : 0;
      const activeVoice = status === 'listening' && (voiceDetectedRef.current || liveLevel > 0.12);
      const colors = paletteFor(status, activeVoice);
      const cx = size / 2;
      const cy = size / 2;

      ctx.clearRect(0, 0, size, size);

      const amp = !isAnimated
        ? 0
        : status === 'listening'
          ? 5.5 + liveLevel * 8.5 + (activeVoice ? 2.5 : 0)
          : status === 'speaking'
            ? 5.5
            : 4.5;

      // Outer archival compass ring
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
      ctx.strokeStyle = activeVoice ? 'rgba(200, 90, 58, 0.32)' : 'rgba(21, 24, 28, 0.11)';
      ctx.lineWidth = activeVoice ? 1.5 : 1;
      ctx.stroke();

      // Organic outer acoustic wave ring
      ctx.beginPath();
      const baseOuter = size * 0.34 + liveLevel * 4;
      const points = 48;
      for (let i = 0; i <= points; i++) {
        const angle = (i / points) * Math.PI * 2;
        const wave =
          Math.sin(angle * 3 + phase * 1.4) * (amp * 0.65) +
          Math.cos(angle * 5 - phase * 1.1) * (amp * 0.35);
        const r = baseOuter + wave;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = colors.outer;
      ctx.fill();

      // Mid pulse ring
      ctx.beginPath();
      const midR = size * 0.27 + (isAnimated ? Math.sin(phase) * (amp * 0.45) + liveLevel * 3 : 0);
      ctx.arc(cx, cy, midR, 0, Math.PI * 2);
      ctx.fillStyle = colors.ring;
      ctx.fill();

      // Inner solid core
      const coreR = size * 0.2;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fillStyle = colors.core;
      ctx.fill();

      // 5 tactile voice waveform bars inside core
      const barCount = 5;
      const barWidth = 3;
      const barGap = 4;
      const totalWidth = barCount * barWidth + (barCount - 1) * barGap;
      const startX = cx - totalWidth / 2;

      ctx.fillStyle = '#FCFBF8';
      for (let i = 0; i < barCount; i++) {
        const distFromCenter = Math.abs(i - 2);
        const baseH = 9 - distFromCenter * 2;
        const listenBoost = 10 + liveLevel * 12 + (activeVoice ? 3 : 0);
        const dynamicH = !isAnimated
          ? baseH
          : baseH + Math.abs(Math.sin(phase * 1.6 + i * 0.9)) * (status === 'listening' ? listenBoost : 10);
        const x = startX + i * (barWidth + barGap);
        const y = cy - dynamicH / 2;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, dynamicH, 2);
        ctx.fill();
      }
    };

    drawFrame();

    if (!isAnimated) {
      return;
    }

    const tick = (now: number) => {
      if (!document.hidden && now - lastDraw >= 42) {
        lastDraw = now;
        phase += status === 'listening' ? 0.18 : 0.14;
        drawFrame();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [size, status]);

  return (
    <div
      className="relative flex items-center justify-center select-none"
      data-testid="voice-orb"
      data-orb-status={status}
      data-voice-detected={voiceDetected ? 'true' : 'false'}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="block"
      />
    </div>
  );
}
