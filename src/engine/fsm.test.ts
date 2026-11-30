import test from 'node:test';
import assert from 'node:assert/strict';
import { CENTRAL_SCHEMES_COUNT, TELANGANA_SCHEMES_COUNT } from '../data/schemesCatalogue';
import { redactSensitivePii } from './pii';
import { detectLanguageFromUtterance } from './nlu';
import {
  applyMlUnderstanding,
  createSentenceStreamEmitter,
  isClearlyAffirmativeAndDetailed,
  needsMlUnderstanding,
  parseContextAwareBlock,
  processCallerTurn,
  simulateNoiseTurn,
  splitIntoSpeechSentences,
  startCall,
} from './fsm';
import { prepareTextForClearSpeech, selectClearIndianVoice } from './speech';

test('catalogue includes ~70 Central schemes and 11 Telangana state schemes', () => {
  assert.ok(CENTRAL_SCHEMES_COUNT >= 68 && CENTRAL_SCHEMES_COUNT <= 75, `Expected ~70 central schemes, got ${CENTRAL_SCHEMES_COUNT}`);
  assert.equal(TELANGANA_SCHEMES_COUNT, 11);
});

test('active PII redaction immediately scrubs 12-digit Aadhaar, 6-digit OTP, and IFSC codes', () => {
  const aadhaarRes = redactSensitivePii('My Aadhaar is 4521 8892 3310 and I am 62');
  assert.equal(aadhaarRes.redacted, true);
  assert.ok(aadhaarRes.sanitizedText.includes('[REDACTED]'));
  assert.ok(!aadhaarRes.sanitizedText.includes('4521'));

  const otpRes = redactSensitivePii('The OTP is 492817');
  assert.equal(otpRes.redacted, true);
  assert.ok(otpRes.sanitizedText.includes('[REDACTED]'));
  assert.ok(!otpRes.sanitizedText.includes('492817'));

  const ifscRes = redactSensitivePii('My bank IFSC is SBIN0004521');
  assert.equal(ifscRes.redacted, true);
  assert.ok(ifscRes.sanitizedText.includes('[REDACTED]'));
  assert.ok(!ifscRes.sanitizedText.includes('SBIN0004521'));
});

test('per-turn mid-call language switching detects Telugu, Hindi, and preserves English with Telangana', () => {
  assert.equal(detectLanguageFromUtterance('I live in Gajwel, Siddipet, Telangana', 'en'), 'en');
  assert.equal(detectLanguageFromUtterance('అవును, నేను రైతును', 'en'), 'te');
  assert.equal(detectLanguageFromUtterance('avunu, nenu rythu', 'en'), 'te');
  assert.equal(detectLanguageFromUtterance('हाँ, मैं किसान हूँ', 'en'), 'hi');
  assert.equal(detectLanguageFromUtterance('haan, main kisan hoon', 'en'), 'hi');
  assert.equal(detectLanguageFromUtterance('Yes, I am a farmer', 'hi'), 'en');
});

test('mandatory read-back confirmation blocks advancing until confirmed and re-asks on denial', () => {
  let { nextState } = startCall('en');
  // Consent -> direct question without "Question 1" prefix
  const q1 = processCallerTurn(nextState, 'Yes, begin');
  nextState = q1.nextState;
  assert.equal(nextState.step, 'Q1_AGE');
  assert.ok(!/question\s*1/i.test(q1.agentUtterance), `Expected direct question without "Question 1", got: ${q1.agentUtterance}`);

  // Give age 62 -> enters pending confirmation without committing yet
  const t1 = processCallerTurn(nextState, 'I am 62 years old');
  assert.ok(t1.nextState.pendingConfirmation !== null);
  assert.equal(t1.nextState.facts.age, null);
  assert.ok(t1.agentUtterance.includes('You said 62 — is that right?'));

  // Deny -> clears pending confirmation and stays on Q1_AGE
  const t2 = processCallerTurn(t1.nextState, 'No, that is wrong');
  assert.equal(t2.nextState.pendingConfirmation, null);
  assert.equal(t2.nextState.step, 'Q1_AGE');
  assert.equal(t2.nextState.facts.age, null);

  // Give age 62 again and confirm -> commits and moves to Q2_GENDER
  const t3 = processCallerTurn(t2.nextState, '62');
  const t4 = processCallerTurn(t3.nextState, 'Yes');
  assert.equal(t4.nextState.facts.age, 62);
  assert.equal(t4.nextState.facts.ageBand, '60_plus');
  assert.equal(t4.nextState.step, 'Q2_GENDER');
  assert.ok(!/question\s*2/i.test(t4.agentUtterance), `Expected direct question without "Question 2", got: ${t4.agentUtterance}`);
});

test('natural conversational answers, spoken number words, and inline read-back corrections work seamlessly', () => {
  let res = startCall('en');
  res = processCallerTurn(res.nextState, 'Alright let us go');
  assert.equal(res.nextState.step, 'Q1_AGE');

  // Spoken number words ("forty five")
  res = processCallerTurn(res.nextState, 'I am forty five');
  assert.equal(res.nextState.pendingConfirmation?.parsedValue, 45);

  // Inline correction during read-back ("No, actually 58") immediately updates pendingConfirmation
  res = processCallerTurn(res.nextState, 'No, actually 58');
  assert.equal(res.nextState.pendingConfirmation?.parsedValue, 58);
  assert.ok(res.agentUtterance.includes('58'));

  // Natural confirmation ("sounds good")
  res = processCallerTurn(res.nextState, 'Sounds good');
  assert.equal(res.nextState.facts.age, 58);
  assert.equal(res.nextState.step, 'Q2_GENDER');

  // Natural colloquial gender + location + occupation ("I drive an auto") + income ("we are struggling")
  res = processCallerTurn(res.nextState, 'I am a guy');
  res = processCallerTurn(res.nextState, 'yeah');
  assert.equal(res.nextState.facts.gender, 'male');

  res = processCallerTurn(res.nextState, 'I stay in Parkal Warangal');
  res = processCallerTurn(res.nextState, 'theek hai');
  assert.equal(res.nextState.facts.district, 'Warangal');

  res = processCallerTurn(res.nextState, 'I drive an auto');
  res = processCallerTurn(res.nextState, 'yes');
  assert.equal(res.nextState.facts.occupation, 'wage_worker');

  res = processCallerTurn(res.nextState, 'We are struggling, very less income');
  res = processCallerTurn(res.nextState, 'ok');
  assert.equal(res.nextState.facts.incomeBand, 'low');
});

test('ML understanding handles multi-fact utterances and citizen side questions without losing state', () => {
  let res = startCall('en');
  res = processCallerTurn(res.nextState, 'Yes');
  assert.equal(res.nextState.step, 'Q1_AGE');

  // Citizen asks a side question mid-call
  const qReply = applyMlUnderstanding(res.nextState, 'Is this service free?', {
    enhanced: true,
    intent: 'question',
    detectedLanguage: 'en',
    contextualReply: 'Yes, JanSahayak Voice is completely free and never asks for private IDs.',
  });
  assert.ok(qReply !== null);
  assert.equal(qReply!.nextState.step, 'Q1_AGE');
  assert.ok(qReply!.agentUtterance.includes('completely free'));
  assert.ok(qReply!.agentUtterance.includes('How old are you?'));

  // Caller volunteers multiple facts in one sentence -> dynamic flow skips redundant read-back, commits all, jumps to Q5_INCOME!
  const multi = applyMlUnderstanding(qReply!.nextState, 'I am 62, male farmer from Gajwel', {
    enhanced: true,
    intent: 'answer',
    detectedLanguage: 'en',
    age: 62,
    gender: 'male',
    village: 'Gajwel',
    district: 'Siddipet',
    state: 'Telangana',
    occupation: 'farmer',
  });
  assert.ok(multi !== null);
  assert.equal(multi!.nextState.pendingConfirmation, null);
  assert.equal(multi!.nextState.facts.age, 62);
  assert.equal(multi!.nextState.facts.gender, 'male');
  assert.equal(multi!.nextState.facts.village, 'Gajwel');
  assert.equal(multi!.nextState.facts.occupation, 'farmer');
  assert.equal(multi!.nextState.step, 'Q5_INCOME');
});

test('full 62yo Gajwel Telangana farmer acceptance scenario with PMFBY near-miss and Decided Work', () => {
  let res = startCall('en');
  assert.ok(res.agentUtterance.includes('never ask for your Aadhaar number, OTP, or bank details'));

  const turns = [
    'Yes, let us start', // Consent -> Q1
    '62', 'Yes', // Q1 Age
    'Man', 'Yes', // Q2 Gender
    'Gajwel, Siddipet, Telangana', 'Yes', // Q3 Location
    'Farmer', 'Yes', // Q4 Occupation
    'Low income', 'Yes', // Q5 Income
    'I have Aadhaar and ration card', 'Yes', // Q6 Documents
    'No', 'Yes', // Q7 Disability UDID
    'OBC', 'Yes', // Q8 Category -> triggers PMFBY near-miss!
  ];

  for (const input of turns) {
    res = processCallerTurn(res.nextState, input);
  }

  // Must ask the mandatory PMFBY near-miss question
  assert.equal(res.nextState.step, 'NEAR_MISS_QUESTION');
  assert.ok(res.agentUtterance.includes('Did you sow a crop this season?'));

  // Answer Yes -> unlocks PMFBY and reads all schemes with mandatory "likely, to be confirmed with your documents at home"
  res = processCallerTurn(res.nextState, 'Yes');
  assert.equal(res.nextState.step, 'VISIT_CONFIRMATION');
  const matchedIds = res.nextState.matchedSchemes.map((m) => m.scheme.id);

  assert.ok(matchedIds.includes('ignoaps'), 'Expected IGNOAPS old-age pension');
  assert.ok(matchedIds.includes('pm-kisan'), 'Expected PM-KISAN');
  assert.ok(matchedIds.includes('pmfby'), 'Expected PMFBY crop insurance unlocked via near-miss');
  assert.ok(matchedIds.includes('pm-jay'), 'Expected PM-JAY');
  assert.ok(matchedIds.includes('nfsa-ration'), 'Expected NFSA Ration');
  assert.ok(matchedIds.includes('pmay-g'), 'Expected PMAY-G housing');
  assert.ok(matchedIds.includes('tg-rythu-bharosa'), 'Expected Telangana Rythu Bharosa');

  assert.ok(res.agentUtterance.includes('likely, to be confirmed with your documents at home'));
  assert.ok(res.nextState.papers.have.includes('aadhaar'));
  assert.ok(res.nextState.papers.have.includes('ration_card'));
  assert.ok(res.nextState.papers.missing.includes('bank_account'));
  assert.ok(res.nextState.papers.missing.includes('land_papers'));

  // Confirm visit slot -> Decided Work with case number spoken TWICE
  res = processCallerTurn(res.nextState, 'Yes, Tuesday morning works');
  assert.equal(res.nextState.step, 'DECIDED_WORK_COMPLETE');
  assert.ok(res.createdCase, 'Expected persistent HandoffCase to be created');
  assert.equal(res.createdCase!.villageKey, 'Gajwel, Siddipet');

  const caseNum = res.createdCase!.caseNumber;
  const occurrences = res.agentUtterance.split(caseNum).length - 1;
  assert.ok(occurrences >= 2, `Expected case number ${caseNum} spoken at least twice, got ${occurrences}`);
});

test('noise recovery asks to repeat on 1st failure and offers human transfer on 2nd failure with facts intact', () => {
  let res = startCall('en');
  res = processCallerTurn(res.nextState, 'Yes');
  res = processCallerTurn(res.nextState, '62');
  res = processCallerTurn(res.nextState, 'Yes');

  const n1 = simulateNoiseTurn(res.nextState);
  assert.ok(n1.agentUtterance.includes('line sounds noisy'));

  const n2 = simulateNoiseTurn(n1.nextState);
  assert.equal(n2.nextState.step, 'NOISE_RECOVERY_OFFER');
  assert.ok(n2.agentUtterance.includes('human agent'));

  const esc = processCallerTurn(n2.nextState, 'Transfer me to a human agent');
  assert.equal(esc.nextState.step, 'ESCALATED_TO_HUMAN');
  assert.ok(esc.createdEscalation);
  assert.equal(esc.createdEscalation!.factsCollected.age, 62);
});

test('in-call PII redaction scrubs numbers from transcript and speaks privacy reminder', () => {
  let res = startCall('en');
  res = processCallerTurn(res.nextState, 'Yes');
  res = processCallerTurn(res.nextState, 'My Aadhaar is 2345 6789 0123');
  assert.equal(res.piiRedacted, true);
  assert.ok(res.agentUtterance.includes('Please never share your Aadhaar number, OTP, or bank details'));
  const citizenTurn = res.nextState.transcript.find((t) => t.speaker === 'citizen' && t.badge === 'redacted');
  assert.ok(citizenTurn);
  assert.ok(!citizenTurn!.text.includes('2345'));
  assert.ok(citizenTurn!.text.includes('[REDACTED]'));
});

test('I dont know answers (pata nahi / teliyadu) store unknown cleanly after read-back', () => {
  let res = startCall('en');
  res = processCallerTurn(res.nextState, 'Yes');
  res = processCallerTurn(res.nextState, 'teliyadu');
  assert.equal(res.detectedLanguage, 'te');
  assert.ok(res.nextState.pendingConfirmation !== null);
  res = processCallerTurn(res.nextState, 'avunu');
  assert.equal(res.nextState.facts.age, 'unknown');
  assert.equal(res.nextState.step, 'Q2_GENDER');
});

test('auto-detects all 11 major Indian languages from speech/script and confirms slots in-language', () => {
  assert.equal(detectLanguageFromUtterance('ஆம், நான் விவசாயி', 'en'), 'ta');
  assert.equal(detectLanguageFromUtterance('ಹೌದು, ನಾನು ರೈತ', 'en'), 'kn');
  assert.equal(detectLanguageFromUtterance('അതെ, ഞാൻ കർഷകനാണ്', 'en'), 'ml');
  assert.equal(detectLanguageFromUtterance('होय, मी शेतकरी आहे', 'en'), 'mr');
  assert.equal(detectLanguageFromUtterance('হ্যাঁ, আমি কৃষক', 'en'), 'bn');
  assert.equal(detectLanguageFromUtterance('હા, હું ખેડૂત છું', 'en'), 'gu');
  assert.equal(detectLanguageFromUtterance('ਹਾਂ, ਮੈਂ ਕਿਸਾਨ ਹਾਂ', 'en'), 'pa');
  assert.equal(detectLanguageFromUtterance('ହଁ, ମୁଁ ଚାଷୀ', 'en'), 'or');

  // Verify Tamil mid-call confirmation advances FSM cleanly
  let res = startCall('en');
  res = processCallerTurn(res.nextState, 'ஆம்');
  assert.equal(res.detectedLanguage, 'ta');
  assert.equal(res.nextState.step, 'Q1_AGE');
  res = processCallerTurn(res.nextState, '45');
  assert.ok(res.nextState.pendingConfirmation !== null);
  res = processCallerTurn(res.nextState, 'ஆம்');
  assert.equal(res.nextState.facts.age, 45);
  assert.equal(res.nextState.step, 'Q2_GENDER');
});

test('speech clarity helper expands confusing acronyms and never assigns English voices to Indic scripts', () => {
  const expanded = prepareTextForClearSpeech('Verify CSC VLE, UDID, OTP and PMFBY — [REDACTED]', 'en');
  assert.ok(expanded.includes('village service agent'));
  assert.ok(expanded.includes('disability certificate'));
  assert.ok(expanded.includes('O T P'));
  assert.ok(expanded.includes('crop insurance scheme'));
  assert.ok(!expanded.includes('—'));

  const fakeVoices = [
    { name: 'Google Indian English', lang: 'en-IN', localService: true } as SpeechSynthesisVoice,
    { name: 'Google हिन्दी', lang: 'hi-IN', localService: false } as SpeechSynthesisVoice,
  ];
  assert.equal(selectClearIndianVoice(fakeVoices, 'en')?.lang, 'en-IN');
  assert.equal(selectClearIndianVoice(fakeVoices, 'hi')?.lang, 'hi-IN');
  // Must NOT return en-IN for Telugu when no te-IN browser voice is installed
  assert.equal(selectClearIndianVoice(fakeVoices, 'te'), null);
});

test('sentence stream emitter dispatches Sentence #1 immediately on boundary and preserves abbreviations/decimals', () => {
  const sentences = splitIntoSpeechSentences(
    'Yes, JanSahayak Voice is free. Benefit is Rs. 2000 for 1.5 acres! Ready to begin?',
  );
  assert.equal(sentences.length, 3);
  assert.equal(sentences[0], 'Yes, JanSahayak Voice is free.');
  assert.equal(sentences[1], 'Benefit is Rs. 2000 for 1.5 acres!');
  assert.equal(sentences[2], 'Ready to begin?');

  const emitted: string[] = [];
  const emitter = createSentenceStreamEmitter((s) => emitted.push(s));
  emitter.push('Yes, this service ');
  assert.equal(emitted.length, 0);
  emitter.push('is free. How old ');
  // Sentence #1 must emit immediately before Sentence #2 finishes streaming!
  assert.deepEqual(emitted, ['Yes, this service is free.']);
  emitter.push('are you?');
  emitter.flush();
  assert.deepEqual(emitted, ['Yes, this service is free.', 'How old are you?']);
});

test('context-aware block parser & dynamic flow complete all 8 core facts in 3 conversational blocks without redundant confirmations', () => {
  let res = startCall('en');
  // Block 1 right from greeting: age + gender + location together
  const beforeBlock1 = res.nextState;
  res = processCallerTurn(
    beforeBlock1,
    'Yes, I am a 62 year old man from Gajwel, Siddipet, Telangana',
  );
  assert.equal(res.nextState.pendingConfirmation, null);
  assert.equal(res.nextState.facts.age, 62);
  assert.equal(res.nextState.facts.gender, 'male');
  assert.equal(res.nextState.facts.village, 'Gajwel');
  assert.equal(res.nextState.facts.state, 'Telangana');
  assert.equal(res.nextState.step, 'Q4_OCCUPATION');
  // Deterministic block commit succeeded for 3 facts -> no redundant ML network call needed
  assert.equal(
    needsMlUnderstanding(
      beforeBlock1,
      res,
      'Yes, I am a 62 year old man from Gajwel, Siddipet, Telangana',
    ),
    false,
  );

  // Block 2: occupation + income band together
  res = processCallerTurn(res.nextState, 'I am a farmer with low income');
  assert.equal(res.nextState.pendingConfirmation, null);
  assert.equal(res.nextState.facts.occupation, 'farmer');
  assert.equal(res.nextState.facts.incomeBand, 'low');
  assert.equal(res.nextState.step, 'Q6_DOCUMENTS');

  // Block 3: documents + disability + category together -> jumps straight to Stage 3 PMFBY near-miss!
  res = processCallerTurn(
    res.nextState,
    'I have Aadhaar and ration card, no disability certificate, OBC',
  );
  assert.equal(res.nextState.pendingConfirmation, null);
  assert.ok(Array.isArray(res.nextState.facts.documents));
  assert.ok(res.nextState.facts.documents.includes('aadhaar'));
  assert.ok(res.nextState.facts.documents.includes('ration_card'));
  assert.equal(res.nextState.facts.disabilityUdid, 'no');
  assert.equal(res.nextState.facts.category, 'obc');
  assert.equal(res.nextState.step, 'NEAR_MISS_QUESTION');

  // Answer PMFBY near-miss -> Stage 4 Visit Confirmation -> Stage 5 Decided Work
  res = processCallerTurn(res.nextState, 'Yes, I sowed a crop');
  assert.equal(res.nextState.step, 'VISIT_CONFIRMATION');
  res = processCallerTurn(res.nextState, 'Yes, Tuesday morning works');
  assert.equal(res.nextState.step, 'DECIDED_WORK_COMPLETE');
  assert.ok(res.createdCase !== undefined);
});

test('dynamic confirmation skip distinguishes clearly affirmative detailed answers from brief answers', () => {
  const { nextState } = processCallerTurn(startCall('en').nextState, 'Yes');
  const briefExtracted = parseContextAwareBlock('Q1_AGE', nextState.facts, '62');
  assert.equal(briefExtracted.length, 1);
  assert.equal(isClearlyAffirmativeAndDetailed('62', briefExtracted), false);

  const affirmativeDetailed = parseContextAwareBlock(
    'Q4_OCCUPATION',
    nextState.facts,
    'Yes, I am definitely a farmer',
  );
  assert.equal(affirmativeDetailed.length, 1);
  assert.equal(
    isClearlyAffirmativeAndDetailed('Yes, I am definitely a farmer', affirmativeDetailed),
    true,
  );
});




