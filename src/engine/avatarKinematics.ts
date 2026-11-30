export type AvatarModelId = 'ananya' | 'raghavendra' | 'meera' | 'arjun';
export type AvatarCameraPreset = 'portrait' | 'studio' | 'angle';
export type AvatarLightingPreset = 'morning' | 'terracotta' | 'archival';
export type AvatarStatus = 'idle' | 'listening' | 'speaking' | 'warning' | 'complete';

export interface FaceLandmarks {
  headCenter: [number, number];
  leftEye: [number, number];
  rightEye: [number, number];
  eyeRadiusX: number;
  eyeRadiusY: number;
  noseTip: [number, number];
  mouthCenter: [number, number];
  mouthHalfWidth: number;
  mouthThickness: number;
  chinY: number;
  eyelidColor: [number, number, number];
  skinSheenHex: string;
}

export interface AvatarModelConfig {
  id: AvatarModelId;
  name: string;
  shortName: string;
  role: string;
  attireNote: string;
  gender: 'female' | 'male';
  portraitUrl: string;
  accentHex: string;
  landmarks: FaceLandmarks;
}

export interface CameraPresetConfig {
  id: AvatarCameraPreset;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export interface LightingPresetConfig {
  id: AvatarLightingPreset;
  label: string;
  backgroundHex: string;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  rimPosition: [number, number, number];
}

export interface AvatarKinematicsInput {
  timeSec: number;
  status: AvatarStatus;
  voiceLevel: number;
  voiceDetected: boolean;
  speakingText: string;
  previewTalking: boolean;
  pointerX: number;
  pointerY: number;
  blinkOffsetSec?: number;
}

export interface AvatarKinematicsFrame {
  mouthOpen: number;
  mouthWide: number;
  jawDrop: number;
  blink: number;
  smile: number;
  browLift: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  breathY: number;
  ringEnergy: number;
}

/**
 * Calibrated photorealistic Indian welfare mediator 3D models.
 * UV coordinates follow WebGL convention: u in [0..1] left->right, v in [0..1] bottom->top.
 */
export const AVATAR_MODELS: readonly AvatarModelConfig[] = [
  {
    id: 'ananya',
    name: 'Ananya Devi',
    shortName: 'Ananya',
    role: 'Senior Civic Mediator',
    attireNote: 'Pochampally Handloom Saree',
    gender: 'female',
    portraitUrl: '/src/assets/images/avatar_ananya_devi_1795976995190.jpg',
    accentHex: '#C85A3A',
    landmarks: {
      headCenter: [0.502, 0.62],
      leftEye: [0.422, 0.63],
      rightEye: [0.583, 0.63],
      eyeRadiusX: 0.044,
      eyeRadiusY: 0.02,
      noseTip: [0.503, 0.545],
      mouthCenter: [0.504, 0.48],
      mouthHalfWidth: 0.072,
      mouthThickness: 0.021,
      chinY: 0.365,
      eyelidColor: [0.69, 0.51, 0.38],
      skinSheenHex: '#E0B495',
    },
  },
  {
    id: 'raghavendra',
    name: 'Raghavendra Rao',
    shortName: 'Raghavendra',
    role: 'Gramin Welfare Officer',
    attireNote: 'Khadi Nehru Vest & Glasses',
    gender: 'male',
    portraitUrl: '/src/assets/images/avatar_raghavendra_rao_1795976996370.jpg',
    accentHex: '#1B7A56',
    landmarks: {
      headCenter: [0.506, 0.665],
      leftEye: [0.435, 0.678],
      rightEye: [0.578, 0.68],
      eyeRadiusX: 0.041,
      eyeRadiusY: 0.018,
      noseTip: [0.508, 0.592],
      mouthCenter: [0.508, 0.531],
      mouthHalfWidth: 0.066,
      mouthThickness: 0.018,
      chinY: 0.43,
      eyelidColor: [0.61, 0.43, 0.31],
      skinSheenHex: '#D1A07E',
    },
  },
  {
    id: 'meera',
    name: 'Meera Nair',
    shortName: 'Meera',
    role: 'CSC Village Counselor',
    attireNote: 'Handloom Kurti & Spectacles',
    gender: 'female',
    portraitUrl: '/src/assets/images/avatar_meera_nair_1795976998273.jpg',
    accentHex: '#1B7A56',
    landmarks: {
      headCenter: [0.504, 0.605],
      leftEye: [0.417, 0.633],
      rightEye: [0.587, 0.635],
      eyeRadiusX: 0.043,
      eyeRadiusY: 0.02,
      noseTip: [0.505, 0.535],
      mouthCenter: [0.505, 0.468],
      mouthHalfWidth: 0.074,
      mouthThickness: 0.021,
      chinY: 0.355,
      eyelidColor: [0.59, 0.41, 0.29],
      skinSheenHex: '#CA9A7A',
    },
  },
  {
    id: 'arjun',
    name: 'Arjun Verma',
    shortName: 'Arjun',
    role: 'Rural Field Dak Sevak',
    attireNote: 'Khaki Civic Field Shirt',
    gender: 'male',
    portraitUrl: '/src/assets/images/avatar_arjun_verma_1795976998897.jpg',
    accentHex: '#B4690E',
    landmarks: {
      headCenter: [0.495, 0.61],
      leftEye: [0.415, 0.633],
      rightEye: [0.584, 0.634],
      eyeRadiusX: 0.043,
      eyeRadiusY: 0.019,
      noseTip: [0.498, 0.534],
      mouthCenter: [0.498, 0.462],
      mouthHalfWidth: 0.068,
      mouthThickness: 0.02,
      chinY: 0.325,
      eyelidColor: [0.65, 0.45, 0.33],
      skinSheenHex: '#D8A684',
    },
  },
];

export const CAMERA_PRESETS: readonly CameraPresetConfig[] = [
  {
    id: 'portrait',
    label: 'Close-Up',
    position: [0, 0.16, 2.95],
    target: [0, 0.14, 0],
    fov: 31,
  },
  {
    id: 'studio',
    label: 'Studio Bust',
    position: [0, -0.02, 3.85],
    target: [0, -0.08, 0],
    fov: 33,
  },
  {
    id: 'angle',
    label: '3/4 Depth',
    position: [1.05, 0.08, 3.55],
    target: [0, -0.05, 0],
    fov: 33,
  },
];

export const LIGHTING_PRESETS: readonly LightingPresetConfig[] = [
  {
    id: 'morning',
    label: 'Morning',
    backgroundHex: '#EDE8DD',
    keyColor: '#FFF4E4',
    keyIntensity: 1.18,
    keyPosition: [2.4, 2.8, 3.8],
    hemiSkyColor: '#E9F0F8',
    hemiGroundColor: '#9C8D78',
    hemiIntensity: 0.64,
    rimColor: '#E4A67A',
    rimIntensity: 1.15,
    rimPosition: [-2.6, 1.8, -2.2],
  },
  {
    id: 'terracotta',
    label: 'Warm Clay',
    backgroundHex: '#E9E0D2',
    keyColor: '#FFE3C2',
    keyIntensity: 1.28,
    keyPosition: [2.8, 2.2, 3.4],
    hemiSkyColor: '#F3DFCF',
    hemiGroundColor: '#8B6F5C',
    hemiIntensity: 0.58,
    rimColor: '#D86A48',
    rimIntensity: 1.45,
    rimPosition: [-2.8, 1.5, -1.9],
  },
  {
    id: 'archival',
    label: 'Archival',
    backgroundHex: '#F1EEE6',
    keyColor: '#FFFFFF',
    keyIntensity: 1.1,
    keyPosition: [1.8, 3.1, 4.1],
    hemiSkyColor: '#F5F7FA',
    hemiGroundColor: '#ABA395',
    hemiIntensity: 0.68,
    rimColor: '#C9D6E2',
    rimIntensity: 0.9,
    rimPosition: [-2.4, 2.1, -2.5],
  },
];

export function getAvatarModel(id: AvatarModelId): AvatarModelConfig {
  return AVATAR_MODELS.find((m) => m.id === id) ?? AVATAR_MODELS[0];
}

export function getCameraPreset(id: AvatarCameraPreset): CameraPresetConfig {
  return CAMERA_PRESETS.find((c) => c.id === id) ?? CAMERA_PRESETS[1];
}

export function getLightingPreset(id: AvatarLightingPreset): LightingPresetConfig {
  return LIGHTING_PRESETS.find((l) => l.id === id) ?? LIGHTING_PRESETS[0];
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * Computes a deterministic human syllable-cadence profile from spoken text
 * so lip-sync reflects natural pauses, open vowels, and bilabial closes.
 */
export function computeSpeechCadence(timeSec: number, speakingText: string): {
  mouthOpen: number;
  mouthWide: number;
} {
  const clean = speakingText.trim();
  const textSeed = clean.length > 0 ? (clean.charCodeAt(0) + clean.length * 13) % 97 : 17;
  const t = timeSec + textSeed * 0.037;

  // Syllable beat (~4.2 syllables/sec) modulated by word/phrase pauses
  const phraseEnvelope = Math.max(
    0,
    Math.sin(t * 1.45) * 0.55 + Math.sin(t * 0.72 + 1.1) * 0.35 + 0.52,
  );
  const pauseGate = phraseEnvelope < 0.16 ? 0.08 : 1;

  // Map current time slot to a character in speakingText for vowel/consonant shaping
  let vowelWeight = 0.65;
  let wideWeight = 0.18;
  if (clean.length > 0) {
    const charIndex = Math.floor(Math.abs(timeSec) * 11.5) % clean.length;
    const ch = clean[charIndex].toLowerCase();
    if (/[aāoōuūअआओऔఅఆఒఓ]/.test(ch)) {
      vowelWeight = 0.95;
      wideWeight = -0.1; // rounder open vowel
    } else if (/[eiīēइईएऐఇఈఎఏ]/.test(ch)) {
      vowelWeight = 0.78;
      wideWeight = 0.45; // wider spread vowel
    } else if (/[mbpfvपबभमపబభమ.,?!।]/.test(ch)) {
      vowelWeight = 0.12; // bilabial closure / punctuation pause
      wideWeight = 0.0;
    } else if (ch === ' ') {
      vowelWeight = 0.25;
      wideWeight = 0.05;
    }
  }

  const syllabicOsc =
    0.6 +
    0.34 * Math.sin(t * 13.4) +
    0.22 * Math.sin(t * 21.8 + 0.9) +
    0.14 * Math.cos(t * 7.6);
  const rawOpen = Math.max(0, syllabicOsc) * vowelWeight * pauseGate;
  const mouthOpen = clamp01(rawOpen * 0.96);
  const mouthWide = Math.max(
    -0.25,
    Math.min(0.55, wideWeight + Math.sin(t * 8.2) * 0.14 * mouthOpen),
  );

  return { mouthOpen, mouthWide };
}

/**
 * Natural human blink curve (~4.1s interval with fast 115ms close & 145ms open).
 */
export function computeNaturalBlink(timeSec: number, offsetSec = 0): number {
  const period = 4.25;
  const phase = (((timeSec + offsetSec) % period) + period) % period;

  // Primary blink between 3.70s and 3.97s
  if (phase >= 3.7 && phase <= 3.97) {
    const local = (phase - 3.7) / 0.27;
    return local < 0.44 ? local / 0.44 : 1 - (local - 0.44) / 0.56;
  }

  // Occasional subtle double-blink on every 3rd cycle
  const cycleIdx = Math.floor((timeSec + offsetSec) / period);
  if (cycleIdx % 3 === 1 && phase >= 4.02 && phase <= 4.23) {
    const local = (phase - 4.02) / 0.21;
    return (local < 0.45 ? local / 0.45 : 1 - (local - 0.45) / 0.55) * 0.85;
  }

  return 0;
}

/**
 * Computes complete per-frame 3D head, facial, and acoustic ring kinematics.
 */
export function computeAvatarKinematics(input: AvatarKinematicsInput): AvatarKinematicsFrame {
  const {
    timeSec,
    status,
    voiceLevel,
    voiceDetected,
    speakingText,
    previewTalking,
    pointerX,
    pointerY,
    blinkOffsetSec = 0,
  } = input;

  const isTalking = status === 'speaking' || previewTalking;
  const clampedVoice = clamp01(voiceLevel);
  const clampedPtrX = Math.max(-1, Math.min(1, pointerX));
  const clampedPtrY = Math.max(-1, Math.min(1, pointerY));

  let mouthOpen = 0;
  let mouthWide = 0;
  if (isTalking) {
    const cadence = computeSpeechCadence(
      timeSec,
      speakingText || 'Namaste, I am JanSahayak Voice. How may I assist you today?',
    );
    mouthOpen = cadence.mouthOpen;
    mouthWide = cadence.mouthWide;
  }

  const jawDrop = clamp01(mouthOpen * 0.92);
  const blink = clamp01(computeNaturalBlink(timeSec, blinkOffsetSec));

  const smile =
    status === 'complete'
      ? 0.48
      : isTalking
        ? 0.2 + Math.sin(timeSec * 1.1) * 0.08
        : status === 'listening'
          ? voiceDetected
            ? 0.28
            : 0.18
          : status === 'warning'
            ? 0.05
            : 0.22;

  const browLift =
    status === 'listening'
      ? 0.24 + clampedVoice * 0.16
      : isTalking
        ? 0.14 + mouthOpen * 0.18
        : status === 'warning'
          ? 0.3
          : 0.06;

  // Lifelike head pose: breathing sway + speaking emphasis + attentive listening nod + pointer gaze
  const breathY = Math.sin(timeSec * 1.38) * 0.012;
  const talkPitch = isTalking ? Math.sin(timeSec * 2.8) * 0.036 + mouthOpen * 0.025 : 0;
  const talkYaw = isTalking ? Math.sin(timeSec * 1.35) * 0.055 : 0;
  const talkRoll = isTalking ? Math.sin(timeSec * 1.9 + 0.6) * 0.032 : 0;

  const listenPitch =
    status === 'listening' && voiceDetected ? Math.sin(timeSec * 3.1) * 0.03 + 0.02 : 0;
  const idleYaw = Math.sin(timeSec * 0.55) * 0.025;
  const idleRoll = Math.cos(timeSec * 0.42) * 0.014;

  const headPitch = talkPitch + listenPitch - clampedPtrY * 0.06;
  const headYaw = talkYaw + idleYaw + clampedPtrX * 0.11;
  const headRoll = talkRoll + idleRoll - clampedPtrX * 0.022;

  const ringEnergy = isTalking
    ? clamp01(0.35 + mouthOpen * 0.65)
    : status === 'listening'
      ? clamp01(0.25 + clampedVoice * 0.75 + (voiceDetected ? 0.15 : 0))
      : status === 'warning'
        ? 0.45
        : status === 'complete'
          ? 0.3
          : 0.1;

  return {
    mouthOpen,
    mouthWide,
    jawDrop,
    blink,
    smile: clamp01(smile),
    browLift: clamp01(browLift),
    headPitch,
    headYaw,
    headRoll,
    breathY,
    ringEnergy,
  };
}
