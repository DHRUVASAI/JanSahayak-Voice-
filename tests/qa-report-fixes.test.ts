import test from 'node:test';
import assert from 'node:assert/strict';
import { processCallerTurn, startCall, switchCallLanguage } from '../src/engine/fsm';
import { evaluateSchemes, deriveAgeBand } from '../src/engine/matcher';
import { isMidCallQuestion } from '../src/engine/qa';
import { parseOccupation } from '../src/engine/nlu';

test('QA-FIX-01 [BLOCKER]: Hindi Q6 Documents ("मेरे पास आधार कार्ड और राशन कार्ड है") advances cleanly without looping into Q&A', () => {
  // Confirm isMidCallQuestion does NOT falsely match "का" inside Hindi "कार्ड"
  assert.equal(isMidCallQuestion('मेरे पास आधार कार्ड और राशन कार्ड है', 'Q6_DOCUMENTS', false), false);
  assert.equal(isMidCallQuestion('आधार कार्ड और राशन कार्ड', 'Q6_DOCUMENTS', false), false);
  // Real Hindi questions with standalone question words or "?" still trigger Q&A
  assert.equal(isMidCallQuestion('क्या राशन कार्ड बंद हो जाएगा?', 'Q6_DOCUMENTS', false), true);
  assert.equal(isMidCallQuestion('पीएम किसान में कितना पैसा मिलता है', 'Q4_OCCUPATION', false), true);

  // Run full Hindi 19yo student call through Q1..Q8
  let res = startCall('hi', { languageLocked: true });
  res = processCallerTurn(res.nextState, 'हाँ शुरू करें');
  assert.equal(res.nextState.step, 'Q1_AGE');

  const steps: Array<[string, string]> = [
    ['19', 'हाँ'], // Q1 Age
    ['महिला', 'हाँ'], // Q2 Gender
    ['लखनऊ, उत्तर प्रदेश', 'हाँ'], // Q3 Location
    ['छात्रा', 'हाँ'], // Q4 Occupation
    ['कम', 'हाँ'], // Q5 Income
    ['मेरे पास आधार कार्ड और राशन कार्ड है', 'हाँ'], // Q6 Documents (previously looped!)
    ['नहीं', 'हाँ'], // Q7 Disability
    ['ओबीसी', 'हाँ'], // Q8 Category
  ];

  for (const [ans, confirm] of steps) {
    res = processCallerTurn(res.nextState, ans);
    assert.ok(
      !res.answeredMidCallQuestion,
      `Answer "${ans}" should NOT have been hijacked as mid-call Q&A`,
    );
    if (res.nextState.pendingConfirmation) {
      res = processCallerTurn(res.nextState, confirm);
    }
  }

  assert.equal(res.nextState.facts.age, 19);
  assert.equal(res.nextState.facts.occupation, 'student');
  assert.ok(Array.isArray(res.nextState.facts.documents));
  assert.ok(res.nextState.facts.documents.includes('aadhaar'));
  assert.ok(res.nextState.facts.documents.includes('ration_card'));
  assert.equal(res.nextState.step, 'VISIT_CONFIRMATION');

  // Verify scholarships rank at the very top for the 19yo Hindi student,
  // and irrelevant pregnancy/maternity & APY retirement pension schemes are excluded!
  const top5Ids = res.nextState.matchedSchemes.slice(0, 5).map((m) => m.scheme.id);
  const allIds = res.nextState.matchedSchemes.map((m) => m.scheme.id);
  assert.ok(top5Ids.includes('nsp-post-matric'), `Expected nsp-post-matric in top 5, got: ${top5Ids.join(', ')}`);
  assert.ok(top5Ids.includes('pm-usp-csss'), `Expected pm-usp-csss in top 5, got: ${top5Ids.join(', ')}`);
  assert.ok(top5Ids.includes('pm-yasasvi'), `Expected pm-yasasvi in top 5, got: ${top5Ids.join(', ')}`);
  assert.ok(!allIds.includes('jsy'), 'JSY pregnancy scheme must not match 19yo student');
  assert.ok(!allIds.includes('pmmvy'), 'PMMVY maternity scheme must not match 19yo student');
  assert.ok(!allIds.includes('apy'), 'APY retirement pension must not match 19yo student');
});

test('QA-FIX-02 [MAJOR]: Unemployed 25yo youth parses as job_seeker (not Wage Worker), ranks skill/employment schemes #1-5, and excludes Nikshay Poshan TB', () => {
  assert.equal(parseOccupation('unemployed'), 'job_seeker');
  assert.equal(parseOccupation('I am unemployed and looking for work'), 'job_seeker');
  assert.equal(parseOccupation('बेरोजगार हूँ'), 'job_seeker');

  const { matched } = evaluateSchemes({
    age: 25,
    ageBand: deriveAgeBand(25),
    gender: 'male',
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    village: 'Lucknow',
    locationRaw: 'Lucknow, Uttar Pradesh',
    occupation: 'job_seeker',
    incomeBand: 'low',
    documents: ['aadhaar', 'bank_account'],
    disabilityUdid: 'no',
    category: 'general',
    nearMissAnswers: {},
  });

  const top5Ids = matched.slice(0, 5).map((m) => m.scheme.id);
  const allIds = matched.map((m) => m.scheme.id);

  assert.ok(top5Ids.includes('ddu-gky'), `Expected DDU-GKY in top 5, got: ${top5Ids.join(', ')}`);
  assert.ok(top5Ids.includes('pmkvy'), `Expected PMKVY in top 5, got: ${top5Ids.join(', ')}`);
  assert.ok(top5Ids.includes('mgnrega'), `Expected MGNREGA in top 5, got: ${top5Ids.join(', ')}`);
  assert.ok(top5Ids.includes('e-shram'), `Expected e-Shram in top 5, got: ${top5Ids.join(', ')}`);
  assert.ok(!allIds.includes('nikshay-poshan'), 'TB Nikshay Poshan must not match unemployed job_seeker');
});

test('QA-FIX-03 [MINOR]: Language Lock preserves Tamil/Telugu/Hindi across gibberish 200-char input and returns helpful in-language hint', () => {
  let state = switchCallLanguage(startCall('en').nextState, 'ta', true);
  assert.equal(state.language, 'ta');
  assert.equal(state.languageLocked, true);

  // Move to Q1_AGE in Tamil
  let res = processCallerTurn(state, 'ஆம்');
  assert.equal(res.nextState.step, 'Q1_AGE');
  assert.equal(res.detectedLanguage, 'ta');

  // Send 200-character garbage string
  const garbage = 'xkqzjwpvbnmflrtghycdksqwzpxcvbnm'.repeat(6);
  res = processCallerTurn(res.nextState, garbage);

  // Must NOT switch back to English, must stay on Q1_AGE, and must include a helpful Tamil example hint!
  assert.equal(res.detectedLanguage, 'ta');
  assert.equal(res.nextState.language, 'ta');
  assert.equal(res.nextState.step, 'Q1_AGE');
  assert.ok(res.agentUtterance.includes('25') || res.agentUtterance.includes('62'), 'Expected concrete age example hint');

  // Even an English word while locked stays in Tamil
  res = processCallerTurn(res.nextState, 'yes I have card');
  assert.equal(res.detectedLanguage, 'ta');
  assert.equal(res.nextState.language, 'ta');
});

test('QA-FIX-04 [ROUND 3]: Hindi multi-fact negation "कोई दिव्यांगता नहीं" records disabilityUdid=no and puts scholarships #1-4 with zero disability schemes', () => {
  let res = startCall('hi', { languageLocked: true });
  res = processCallerTurn(res.nextState, 'हाँ शुरू करें');

  const priorSteps: Array<[string, string]> = [
    ['19', 'हाँ'],
    ['महिला', 'हाँ'],
    ['लखनऊ, उत्तर प्रदेश', 'हाँ'],
    ['छात्रा', 'हाँ'],
    ['कम', 'हाँ'],
  ];
  for (const [ans, confirm] of priorSteps) {
    res = processCallerTurn(res.nextState, ans);
    if (res.nextState.pendingConfirmation) {
      res = processCallerTurn(res.nextState, confirm);
    }
  }
  assert.equal(res.nextState.step, 'Q6_DOCUMENTS');

  // Exact Round 3 Hindi multi-fact reply combining documents + negated disability ("कोई दिव्यांगता नहीं") + OBC
  res = processCallerTurn(
    res.nextState,
    'मेरे पास आधार कार्ड और राशन कार्ड है, कोई दिव्यांगता नहीं है, ओबीसी',
  );
  if (res.nextState.pendingConfirmation) {
    res = processCallerTurn(res.nextState, 'हाँ');
  }

  assert.equal(res.nextState.facts.disabilityUdid, 'no', 'कोई दिव्यांगता नहीं must be parsed as no, NEVER yes');
  assert.equal(res.nextState.facts.category, 'obc');
  assert.ok(Array.isArray(res.nextState.facts.documents));
  assert.ok(res.nextState.facts.documents.includes('aadhaar'));
  assert.ok(res.nextState.facts.documents.includes('ration_card'));

  const top4Ids = res.nextState.matchedSchemes.slice(0, 4).map((m) => m.scheme.id);
  const allIds = res.nextState.matchedSchemes.map((m) => m.scheme.id);
  assert.ok(top4Ids.includes('nsp-post-matric'), `Expected nsp-post-matric in top 4, got ${top4Ids.join(', ')}`);
  assert.ok(top4Ids.includes('pm-usp-csss'), `Expected pm-usp-csss in top 4, got ${top4Ids.join(', ')}`);
  assert.ok(top4Ids.includes('pm-yasasvi'), `Expected pm-yasasvi in top 4, got ${top4Ids.join(', ')}`);
  assert.ok(top4Ids.includes('vidyalakshmi-edu'), `Expected vidyalakshmi-edu in top 4, got ${top4Ids.join(', ')}`);
  assert.ok(!allIds.includes('igndps'), 'Disability pension IGNDPS must not match when disabilityUdid=no');
  assert.ok(!allIds.includes('adip-aids'), 'ADIP disability aids must not match when disabilityUdid=no');
  assert.ok(!allIds.includes('udid-card'), 'UDID card scheme must not match when disabilityUdid=no');
});

test('QA-FIX-05 [ROUND 3]: Exact phrase "I am unemployed, looking for work" parses as job_seeker on first attempt (never Wage Worker)', () => {
  assert.equal(parseOccupation('I am unemployed, looking for work'), 'job_seeker');

  let res = startCall('en', { languageLocked: true });
  res = processCallerTurn(res.nextState, 'yes');
  for (const ans of ['25', 'yes', 'male', 'yes', 'Lucknow, Uttar Pradesh', 'yes']) {
    res = processCallerTurn(res.nextState, ans);
  }
  assert.equal(res.nextState.step, 'Q4_OCCUPATION');

  const beforeQ4 = res.nextState;
  res = processCallerTurn(beforeQ4, 'I am unemployed, looking for work');
  const parsedOccupation =
    res.nextState.facts.occupation ?? res.nextState.pendingConfirmation?.parsedValue;
  assert.equal(parsedOccupation, 'job_seeker', 'Must parse as job_seeker on the very first attempt');
});

