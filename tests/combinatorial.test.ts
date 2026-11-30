import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_SCHEMES } from '../src/data/schemesCatalogue';
import { processCallerTurn, startCall } from '../src/engine/fsm';
import {
  buildUnifiedPapersChecklist,
  deriveAgeBand,
  evaluateSchemes,
} from '../src/engine/matcher';
import {
  CategoryOption,
  CitizenFacts,
  GenderOption,
  IncomeBand,
  OccupationOption,
  TriState,
} from '../src/types/welfare';

function buildFacts(params: {
  age: number;
  gender: GenderOption;
  state: string;
  occupation: OccupationOption;
  incomeBand: IncomeBand;
  disabilityUdid: TriState;
  category: CategoryOption;
  sowedCrop?: boolean;
}): CitizenFacts {
  return {
    age: params.age,
    ageBand: deriveAgeBand(params.age),
    gender: params.gender,
    state: params.state,
    district: params.state === 'Telangana' ? 'Siddipet' : 'Bengaluru Rural',
    village: params.state === 'Telangana' ? 'Gajwel' : 'Devanahalli',
    locationRaw:
      params.state === 'Telangana'
        ? 'Gajwel, Siddipet, Telangana'
        : 'Devanahalli, Bengaluru Rural, Karnataka',
    occupation: params.occupation,
    incomeBand: params.incomeBand,
    documents: ['aadhaar', 'ration_card'],
    disabilityUdid: params.disabilityUdid,
    category: params.category,
    nearMissAnswers: params.sowedCrop ? { sowed_crop_this_season: 'yes' } : {},
  };
}

test('1. Cartesian Combinatorial Sweep across all 2,304 core workflow profiles validates every invariant', () => {
  const ages = [14, 24, 42, 62];
  const genders: GenderOption[] = ['male', 'female'];
  const states = ['Telangana', 'Karnataka'];
  const occupations: OccupationOption[] = [
    'farmer',
    'wage_worker',
    'street_vendor',
    'homemaker',
    'artisan',
    'small_business',
    'student',
    'senior_retired',
  ];
  const incomeBands: IncomeBand[] = ['low', 'medium', 'higher'];
  const disabilities: TriState[] = ['yes', 'no'];
  const categories: CategoryOption[] = ['sc', 'obc', 'general'];

  let totalProfiles = 0;
  let minCount = Infinity;
  let maxCount = -Infinity;
  let sumCount = 0;
  let minProfileLabel = '';
  let maxProfileLabel = '';

  for (const age of ages) {
    for (const gender of genders) {
      for (const state of states) {
        for (const occupation of occupations) {
          for (const incomeBand of incomeBands) {
            for (const disabilityUdid of disabilities) {
              for (const category of categories) {
                totalProfiles += 1;
                const facts = buildFacts({
                  age,
                  gender,
                  state,
                  occupation,
                  incomeBand,
                  disabilityUdid,
                  category,
                  sowedCrop: occupation === 'farmer',
                });

                const { matched } = evaluateSchemes(facts);
                const papers = buildUnifiedPapersChecklist(matched, facts.documents);

                // Basic integrity: arrays valid, no NaN/undefined
                assert.ok(Array.isArray(matched));
                assert.ok(Array.isArray(papers.have) && Array.isArray(papers.missing));

                // Zero duplicate scheme IDs & zero closed schemes (e.g., PMGDISHA)
                const seenIds = new Set<string>();
                for (const item of matched) {
                  const s = item.scheme;
                  assert.ok(s && typeof s.id === 'string' && s.id.length > 0);
                  assert.ok(!seenIds.has(s.id), `Duplicate scheme ID ${s.id} for profile ${JSON.stringify(facts)}`);
                  seenIds.add(s.id);

                  assert.notEqual(s.closed, true, `Closed scheme ${s.id} leaked into matches`);
                  assert.ok(
                    !/pmgdisha/i.test(s.id),
                    `Discontinued scheme ${s.id} must never appear in matched results`,
                  );

                  // Mutual-exclusion invariants
                  if (age < 60) {
                    const isSeniorOnly =
                      (s.eligibility.minAge !== undefined && s.eligibility.minAge >= 60) ||
                      (s.eligibility.ageBands !== undefined &&
                        s.eligibility.ageBands.length === 1 &&
                        s.eligibility.ageBands[0] === '60_plus');
                    assert.equal(
                      isSeniorOnly,
                      false,
                      `Age ${age} matched 60+ scheme ${s.id}`,
                    );
                  }

                  if (gender === 'male') {
                    const isWomenOnly =
                      s.eligibility.genders !== undefined &&
                      s.eligibility.genders.length === 1 &&
                      s.eligibility.genders[0] === 'female';
                    assert.equal(
                      isWomenOnly,
                      false,
                      `Male profile matched women-only scheme ${s.id}`,
                    );
                  }

                  if (state !== 'Telangana') {
                    assert.notEqual(
                      s.level,
                      'telangana',
                      `Non-Telangana (${state}) profile matched Telangana scheme ${s.id}`,
                    );
                  }

                  if (disabilityUdid !== 'yes') {
                    assert.notEqual(
                      s.eligibility.requiresDisability,
                      true,
                      `Non-UDID profile matched disability scheme ${s.id}`,
                    );
                  }
                }

                const count = matched.length;
                sumCount += count;
                if (count < minCount) {
                  minCount = count;
                  minProfileLabel = `${age}yo ${gender} ${occupation} ${incomeBand} ${category} udid=${disabilityUdid} ${state}`;
                }
                if (count > maxCount) {
                  maxCount = count;
                  maxProfileLabel = `${age}yo ${gender} ${occupation} ${incomeBand} ${category} udid=${disabilityUdid} ${state}`;
                }
              }
            }
          }
        }
      }
    }
  }

  assert.equal(totalProfiles, 2304);
  const avgCount = Number((sumCount / totalProfiles).toFixed(2));
  console.log(
    `[COMBINATORIAL SWEEP] Profiles tested: ${totalProfiles} | Min schemes: ${minCount} (${minProfileLabel}) | Max schemes: ${maxCount} (${maxProfileLabel}) | Avg: ${avgCount}`,
  );
  assert.ok(minCount >= 0 && minCount <= 6, `Unexpected minCount=${minCount}`);
  assert.ok(maxCount >= 18 && maxCount <= 40, `Unexpected maxCount=${maxCount}`);
});

test('2. 100% Active Scheme Reachability Check verifies zero dead eligibility tags in schemesCatalogue.ts', () => {
  const activeSchemes = ALL_SCHEMES.filter((s) => !s.closed);
  const hitCounts = new Map<string, number>();
  for (const s of activeSchemes) {
    hitCounts.set(s.id, 0);
  }

  // Full eligibility boundary domain covering child (<10 Sukanya), student (14), youth (24), adult (42), senior (62, 66, 72)
  // and all 5 categories (sc, st, obc, minority, general)
  const ages = [8, 14, 24, 42, 62, 66, 72];
  const genders: GenderOption[] = ['male', 'female'];
  const states = ['Telangana', 'Karnataka'];
  const occupations: OccupationOption[] = [
    'farmer',
    'wage_worker',
    'street_vendor',
    'homemaker',
    'artisan',
    'small_business',
    'student',
    'senior_retired',
  ];
  const incomeBands: IncomeBand[] = ['low', 'medium', 'higher'];
  const disabilities: TriState[] = ['yes', 'no'];
  const categories: CategoryOption[] = ['sc', 'st', 'obc', 'minority', 'general'];

  for (const age of ages) {
    for (const gender of genders) {
      for (const state of states) {
        for (const occupation of occupations) {
          for (const incomeBand of incomeBands) {
            for (const disabilityUdid of disabilities) {
              for (const category of categories) {
                const facts = buildFacts({
                  age,
                  gender,
                  state,
                  occupation,
                  incomeBand,
                  disabilityUdid,
                  category,
                  sowedCrop: true,
                });
                const { matched } = evaluateSchemes(facts);
                for (const m of matched) {
                  hitCounts.set(m.scheme.id, (hitCounts.get(m.scheme.id) ?? 0) + 1);
                }
              }
            }
          }
        }
      }
    }
  }

  const unreachable = activeSchemes
    .filter((s) => (hitCounts.get(s.id) ?? 0) === 0)
    .map((s) => s.id);

  assert.deepEqual(
    unreachable,
    [],
    `Unreachable active schemes detected (broken eligibility tags): ${unreachable.join(', ')}`,
  );
  console.log(
    `[REACHABILITY CHECK] 100% reachable: ${activeSchemes.length}/${activeSchemes.length} active schemes matched (closed excluded: ${ALL_SCHEMES.length - activeSchemes.length})`,
  );
});

test('3a. Extreme-Boundary Full FSM Call: Lowest-Match Profile handles minimal/zero matches gracefully without crashing', () => {
  let res = startCall('en');
  res = processCallerTurn(res.nextState, 'Yes, I am a 35 year old man from Bengaluru, Karnataka');
  res = processCallerTurn(res.nextState, 'I run a small business with higher income');
  res = processCallerTurn(
    res.nextState,
    'I have Aadhaar and bank account, no disability certificate, general',
  );

  // Should advance smoothly to Stage 4 VISIT_CONFIRMATION without crashing or empty-list errors
  assert.equal(res.nextState.step, 'VISIT_CONFIRMATION');
  assert.ok(res.agentUtterance.length > 40);
  assert.ok(!/undefined|NaN/i.test(res.agentUtterance));

  // If any universal schemes matched, verify every spoken scheme includes "likely"
  if (res.nextState.matchedSchemes.length > 0) {
    assert.ok(res.agentUtterance.includes('likely, to be confirmed with your documents at home'));
  }

  // Confirm visit slot -> Stage 5 Decided Work with case number spoken twice
  res = processCallerTurn(res.nextState, 'Yes, that slot works');
  assert.equal(res.nextState.step, 'DECIDED_WORK_COMPLETE');
  assert.ok(res.createdCase);
  const caseNum = res.createdCase!.caseNumber;
  assert.ok(
    res.agentUtterance.split(caseNum).length - 1 >= 2,
    `Expected case number ${caseNum} spoken twice on minimal-match call`,
  );
});

test('3b. Extreme-Boundary Full FSM Call: Highest-Match Profile (62yo low-income SC woman farmer in Telangana with UDID) caps spoken shortlist while preserving full handoff file', () => {
  let res = startCall('en');
  res = processCallerTurn(
    res.nextState,
    'Yes, I am a 62 year old woman from Gajwel, Siddipet, Telangana',
  );
  res = processCallerTurn(res.nextState, 'I am a farmer with low income');
  res = processCallerTurn(
    res.nextState,
    'I have Aadhaar and ration card, yes disability certificate, SC',
  );

  // Stage 3 PMFBY near-miss question
  assert.equal(res.nextState.step, 'NEAR_MISS_QUESTION');
  res = processCallerTurn(res.nextState, 'Yes, I sowed a crop');
  assert.equal(res.nextState.step, 'VISIT_CONFIRMATION');

  // Full matched list is attached (>= 20 schemes), while spoken list is capped concisely at 8 + overflow note!
  const totalMatched = res.nextState.matchedSchemes.length;
  assert.ok(totalMatched >= 20, `Expected high-overlap profile >= 20 schemes, got ${totalMatched}`);

  const likelyLineCount =
    res.agentUtterance.split('likely, to be confirmed with your documents at home').length - 1;
  assert.equal(
    likelyLineCount,
    8,
    `Expected spoken Stage 4 shortlist capped at 8 highest-impact schemes, got ${likelyLineCount}`,
  );
  assert.ok(
    res.agentUtterance.includes(`Plus ${totalMatched - 8} more likely schemes are attached`),
    'Expected overflow note explaining remaining schemes are attached to local agent file',
  );

  // Confirm visit slot -> Stage 5 Decided Work attaches FULL matched list & speaks case number twice
  res = processCallerTurn(res.nextState, 'Yes, Tuesday morning works');
  assert.equal(res.nextState.step, 'DECIDED_WORK_COMPLETE');
  assert.ok(res.createdCase);
  assert.equal(res.createdCase!.matchedSchemes.length, totalMatched);

  const caseNum = res.createdCase!.caseNumber;
  assert.ok(
    res.agentUtterance.split(caseNum).length - 1 >= 2,
    `Expected case number ${caseNum} spoken at least twice`,
  );
  console.log(
    `[EXTREME MAX CALL] Total attached to agent handoff: ${totalMatched} schemes | Spoken on call: 8 highest-impact | Case: ${caseNum}`,
  );
});
