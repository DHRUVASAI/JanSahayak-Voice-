import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AVATAR_MODELS,
  CAMERA_PRESETS,
  computeAvatarKinematics,
  computeNaturalBlink,
  computeSpeechCadence,
  getAvatarModel,
  getCameraPreset,
  getLightingPreset,
  LIGHTING_PRESETS,
} from './avatarKinematics';

test('AVATAR_MODELS provides 4 distinct realistic mediator models with valid calibrated UV landmarks', () => {
  assert.equal(AVATAR_MODELS.length, 4);
  const ids = new Set(AVATAR_MODELS.map((m) => m.id));
  assert.equal(ids.size, 4);

  for (const model of AVATAR_MODELS) {
    assert.ok(model.portraitUrl.startsWith('/src/assets/images/avatar_'));
    assert.ok(model.portraitUrl.endsWith('.jpg'));
    const lm = model.landmarks;
    // Eyes should sit cleanly on left and right of head center and above nose & mouth
    assert.ok(lm.leftEye[0] < lm.headCenter[0] && lm.rightEye[0] > lm.headCenter[0]);
    assert.ok(lm.leftEye[1] > lm.noseTip[1] && lm.noseTip[1] > lm.mouthCenter[1]);
    assert.ok(lm.mouthCenter[1] > lm.chinY);
    assert.ok(lm.mouthHalfWidth > 0.04 && lm.mouthHalfWidth < 0.12);
  }
});

test('camera and lighting presets resolve cleanly with fallback', () => {
  assert.equal(CAMERA_PRESETS.length, 3);
  assert.equal(LIGHTING_PRESETS.length, 3);
  assert.equal(getAvatarModel('meera').name, 'Meera Nair');
  assert.equal(getCameraPreset('portrait').id, 'portrait');
  assert.equal(getLightingPreset('terracotta').id, 'terracotta');
});

test('speech cadence produces dynamic viseme articulation during speaking and stays closed when idle', () => {
  const idleFrame = computeAvatarKinematics({
    timeSec: 1.2,
    status: 'idle',
    voiceLevel: 0,
    voiceDetected: false,
    speakingText: '',
    previewTalking: false,
    pointerX: 0,
    pointerY: 0,
  });
  assert.equal(idleFrame.mouthOpen, 0);
  assert.equal(idleFrame.jawDrop, 0);

  let maxOpen = 0;
  let minOpen = 1;
  for (let i = 0; i < 40; i += 1) {
    const sample = computeSpeechCadence(
      i * 0.08,
      'Namaste, I am JanSahayak Voice. How old are you today?',
    );
    assert.ok(sample.mouthOpen >= 0 && sample.mouthOpen <= 1);
    maxOpen = Math.max(maxOpen, sample.mouthOpen);
    minOpen = Math.min(minOpen, sample.mouthOpen);
  }
  assert.ok(maxOpen > 0.35, `Expected clear mouth opening during speech, got ${maxOpen}`);
  assert.ok(maxOpen - minOpen > 0.25, 'Expected dynamic syllable modulation, not static open mouth');
});

test('natural blink triggers briefly on cycle and stays open most of the time', () => {
  assert.equal(computeNaturalBlink(1.0, 0), 0);
  const peakBlink = computeNaturalBlink(3.82, 0);
  assert.ok(peakBlink > 0.8, `Expected blink peak near 3.82s, got ${peakBlink}`);
  assert.equal(computeNaturalBlink(2.0, 0), 0);
});

test('listening with active voice elevates acoustic ring energy and attentive posture', () => {
  const quiet = computeAvatarKinematics({
    timeSec: 2.0,
    status: 'listening',
    voiceLevel: 0.02,
    voiceDetected: false,
    speakingText: '',
    previewTalking: false,
    pointerX: 0,
    pointerY: 0,
  });
  const active = computeAvatarKinematics({
    timeSec: 2.0,
    status: 'listening',
    voiceLevel: 0.72,
    voiceDetected: true,
    speakingText: '',
    previewTalking: false,
    pointerX: 0.2,
    pointerY: -0.1,
  });

  assert.ok(active.ringEnergy > quiet.ringEnergy + 0.4);
  assert.ok(active.browLift > quiet.browLift);
  assert.ok(Math.abs(active.headYaw) > 0);
});
