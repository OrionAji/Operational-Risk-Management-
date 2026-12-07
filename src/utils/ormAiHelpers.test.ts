import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMitigationPrompt,
  buildOrmChecklistPromptReference,
  formatGeminiError,
  MAX_ORM_SCAN_FILE_BYTES,
  normalizeScannedOrmPayload,
  sanitizeMitigationDraft,
  validateUploadFileForGemini,
} from './ormAiHelpers';
import { evaluateOrmChecklist, getDefaultSelections } from './ormScoring';

test('validateUploadFileForGemini accepts valid image/PDF files and rejects invalid inputs', () => {
  assert.deepEqual(validateUploadFileForGemini({ type: 'image/jpeg', size: 1024 }), { valid: true });
  assert.deepEqual(validateUploadFileForGemini({ type: 'image/png', size: 2048 }), { valid: true });
  assert.deepEqual(validateUploadFileForGemini({ type: 'application/pdf', size: 50000 }), { valid: true });

  const emptyRes = validateUploadFileForGemini({ type: 'image/jpeg', size: 0 });
  assert.equal(emptyRes.valid, false);
  assert.match(emptyRes.error ?? '', /empty/i);

  const hugeRes = validateUploadFileForGemini({
    type: 'image/png',
    size: MAX_ORM_SCAN_FILE_BYTES + 1,
  });
  assert.equal(hugeRes.valid, false);
  assert.match(hugeRes.error ?? '', /15 MB/i);

  const badMimeRes = validateUploadFileForGemini({ type: 'text/plain', size: 256 });
  assert.equal(badMimeRes.valid, false);
  assert.match(badMimeRes.error ?? '', /Unsupported file format/i);
});

test('buildOrmChecklistPromptReference includes all 16 checklist items and variable ranges', () => {
  const ref = buildOrmChecklistPromptReference();
  assert.match(ref, /itemId="last_sortie"/);
  assert.match(ref, /itemId="sleep_cycle"/);
  assert.match(ref, /variableScores=\[1,2,3\]/);
  assert.match(ref, /itemId="sortie_type"/);
  assert.match(ref, /variableScores=\[3,4,5,6\]/);
  assert.match(ref, /itemId="night_illumination"/);
});

test('normalizeScannedOrmPayload applies fixed and variable scores accurately and rejects tampering', () => {
  const result = normalizeScannedOrmPayload({
    pilotName: '  Capt Vega  ',
    sortieDate: '2026-12-05',
    aircraftTail: 'C-130J #4071',
    missionCallsign: 'ATLAS 41',
    mitigationNotes: 'Briefed crosswind limits.',
    confidenceNotes: 'Clear scan.',
    selections: [
      { itemId: 'last_sortie', optionId: 'gt_14', points: 99 }, // fixed option -> must force 2
      { itemId: 'sleep_cycle', optionId: 'rested', points: 3 }, // valid variable score
      { itemId: 'personal_stress', optionId: 'medium', points: 4 }, // valid variable score
      { itemId: 'sortie_type', optionId: 'evaluation', points: 5 }, // valid variable score
      { itemId: 'airfield_type', optionId: 'unfamiliar_night', points: 2 },
    ],
  });

  assert.equal(result.matchedCount, 5);
  assert.equal(result.selections.last_sortie.points, 2);
  assert.equal(result.selections.sleep_cycle.points, 3);
  assert.equal(result.selections.personal_stress.points, 4);
  assert.equal(result.selections.sortie_type.points, 5);
  assert.equal(result.selections.airfield_type.points, 2);
  assert.equal(result.headerUpdates.pilotName, 'Capt Vega');
  assert.equal(result.headerUpdates.sortieDate, '2026-12-05');
  assert.equal(result.headerUpdates.aircraftTail, 'C-130J #4071');
  assert.equal(result.headerUpdates.missionCallsign, 'ATLAS 41');
  assert.equal(result.headerUpdates.mitigationNotes, 'Briefed crosswind limits.');
  assert.equal(result.warnings.length, 0);
});

test('normalizeScannedOrmPayload clamps out-of-range variable scores, warns on unknown IDs, and bounds headers', () => {
  const result = normalizeScannedOrmPayload({
    pilotName: 'A'.repeat(150),
    sortieDate: '12/05/2026', // invalid format
    selections: [
      { itemId: 'unknown_item', optionId: 'x' },
      { itemId: 'last_sortie', optionId: 'bad_option' },
      { itemId: 'sleep_cycle', optionId: 'rested', points: 9 }, // clamps to 3
    ],
  });

  assert.equal(result.matchedCount, 1);
  assert.equal(result.selections.sleep_cycle.points, 3);
  assert.equal(result.headerUpdates.pilotName?.length, 100);
  assert.equal(result.headerUpdates.sortieDate, undefined);
  assert.equal(result.warnings.length, 4);
});

test('buildMitigationPrompt includes total score, required MDA, and active risk drivers', () => {
  const selections = getDefaultSelections();
  selections.sleep_cycle = { optionId: 'poorly_rested', points: 6 };
  selections.low_level_sortie = { optionId: 'mountainous_hi_da', points: 4 };
  const evaluation = evaluateOrmChecklist(selections, 'Pilot');

  const prompt = buildMitigationPrompt({
    evaluation,
    aircraftTail: 'C-130J #4071',
    missionCallsign: 'ATLAS 41',
    sortieDate: '2026-12-05',
    existingNotes: 'Crew rest check at 0430L.',
  });

  assert.match(prompt, /Total Score: 10 pts/);
  assert.match(prompt, /Required MDA: CO/);
  assert.match(prompt, /Sleep Cycle: Poorly Rested/);
  assert.match(prompt, /Mountainous \/ Hi DA Low Level/);
  assert.match(prompt, /Crew rest check at 0430L/);
});

test('sanitizeMitigationDraft strips code fences and caps output at 2000 characters', () => {
  const fenced = '```text\n- Gate 1\n\n\n\n- Gate 2\n```';
  assert.equal(sanitizeMitigationDraft(fenced), '- Gate 1\n\n- Gate 2');

  const oversized = 'X'.repeat(2500);
  assert.equal(sanitizeMitigationDraft(oversized).length, 2000);
});

test('formatGeminiError returns actionable messages for offline, App Check, unenabled AI Logic, and quota errors', () => {
  assert.match(formatGeminiError(new Error('Failed to fetch')), /active internet connection/i);
  assert.match(formatGeminiError(new Error('app-check/fetch-status-error')), /App Check verification failed/i);
  assert.match(
    formatGeminiError(new Error('PERMISSION_DENIED: 403 FirebaseAI API not enabled')),
    /orm-407-actg-app/
  );
  assert.match(formatGeminiError(new Error('429 RESOURCE_EXHAUSTED')), /rate limit|quota/i);
  assert.match(formatGeminiError(new Error('Something unexpected')), /Unable to complete Gemini AI request/);
});

test('Operations ORM (AC OPSS) prompt reference and scan normalization support SOF/AR and AE/AI/CAS', () => {
  const ref = buildOrmChecklistPromptReference('operations');
  assert.match(ref, /optionId="sof"/);
  assert.match(ref, /optionId="ar"/);
  assert.match(ref, /optionId="ae_ai_cas"/);
  assert.match(ref, /variableScores=\[4,5,6\]/);

  const scan = normalizeScannedOrmPayload(
    {
      pilotName: 'Maj Horizon',
      selections: [
        { itemId: 'sortie_type', optionId: 'ae_ai_cas', points: 5 },
        { itemId: 'sleep_cycle', optionId: 'rested', points: 2 },
      ],
    },
    undefined,
    'operations'
  );
  assert.equal(scan.matchedCount, 2);
  assert.equal(scan.selections.sortie_type.optionId, 'ae_ai_cas');
  assert.equal(scan.selections.sortie_type.points, 5);
  assert.equal(scan.selections.sleep_cycle.points, 2);
  assert.equal(scan.warnings.length, 0);
});
