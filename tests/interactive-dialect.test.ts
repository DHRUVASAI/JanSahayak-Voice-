import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIALECT_MEMORY_STORAGE_KEY,
  exportDialectMemoryJsonl,
  loadDialectMemory,
  resetDialectMemory,
  saveDialectMapping,
} from '../src/engine/dialectMemory';
import { applyMlUnderstanding, processCallerTurn, startCall } from '../src/engine/fsm';
import { parseAge, parseOccupation } from '../src/engine/nlu';

function installMemoryStorage() {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
  (globalThis as unknown as { window: { localStorage: typeof mockLocalStorage } }).window = {
    localStorage: mockLocalStorage,
  };
  return mockLocalStorage;
}

test('1. Slang & code-mixed multi-slot utterance extracts all facts at once and skips answered questions', () => {
  const storage = installMemoryStorage();
  storage.clear();
  resetDialectMemory();

  // Direct slang verification across Hindi, Telugu, Hinglish, Tanglish
  assert.equal(parseOccupation('polam pani chestha'), 'farmer');
  assert.equal(parseOccupation('vyavasayam'), 'farmer');
  assert.equal(parseOccupation('hal chalata hoon'), 'farmer');
  assert.equal(parseOccupation('kheti karta hoon'), 'farmer');
  assert.equal(parseOccupation('roju kooli'), 'wage_worker');
  assert.equal(parseOccupation('majdoori'), 'wage_worker');
  assert.equal(parseOccupation('coolie'), 'wage_worker');
  assert.equal(parseOccupation('bandi naduputha'), 'street_vendor');
  assert.equal(parseOccupation('thela lagata hoon'), 'street_vendor');
  assert.equal(parseOccupation('intlo unta'), 'homemaker');
  assert.equal(parseOccupation('ghar sambhalti hoon'), 'homemaker');
  assert.equal(parseAge('saath ke upar'), 62);
  assert.equal(parseAge('aravai rendu'), 62);

  // Full code-mixed multi-slot utterance in a single turn
  let res = startCall('en');
  res = processCallerTurn(res.nextState, 'Yes');
  assert.equal(res.nextState.step, 'Q1_AGE');

  res = processCallerTurn(
    res.nextState,
    'arre anna, naaku 62 years, Gajwel lo polam pani chestha, ration card undi',
  );

  // All 4 volunteered slots extracted and committed in one turn
  assert.equal(res.nextState.facts.age, 62);
  assert.equal(res.nextState.facts.village, 'Gajwel');
  assert.equal(res.nextState.facts.state, 'Telangana');
  assert.equal(res.nextState.facts.occupation, 'farmer');
  assert.ok(Array.isArray(res.nextState.facts.documents));
  assert.ok(res.nextState.facts.documents.includes('ration_card'));

  // Jumps directly to Q2_GENDER, skipping Q1, Q3, Q4, Q6!
  assert.equal(res.nextState.step, 'Q2_GENDER');

  // Answer gender -> skips Q3_LOCATION & Q4_OCCUPATION straight to Q5_INCOME!
  res = processCallerTurn(res.nextState, 'Yes, I am a man');
  assert.equal(res.nextState.facts.gender, 'male');
  assert.equal(res.nextState.step, 'Q5_INCOME');
});

test('2. Mid-call open Q&A answers grounded in 85-scheme catalogue and seamlessly resumes paused FSM step', () => {
  const storage = installMemoryStorage();
  storage.clear();
  resetDialectMemory();

  let res = startCall('en');
  res = processCallerTurn(res.nextState, 'Yes');
  res = processCallerTurn(res.nextState, '62');
  res = processCallerTurn(res.nextState, 'Yes');
  res = processCallerTurn(res.nextState, 'Man');
  res = processCallerTurn(res.nextState, 'Yes');
  assert.equal(res.nextState.step, 'Q3_LOCATION');

  // Interrupt 1: Ration card conflict myth question
  const qa1 = processCallerTurn(
    res.nextState,
    'Will I lose my ration card if I apply for PM-KISAN?',
  );
  assert.equal(qa1.answeredMidCallQuestion, true);
  assert.equal(qa1.nextState.step, 'Q3_LOCATION');
  assert.equal(qa1.nextState.facts.age, 62);
  assert.equal(qa1.nextState.facts.gender, 'male');
  assert.ok(/not cancel your ration card/i.test(qa1.agentUtterance));
  assert.ok(/coming back to your details/i.test(qa1.agentUtterance));
  assert.ok(/village|town/i.test(qa1.agentUtterance));

  // Interrupt 2: Scheme benefit lookup grounded in catalogue (IGNOAPS)
  const qa2 = processCallerTurn(qa1.nextState, 'How much money does IGNOAPS give?');
  assert.equal(qa2.answeredMidCallQuestion, true);
  assert.equal(qa2.nextState.step, 'Q3_LOCATION');
  assert.ok(/IGNOAPS|old-age/i.test(qa2.agentUtterance));
  assert.ok(/60 years/i.test(qa2.agentUtterance));
  assert.ok(/coming back to your details/i.test(qa2.agentUtterance));

  // Interrupt 3: Why do you need my village?
  const qa3 = processCallerTurn(qa2.nextState, 'Why do you need my village?');
  assert.equal(qa3.answeredMidCallQuestion, true);
  assert.equal(qa3.nextState.step, 'Q3_LOCATION');
  assert.ok(/nearest verified|state-specific/i.test(qa3.agentUtterance));
  assert.ok(/coming back to your details/i.test(qa3.agentUtterance));

  // Regression guard: even if optional Gemini misclassifies the question as a document answer,
  // applyMlUnderstanding returns null so the grounded deterministic Q&A answer is never overwritten!
  const hijackedAttempt = applyMlUnderstanding(
    res.nextState,
    'Will I lose my ration card if I apply for PM-KISAN?',
    {
      enhanced: true,
      intent: 'answer',
      detectedLanguage: 'en',
      documents: ['ration_card'],
    },
  );
  assert.equal(hijackedAttempt, null);

  // Caller now answers the paused question smoothly without losing any prior facts
  const resumed = processCallerTurn(qa3.nextState, 'Gajwel, Siddipet, Telangana');
  assert.ok(resumed.nextState.pendingConfirmation !== null);
  const confirmed = processCallerTurn(resumed.nextState, 'Yes');
  assert.equal(confirmed.nextState.facts.village, 'Gajwel');
  assert.equal(confirmed.nextState.facts.age, 62);
  assert.equal(confirmed.nextState.step, 'Q4_OCCUPATION');
});

test('3. Correction-driven slang learning persists across reload and is recognized on the next call', () => {
  const storage = installMemoryStorage();
  storage.clear();
  resetDialectMemory();

  // Brand-new unheard local slang phrase: "chillar kottu" (small retail shop)
  assert.equal(parseOccupation('chillar kottu'), null);

  // Reach Q4_OCCUPATION in Call #1
  let call1 = startCall('en');
  call1 = processCallerTurn(
    call1.nextState,
    'Yes, I am a 42 year old woman from Gajwel, Siddipet, Telangana',
  );
  assert.equal(call1.nextState.step, 'Q4_OCCUPATION');

  // Caller speaks unknown local slang -> FSM asks again while remembering phrase as pendingCorrectionSource
  call1 = processCallerTurn(call1.nextState, 'chillar kottu');
  assert.equal(call1.nextState.step, 'Q4_OCCUPATION');
  assert.equal(call1.nextState.pendingCorrectionSource?.phrase, 'chillar kottu');

  // Caller clarifies canonical meaning -> automatically learns "chillar kottu" -> occupation:small_business
  const learnedTurn = processCallerTurn(call1.nextState, 'small business');
  assert.ok(learnedTurn.learnedPhrase, 'Expected learnedPhrase notice from correction');
  assert.equal(learnedTurn.learnedPhrase?.phrase, 'chillar kottu');
  assert.equal(learnedTurn.learnedPhrase?.slot, 'occupation');
  assert.equal(learnedTurn.learnedPhrase?.canonicalValue, 'small_business');
  const lastAgent = learnedTurn.nextState.transcript[learnedTurn.nextState.transcript.length - 1];
  assert.equal(lastAgent.badge, 'learned_phrase');

  // Simulate full browser reload by inspecting persisted localStorage JSON directly
  const rawStored = storage.getItem(DIALECT_MEMORY_STORAGE_KEY);
  assert.ok(rawStored && rawStored.includes('chillar kottu'));
  const reloadedMappings = loadDialectMemory();
  assert.ok(
    reloadedMappings.some(
      (m) => m.phrase === 'chillar kottu' && m.slot === 'occupation' && m.canonicalValue === 'small_business',
    ),
  );

  // Call #2: Same slang phrase is now recognized IMMEDIATELY on first try!
  let call2 = startCall('en');
  call2 = processCallerTurn(
    call2.nextState,
    'Yes, I am a 38 year old woman from Parkal, Warangal, Telangana',
  );
  assert.equal(call2.nextState.step, 'Q4_OCCUPATION');
  call2 = processCallerTurn(call2.nextState, 'chillar kottu');
  assert.equal(call2.nextState.pendingConfirmation?.parsedValue, 'small_business');
});

test('4. PII is never saved into Dialect Memory or exported in the .jsonl training dataset', () => {
  const storage = installMemoryStorage();
  storage.clear();
  resetDialectMemory();

  // Direct attempts to save Aadhaar, OTP, IFSC, or pre-redacted strings must all be rejected
  assert.equal(
    saveDialectMapping({
      phrase: 'my aadhaar 4521 8892 3310 kheti',
      language: 'hi',
      slot: 'occupation',
      canonicalValue: 'farmer',
      source: 'correction',
    }),
    null,
  );
  assert.equal(
    saveDialectMapping({
      phrase: 'otp 492817 polam',
      language: 'te',
      slot: 'occupation',
      canonicalValue: 'farmer',
      source: 'correction',
    }),
    null,
  );
  assert.equal(
    saveDialectMapping({
      phrase: 'bank SBIN0004521 kottu',
      language: 'en',
      slot: 'occupation',
      canonicalValue: 'small_business',
      source: 'manual',
    }),
    null,
  );

  // In-call attempt: caller speaks Aadhaar during Q4 then clarifies "farmer" -> must NOT learn PII
  let res = startCall('en');
  res = processCallerTurn(
    res.nextState,
    'Yes, I am a 50 year old man from Gajwel, Siddipet, Telangana',
  );
  res = processCallerTurn(res.nextState, '4521 8892 3310 SBIN0004521');
  assert.equal(res.piiRedacted, true);
  assert.equal(res.nextState.pendingCorrectionSource ?? null, null);
  res = processCallerTurn(res.nextState, 'farmer');
  assert.equal(res.learnedPhrase, undefined);

  // Even if localStorage were externally tampered with a PII record, load & JSONL export filter it out
  const existing = JSON.parse(storage.getItem(DIALECT_MEMORY_STORAGE_KEY) || '[]');
  existing.push({
    id: 'tampered-pii',
    phrase: 'aadhaar 9988 7766 5544',
    language: 'en',
    slot: 'occupation',
    canonicalValue: 'farmer',
    learnedAt: new Date().toISOString(),
    uses: 1,
    source: 'correction',
  });
  storage.setItem(DIALECT_MEMORY_STORAGE_KEY, JSON.stringify(existing));

  const jsonl = exportDialectMemoryJsonl();
  assert.ok(jsonl.length > 0);
  const lines = jsonl.split('\n').filter(Boolean);
  assert.ok(lines.length >= 10, 'Expected valid seeded JSONL lines');
  for (const line of lines) {
    const parsed = JSON.parse(line);
    assert.ok(Array.isArray(parsed.messages) && parsed.messages.length === 3);
    assert.equal(parsed.metadata?.piiVerifiedClean, true);
  }
  assert.ok(!jsonl.includes('4521'));
  assert.ok(!jsonl.includes('492817'));
  assert.ok(!jsonl.includes('SBIN0004521'));
  assert.ok(!jsonl.includes('9988'));
  assert.ok(!jsonl.includes('[REDACTED]'));
});
