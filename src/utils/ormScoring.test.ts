import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canUserApproveOrm,
  classifyRiskLevel,
  evaluateOrmChecklist,
  getDefaultSelections,
  getUserRoleForOrmType,
  hasCommandAuthority,
  resolveRequiredMda,
  RISK_TIER_CONFIG,
  validateOrmHeaderAndMitigation,
} from './ormScoring';
import {
  ORM_CHECKLIST_ITEMS,
  OPERATIONS_ORM_CHECKLIST_ITEMS,
} from '../data/ormChecklist';
import type { UserRoleProfile } from '../types/orm';

test('checklist contains all 16 required ORM items across Sections A, B, and C', () => {
  assert.equal(ORM_CHECKLIST_ITEMS.length, 16);
  const secA = ORM_CHECKLIST_ITEMS.filter((i) => i.section === 'A');
  const secB = ORM_CHECKLIST_ITEMS.filter((i) => i.section === 'B');
  const secC = ORM_CHECKLIST_ITEMS.filter((i) => i.section === 'C');
  assert.equal(secA.length, 8);
  assert.equal(secB.length, 4);
  assert.equal(secC.length, 4);
});

test('baseline selections score 0 (LOW RISK, #2E7D32, auto-CLEARED)', () => {
  const evalResult = evaluateOrmChecklist(getDefaultSelections(), 'Pilot');
  assert.equal(evalResult.totalScore, 0);
  assert.equal(evalResult.riskLevel, 'LOW');
  assert.equal(evalResult.riskMeta.colorHex, '#2E7D32');
  assert.equal(evalResult.requiredMdaRole, 'Pilot');
  assert.equal(evalResult.initialStatus, 'CLEARED');
  assert.equal(evalResult.requiresMitigation, false);
  assert.equal(evalResult.topRiskDrivers.length, 0);
});

test('four-tier risk boundaries map strictly to exact colors and statuses', () => {
  assert.equal(classifyRiskLevel(5), 'LOW');
  assert.equal(RISK_TIER_CONFIG.LOW.colorHex, '#2E7D32');

  assert.equal(classifyRiskLevel(6), 'MODERATE');
  assert.equal(classifyRiskLevel(12), 'MODERATE');
  assert.equal(RISK_TIER_CONFIG.MODERATE.colorHex, '#F57F17');

  assert.equal(classifyRiskLevel(13), 'HIGH');
  assert.equal(classifyRiskLevel(15), 'HIGH');
  assert.equal(RISK_TIER_CONFIG.HIGH.colorHex, '#E65100');

  assert.equal(classifyRiskLevel(16), 'SEVERE');
  assert.equal(classifyRiskLevel(34), 'SEVERE');
  assert.equal(RISK_TIER_CONFIG.SEVERE.colorHex, '#C62828');
});

test('variable exact-score pickers (Sleep Cycle 1-3, Personal Stress 1-4, Evaluation 3-6) calculate accurately', () => {
  const selections = getDefaultSelections();
  selections.sleep_cycle = { optionId: 'rested', points: 3 };
  selections.personal_stress = { optionId: 'medium', points: 4 };
  selections.sortie_type = { optionId: 'evaluation', points: 6 };

  const result = evaluateOrmChecklist(selections, 'Pilot');
  assert.equal(result.totalScore, 13);
  assert.equal(result.sectionScores.A, 7);
  assert.equal(result.sectionScores.B, 6);
  assert.equal(result.sectionScores.C, 0);
  assert.equal(result.riskLevel, 'HIGH');
  assert.equal(result.requiredMdaRole, 'GOO');
  assert.equal(result.initialStatus, 'PENDING GOO SIGN-OFF');
  assert.equal(result.requiresMitigation, true);
  assert.equal(result.topRiskDrivers.length, 3);
  assert.match(result.topRiskDrivers[0], /Sortie Type: Evaluation \(6 pts\) \(\+6\)/);
});

test('MDA routing follows exact score thresholds for Pilot, CO, GOO, and Comd', () => {
  // <= 5 pts: always Pilot Flying (auto-cleared)
  assert.equal(resolveRequiredMda(5, 'Pilot').requiredMdaRole, 'Pilot');
  assert.equal(resolveRequiredMda(5, 'CO').requiredMdaRole, 'Pilot');

  // 6-12 pts: routed to CO regardless of submitter role
  const coAt12 = resolveRequiredMda(12, 'CO');
  assert.equal(coAt12.requiredMdaRole, 'CO');
  assert.equal(coAt12.escalated, false);
  assert.equal(resolveRequiredMda(9, 'Pilot').requiredMdaRole, 'CO');

  // 13-15 pts: routed to GOO (even when submitted by CO)
  const coAt13 = resolveRequiredMda(13, 'CO');
  assert.equal(coAt13.requiredMdaRole, 'GOO');
  assert.equal(coAt13.escalated, false);
  assert.equal(resolveRequiredMda(15, 'GOO').requiredMdaRole, 'GOO');

  // 16+ pts: routed to Comd (even when submitted by CO or GOO)
  assert.equal(resolveRequiredMda(16, 'CO').requiredMdaRole, 'Comd');
  assert.equal(resolveRequiredMda(16, 'GOO').requiredMdaRole, 'Comd');
  assert.equal(resolveRequiredMda(18, 'Comd').requiredMdaRole, 'Comd');
});

test('canUserApproveOrm enforces rank authority thresholds including self-authorization within authority', () => {
  const pilotUser: UserRoleProfile = {
    uid: 'uid_pilot',
    displayName: '1Lt Brooks',
    rankCallsign: '1Lt / VIPER',
    commandRole: 'Pilot',
    status: 'Verified',
    isAdmin: false,
    createdAt: '',
    updatedAt: '',
  };
  const coUser: UserRoleProfile = { ...pilotUser, uid: 'uid_co', displayName: 'Maj Vance', commandRole: 'CO' };
  const gooUser: UserRoleProfile = { ...pilotUser, uid: 'uid_goo', displayName: 'LtCol Rostova', commandRole: 'GOO' };
  const comdUser: UserRoleProfile = { ...pilotUser, uid: 'uid_comd', displayName: 'Col Steel', commandRole: 'Comd' };

  // Pilot cannot approve any elevated ORM (even own)
  assert.equal(
    canUserApproveOrm(pilotUser, { pilotId: 'uid_pilot', requiredMdaRole: 'CO', status: 'PENDING CO SIGN-OFF' }).allowed,
    false
  );

  // CO can approve <= 12 (CO) missions INCLUDING their own, but NOT 13-15 (GOO) or 16+ (Comd)
  assert.equal(
    canUserApproveOrm(coUser, { pilotId: 'uid_co', requiredMdaRole: 'CO', status: 'PENDING CO SIGN-OFF' }).allowed,
    true
  );
  assert.equal(
    canUserApproveOrm(coUser, { pilotId: 'uid_co', requiredMdaRole: 'GOO', status: 'PENDING GOO SIGN-OFF' }).allowed,
    false
  );
  assert.equal(
    canUserApproveOrm(coUser, { pilotId: 'uid_p1', requiredMdaRole: 'GOO', status: 'PENDING GOO SIGN-OFF' }).allowed,
    false
  );
  assert.equal(
    canUserApproveOrm(coUser, { pilotId: 'uid_co', requiredMdaRole: 'Comd', status: 'PENDING COMD SIGN-OFF' }).allowed,
    false
  );

  // GOO can approve <= 15 (CO and GOO) missions INCLUDING their own, but NOT 16+ (Comd)
  assert.equal(
    canUserApproveOrm(gooUser, { pilotId: 'uid_goo', requiredMdaRole: 'CO', status: 'PENDING CO SIGN-OFF' }).allowed,
    true
  );
  assert.equal(
    canUserApproveOrm(gooUser, { pilotId: 'uid_goo', requiredMdaRole: 'GOO', status: 'PENDING GOO SIGN-OFF' }).allowed,
    true
  );
  assert.equal(
    canUserApproveOrm(gooUser, { pilotId: 'uid_co', requiredMdaRole: 'GOO', status: 'PENDING GOO SIGN-OFF' }).allowed,
    true
  );
  assert.equal(
    canUserApproveOrm(gooUser, { pilotId: 'uid_goo', requiredMdaRole: 'Comd', status: 'PENDING COMD SIGN-OFF' }).allowed,
    false
  );

  // Comd can approve all pending missions (CO, GOO, Comd) INCLUDING their own
  assert.equal(
    canUserApproveOrm(comdUser, { pilotId: 'uid_p1', requiredMdaRole: 'CO', status: 'PENDING CO SIGN-OFF' }).allowed,
    true
  );
  assert.equal(
    canUserApproveOrm(comdUser, { pilotId: 'uid_co', requiredMdaRole: 'GOO', status: 'PENDING GOO SIGN-OFF' }).allowed,
    true
  );
  assert.equal(
    canUserApproveOrm(comdUser, { pilotId: 'uid_comd', requiredMdaRole: 'Comd', status: 'PENDING COMD SIGN-OFF' }).allowed,
    true
  );
  // Cannot re-decide an already APPROVED mission
  assert.equal(
    canUserApproveOrm(comdUser, { pilotId: 'uid_comd', requiredMdaRole: 'Comd', status: 'APPROVED' }).allowed,
    false
  );
});

test('form validation enforces mandatory header fields and mitigation notes when score >= 6', () => {
  const baseHeader = {
    pilotName: 'Capt Reyes',
    rankCallsign: 'Capt / VIPER',
    sortieDate: '2026-11-22',
    aircraftTail: 'C-130J #4071',
    missionCallsign: 'ATLAS 41',
    mitigationNotes: '',
  };
  // Score 4 -> valid without mitigation notes
  assert.equal(validateOrmHeaderAndMitigation(baseHeader, 4).length, 0);
  // Score 6 -> requires mitigation notes
  const errsAt6 = validateOrmHeaderAndMitigation(baseHeader, 6);
  assert.equal(errsAt6.length, 1);
  assert.match(errsAt6[0], /Mitigation Notes/);
  // Score 6 with mitigation notes -> valid
  assert.equal(
    validateOrmHeaderAndMitigation({ ...baseHeader, mitigationNotes: 'Briefed fatigue mitigations with crew.' }, 6)
      .length,
    0
  );
});

test('Operations ORM (AC OPSS) checklist has 16 items with SOF/AR (2/3) and AE/AI/CAS (4-6)', () => {
  assert.equal(OPERATIONS_ORM_CHECKLIST_ITEMS.length, 16);
  const sortieItem = OPERATIONS_ORM_CHECKLIST_ITEMS.find((i) => i.id === 'sortie_type');
  assert.ok(sortieItem);
  assert.deepEqual(
    sortieItem.options.map((o) => ({ id: o.id, points: o.points, variableScores: o.variableScores })),
    [
      { id: 'local', points: 0, variableScores: undefined },
      { id: 'off_station', points: 1, variableScores: undefined },
      { id: 'sof', points: 2, variableScores: undefined },
      { id: 'ar', points: 3, variableScores: undefined },
      { id: 'ae_ai_cas', points: 4, variableScores: [4, 5, 6] },
    ]
  );

  const selections = getDefaultSelections('operations');
  selections.sleep_cycle = { optionId: 'poorly_rested', points: 6 };
  selections.sortie_type = { optionId: 'ae_ai_cas', points: 6 };
  selections.airfield_type = { optionId: 'unfamiliar_night', points: 2 };
  const result = evaluateOrmChecklist(selections, 'Pilot', 'operations');
  assert.equal(result.ormType, 'operations');
  assert.equal(result.totalScore, 14);
  assert.equal(result.riskLevel, 'HIGH');
  assert.equal(result.requiredMdaRole, 'ACOO');
  assert.equal(result.initialStatus, 'PENDING ACOO SIGN-OFF');
});

test('Operations ORM MDA routing and dual-role officers (e.g. Comd + ACC) operate without conflict', () => {
  // Operations score thresholds: <=5 Pilot, 6-12 Det Comd, 13-15 ACOO, 16+ ACC
  assert.equal(resolveRequiredMda(5, 'Pilot', 'operations').requiredMdaRole, 'Pilot');
  assert.equal(resolveRequiredMda(12, 'Det Comd', 'operations').requiredMdaRole, 'Det Comd');
  assert.equal(resolveRequiredMda(13, 'Det Comd', 'operations').requiredMdaRole, 'ACOO');
  assert.equal(resolveRequiredMda(15, 'ACOO', 'operations').requiredMdaRole, 'ACOO');
  assert.equal(resolveRequiredMda(16, 'ACOO', 'operations').requiredMdaRole, 'ACC');
  assert.equal(resolveRequiredMda(19, 'ACC', 'operations').requiredMdaRole, 'ACC');

  const detComdUser: UserRoleProfile = {
    uid: 'uid_det',
    displayName: 'Maj Echo',
    rankCallsign: 'Maj / ECHO 01',
    commandRole: 'Pilot',
    opsCommandRole: 'Det Comd',
    status: 'Verified',
    isAdmin: false,
    createdAt: '',
    updatedAt: '',
  };
  const acooUser: UserRoleProfile = {
    ...detComdUser,
    uid: 'uid_acoo',
    displayName: 'LtCol Nova',
    opsCommandRole: 'ACOO',
  };
  const dualComdAccUser: UserRoleProfile = {
    ...detComdUser,
    uid: 'uid_dual',
    displayName: 'Col Iron',
    commandRole: 'Comd',
    opsCommandRole: 'ACC',
    isAdmin: true,
  };

  // Det Comd can approve <= 12 Operations ORM (including own), NOT 13+ (ACOO) and NOT Training CO ORM
  assert.equal(
    canUserApproveOrm(detComdUser, {
      ormType: 'operations',
      pilotId: 'uid_det',
      requiredMdaRole: 'Det Comd',
      status: 'PENDING DET COMD SIGN-OFF',
    }).allowed,
    true
  );
  assert.equal(
    canUserApproveOrm(detComdUser, {
      ormType: 'operations',
      pilotId: 'uid_det',
      requiredMdaRole: 'ACOO',
      status: 'PENDING ACOO SIGN-OFF',
    }).allowed,
    false
  );
  assert.equal(
    canUserApproveOrm(detComdUser, {
      ormType: 'training',
      pilotId: 'uid_p1',
      requiredMdaRole: 'CO',
      status: 'PENDING CO SIGN-OFF',
    }).allowed,
    false
  );

  // ACOO can approve <= 15 Operations ORM (Det Comd & ACOO, including own), NOT 16+ (ACC)
  assert.equal(
    canUserApproveOrm(acooUser, {
      ormType: 'operations',
      pilotId: 'uid_acoo',
      requiredMdaRole: 'ACOO',
      status: 'PENDING ACOO SIGN-OFF',
    }).allowed,
    true
  );
  assert.equal(
    canUserApproveOrm(acooUser, {
      ormType: 'operations',
      pilotId: 'uid_acoo',
      requiredMdaRole: 'ACC',
      status: 'PENDING ACC SIGN-OFF',
    }).allowed,
    false
  );

  // Dual-hatted officer (Comd + ACC) can approve BOTH Training (Comd) and Operations (ACC) ORMs including own
  assert.equal(
    canUserApproveOrm(dualComdAccUser, {
      ormType: 'training',
      pilotId: 'uid_dual',
      requiredMdaRole: 'Comd',
      status: 'PENDING COMD SIGN-OFF',
    }).allowed,
    true
  );
  assert.equal(
    canUserApproveOrm(dualComdAccUser, {
      ormType: 'operations',
      pilotId: 'uid_dual',
      requiredMdaRole: 'ACC',
      status: 'PENDING ACC SIGN-OFF',
    }).allowed,
    true
  );

  // N/A role does not grant command authority and maps to Pilot for ORM submissions
  const opsOnlyPilot: UserRoleProfile = {
    ...detComdUser,
    uid: 'uid_ops_only',
    commandRole: 'N/A',
    opsCommandRole: 'Pilot',
  };
  assert.equal(hasCommandAuthority(opsOnlyPilot), false);
  assert.equal(getUserRoleForOrmType(opsOnlyPilot, 'training'), 'Pilot');
  assert.equal(getUserRoleForOrmType(opsOnlyPilot, 'operations'), 'Pilot');

  const opsOnlyDetComd: UserRoleProfile = {
    ...detComdUser,
    uid: 'uid_ops_det',
    commandRole: 'N/A',
    opsCommandRole: 'Det Comd',
  };
  assert.equal(hasCommandAuthority(opsOnlyDetComd), true);
  assert.equal(getUserRoleForOrmType(opsOnlyDetComd, 'training'), 'Pilot');
  assert.equal(getUserRoleForOrmType(opsOnlyDetComd, 'operations'), 'Det Comd');
  assert.equal(
    canUserApproveOrm(opsOnlyDetComd, {
      ormType: 'training',
      pilotId: 'uid_p1',
      requiredMdaRole: 'CO',
      status: 'PENDING CO SIGN-OFF',
    }).allowed,
    false
  );
  assert.equal(
    canUserApproveOrm(opsOnlyDetComd, {
      ormType: 'operations',
      pilotId: 'uid_ops_det',
      requiredMdaRole: 'Det Comd',
      status: 'PENDING DET COMD SIGN-OFF',
    }).allowed,
    true
  );
});
