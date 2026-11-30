import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyGroundedQaOverride,
  applyLiveExtractedFacts,
  processCallerTurn,
  startCall,
} from '../src/engine/fsm';

test('UPG-01: Google Search Grounding override preserves paused FSM step, attaches verified sources, and redacts PII', () => {
  const started = startCall('en');
  const atAgeStep = processCallerTurn(started.nextState, 'Yes').nextState;
  assert.equal(atAgeStep.step, 'Q1_AGE');

  const groundedTurn = applyGroundedQaOverride(
    atAgeStep,
    'What is the latest PM-KISAN payout? My Aadhaar is 1234 5678 9012',
    'PM-KISAN provides Rs 6,000 per year in three equal installments of Rs 2,000 directly to eligible farmer families.',
    [
      { title: 'PM-KISAN Official Portal', uri: 'https://pmkisan.gov.in/' },
      { title: 'Invalid javascript URI should be filtered', uri: 'javascript:alert(1)' },
    ],
    'en',
  );

  // Exact paused step preserved without losing call state
  assert.equal(groundedTurn.nextState.step, 'Q1_AGE');
  assert.equal(groundedTurn.answeredMidCallQuestion, true);
  assert.equal(groundedTurn.piiRedacted, true);
  assert.equal(groundedTurn.nextState.redactionCount, 1);

  const lastCitizen = groundedTurn.nextState.transcript[groundedTurn.nextState.transcript.length - 2];
  const lastAgent = groundedTurn.nextState.transcript[groundedTurn.nextState.transcript.length - 1];

  // PII redacted before saving to transcript
  assert.ok(!lastCitizen.text.includes('1234 5678 9012'));
  assert.ok(lastCitizen.text.includes('[REDACTED]'));
  assert.equal(lastCitizen.badge, 'redacted');

  // Verified HTTPS source kept, malicious URI dropped, resume bridge appended
  assert.equal(lastAgent.badge, 'search_grounded');
  assert.equal(lastAgent.sources?.length, 1);
  assert.equal(lastAgent.sources?.[0]?.uri, 'https://pmkisan.gov.in/');
  assert.match(lastAgent.text, /Now coming back to your details/i);
  assert.match(lastAgent.text, /old/i);
});

test('UPG-02: Gemini Live function-calling fact extraction populates 8-Fact Ledger and active schemes without PMGDISHA', () => {
  const started = startCall('en');
  const updated = applyLiveExtractedFacts(started.nextState, {
    age: 62,
    gender: 'male',
    village: 'Gajwel',
    district: 'Siddipet',
    state: 'Telangana',
    occupation: 'farmer',
    incomeBand: 'low',
    documents: ['aadhaar', 'ration_card'],
    disabilityUdid: 'no',
    category: 'obc',
  });

  assert.equal(updated.facts.age, 62);
  assert.equal(updated.facts.ageBand, '60_plus');
  assert.equal(updated.facts.gender, 'male');
  assert.equal(updated.facts.state, 'Telangana');
  assert.equal(updated.facts.occupation, 'farmer');
  assert.equal(updated.facts.incomeBand, 'low');
  assert.deepEqual(updated.facts.documents, ['aadhaar', 'ration_card']);
  assert.equal(updated.facts.disabilityUdid, 'no');
  assert.equal(updated.facts.category, 'obc');

  // Scheme matcher and nearest village agent ran automatically
  assert.ok(updated.matchedSchemes.length >= 8);
  assert.ok(updated.matchedSchemes.every((m) => m.scheme.id !== 'pmgdisha'));
  assert.ok(updated.assignedAgent !== null);
  assert.ok(updated.papers.have.includes('aadhaar'));
  assert.ok(updated.papers.have.includes('ration_card'));
});

test('UPG-03: Gemini Live fact extraction scrubs accidental PII strings in location fields', () => {
  const started = startCall('en');
  const updated = applyLiveExtractedFacts(started.nextState, {
    village: 'Gajwel 1234 5678 9012',
    state: 'Telangana',
  });

  assert.ok(!String(updated.facts.village ?? '').includes('1234 5678 9012'));
  assert.ok(!String(updated.facts.locationRaw ?? '').includes('1234 5678 9012'));
});
