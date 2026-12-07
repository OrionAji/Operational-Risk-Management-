import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPrintableOrmFromDraft,
  buildPrintableOrmFromSubmission,
  escapeHtml,
  renderOrmPrintHtml,
} from './ormPrintSheet';
import { evaluateOrmChecklist, getDefaultSelections } from './ormScoring';
import type { OrmSubmission } from '../types/orm';

test('escapeHtml safely encodes HTML metacharacters', () => {
  assert.equal(
    escapeHtml(`<script>alert("x") & 'y'</script>`),
    '&lt;script&gt;alert(&quot;x&quot;) &amp; &#39;y&#39;&lt;/script&gt;'
  );
});

test('renderOrmPrintHtml formats full 407 ACTG paper layout with exact scores and escaping', () => {
  const selections = getDefaultSelections();
  selections.sleep_cycle = { optionId: 'rested', points: 3 };
  selections.personal_stress = { optionId: 'medium', points: 4 };
  selections.sortie_type = { optionId: 'evaluation', points: 6 };
  selections.airfield_type = { optionId: 'unfamiliar_night', points: 2 };
  const evaluation = evaluateOrmChecklist(selections, 'Pilot');

  const record = buildPrintableOrmFromDraft({
    pilotName: 'Capt <Vega>',
    rankCallsign: 'Capt / ATLAS 41',
    pilotRole: 'Pilot',
    sortieDate: '2026-12-05',
    aircraftTail: 'C-130J #4071',
    missionCallsign: 'ATLAS 41',
    mitigationNotes: 'Briefed night landing & <abort> gates.',
    evaluation,
  });

  const html = renderOrmPrintHtml(record);

  assert.match(html, /RESTRICTED/);
  assert.match(html, /OPERATIONAL RISK MANAGEMENT - 407 ACTG/);
  assert.match(html, /HUMAN FACTORS/);
  assert.match(html, /MISSION/);
  assert.match(html, /ENVIRONMENT/);
  assert.match(html, /Last Sortie/);
  assert.match(html, /NIGHT/);
  assert.match(html, /OVERALL RISK/);
  assert.match(html, /LOW RISK/);
  assert.match(html, /MODERATE RISK/);
  assert.match(html, /HIGH RISK/);
  assert.match(html, /SEVERE RISK/);
  assert.match(html, /2 \(Night\)/);
  assert.match(html, /<tr class="total-row">\s*<td colspan="3">TOTAL<\/td>\s*<td>15<\/td>/);
  assert.match(html, /HIGH RISK\s*<span class="active-pill">ACTIVE<\/span>/);
  assert.match(html, /Capt &lt;Vega&gt;/);
  assert.match(html, /Briefed night landing &amp; &lt;abort&gt; gates\./);
});

test('buildPrintableOrmFromSubmission includes Command Sign-Off and escalation details', () => {
  const evaluation = evaluateOrmChecklist(getDefaultSelections(), 'CO');
  const submission: OrmSubmission = {
    id: 'orm_123',
    pilotId: 'uid_co',
    pilotName: 'Maj Reynolds',
    rankCallsign: 'Maj / SPEAR 02',
    pilotRole: 'CO',
    sortieDate: '2026-12-05',
    aircraftTail: 'C-130J #4072',
    missionCallsign: 'SPEAR 02',
    itemizedBreakdown: evaluation.itemizedBreakdown,
    totalScore: 9,
    riskLevel: 'MODERATE',
    baseMdaRole: 'CO',
    requiredMdaRole: 'GOO',
    escalated: true,
    topRiskDrivers: ['Sleep Cycle: Rested (6 - 7 Hrs) (3 pts) (+3)'],
    mitigationNotes: 'Added IP safety observer.',
    status: 'APPROVED',
    decisionByUid: 'uid_goo',
    decisionByName: 'LtCol Mercer',
    decisionByRole: 'GOO',
    commandRemarks: 'Approved with 0500L brief.',
    submittedAt: '2026-12-05T01:00:00.000Z',
    decidedAt: '2026-12-05T01:15:00.000Z',
    updatedAt: '2026-12-05T01:15:00.000Z',
  };

  const html = renderOrmPrintHtml(buildPrintableOrmFromSubmission(submission));
  assert.match(html, /Anti-Self-Approval Escalation Applied: Required MDA escalated to GOO\./);
  assert.match(html, /Command Sign-Off &mdash; LtCol Mercer \(GOO\)/);
  assert.match(html, /Approved with 0500L brief\./);
});

test('renderOrmPrintHtml formats Operations ORM (AC OPSS) sheet with SOF/AR, AE/AI/CAS, and Det Comd/ACOO/ACC', () => {
  const selections = getDefaultSelections('operations');
  selections.sortie_type = { optionId: 'ae_ai_cas', points: 6 };
  selections.sleep_cycle = { optionId: 'poorly_rested', points: 6 };
  selections.personal_stress = { optionId: 'medium', points: 4 };
  const evaluation = evaluateOrmChecklist(selections, 'Pilot', 'operations');

  const record = buildPrintableOrmFromDraft({
    pilotName: 'Capt Falcon',
    rankCallsign: 'Capt / FALCON 01',
    pilotRole: 'Pilot',
    sortieDate: '2026-12-07',
    aircraftTail: 'C-130J #4075',
    missionCallsign: 'SPEAR 11',
    mitigationNotes: 'Briefed CAS deconfliction and crew rest.',
    evaluation,
  });

  const html = renderOrmPrintHtml(record);
  assert.match(html, /OPERATIONAL RISK MANAGEMENT - AC OPSS/);
  assert.match(html, /SOF\\AR/);
  assert.match(html, /AE\/AI\/CAS/);
  assert.match(html, /Det Comd/);
  assert.match(html, /ACOO/);
  assert.match(html, /ACC/);
  assert.match(html, /SEVERE RISK\s*<span class="active-pill">ACTIVE<\/span>/);
});
