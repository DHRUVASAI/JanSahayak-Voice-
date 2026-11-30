import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCompletedCallAnalytics, inferCallSentiment } from './analytics';
import { VILLAGE_AGENTS } from '../data/villageAgents';
import { HandoffCase } from '../types/welfare';

function makeStubCase(overrides: Partial<HandoffCase>): HandoffCase {
  return {
    caseNumber: 'JS-TG-9001',
    createdAt: '2026-11-29T10:00:00.000Z',
    language: 'te',
    villageKey: VILLAGE_AGENTS[0].villageKey,
    agent: VILLAGE_AGENTS[0],
    visitSlot: VILLAGE_AGENTS[0].nextAvailableSlot,
    facts: {
      age: 62,
      ageBand: '60_plus',
      gender: 'male',
      state: 'Telangana',
      district: 'Siddipet',
      village: 'Gajwel',
      locationRaw: 'Gajwel, Siddipet, Telangana',
      occupation: 'farmer',
      incomeBand: 'low',
      documents: ['aadhaar', 'ration_card'],
      disabilityUdid: 'no',
      category: 'obc',
      nearMissAnswers: { sowed_crop_this_season: 'yes' },
    },
    matchedSchemeIds: ['pm-kisan', 'pmfby'],
    matchedSchemes: [],
    papers: { have: ['aadhaar'], missing: ['land_papers'] },
    deadlines: [],
    status: 'new',
    voiceUpdates: [],
    transcript: [],
    metadata: { redactionCount: 0, languageSwitches: ['te'], noiseEvents: 0 },
    ...overrides,
  };
}

test('inferCallSentiment classifies positive, neutral, and concerned calls accurately', () => {
  const pos = inferCallSentiment([
    { id: '1', speaker: 'citizen', text: 'Yes, thank you that works great', language: 'en', timestamp: '', badge: 'confirmed' },
    { id: '2', speaker: 'citizen', text: 'Yes', language: 'en', timestamp: '', badge: 'confirmed' },
  ]);
  assert.equal(pos, 'positive');

  const concerned = inferCallSentiment(
    [
      { id: '1', speaker: 'citizen', text: 'I am worried, pata nahi what documents are missing', language: 'hi', timestamp: '' },
    ],
    { noiseEvents: 2, missingPapersCount: 3 },
  );
  assert.equal(concerned, 'concerned');

  const neutral = inferCallSentiment([
    { id: '1', speaker: 'citizen', text: '62', language: 'en', timestamp: '' },
  ]);
  assert.equal(neutral, 'neutral');
});

test('computeCompletedCallAnalytics aggregates language and sentiment counts accurately', () => {
  const sampleCases: HandoffCase[] = [
    makeStubCase({ caseNumber: 'JS-TG-1', language: 'te', metadata: { redactionCount: 0, languageSwitches: ['te'], noiseEvents: 0, sentiment: 'positive' } }),
    makeStubCase({ caseNumber: 'JS-TG-2', language: 'hi', metadata: { redactionCount: 0, languageSwitches: ['hi'], noiseEvents: 0, sentiment: 'positive' } }),
    makeStubCase({ caseNumber: 'JS-TG-3', language: 'ta', metadata: { redactionCount: 1, languageSwitches: ['ta'], noiseEvents: 1, sentiment: 'concerned' } }),
    makeStubCase({ caseNumber: 'JS-TG-4', language: 'te', metadata: { redactionCount: 0, languageSwitches: ['te'], noiseEvents: 0, sentiment: 'neutral' } }),
  ];

  const stats = computeCompletedCallAnalytics(sampleCases);
  assert.equal(stats.totalCalls, 4);
  assert.equal(stats.positiveShare, 50);
  assert.equal(stats.dominantLanguage, 'తెలుగు');

  const teRow = stats.languageData.find((d) => d.code === 'te');
  const taRow = stats.languageData.find((d) => d.code === 'ta');
  assert.equal(teRow?.count, 2);
  assert.equal(taRow?.count, 1);

  const concernedRow = stats.sentimentData.find((d) => d.key === 'concerned');
  assert.equal(concernedRow?.count, 1);
});
