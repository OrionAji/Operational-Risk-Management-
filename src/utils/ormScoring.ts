import { getOrmChecklistItems } from '../data/ormChecklist';
import type {
  CommandRole,
  MdaRole,
  OpsCommandRole,
  OrmBreakdownEntry,
  OrmEvaluationResult,
  OrmSectionId,
  OrmSelectionMap,
  OrmStatus,
  OrmSubmission,
  OrmType,
  RiskLevel,
  RiskTierMetadata,
  UserRoleProfile,
} from '../types/orm';

export const TRAINING_COMMAND_ROLES: CommandRole[] = ['Pilot', 'CO', 'GOO', 'Comd', 'N/A'];
export const OPS_COMMAND_ROLES: OpsCommandRole[] = ['Pilot', 'Det Comd', 'ACOO', 'ACC', 'N/A'];

export const ROLE_HIERARCHY: Record<CommandRole, number> = {
  'N/A': 0,
  Pilot: 0,
  CO: 1,
  GOO: 2,
  Comd: 3,
};

export const OPS_ROLE_HIERARCHY: Record<OpsCommandRole, number> = {
  'N/A': 0,
  Pilot: 0,
  'Det Comd': 1,
  ACOO: 2,
  ACC: 3,
};

export const ROLE_FULL_LABELS: Record<MdaRole | 'N/A', string> = {
  'N/A': 'Not Applicable (N/A)',
  Pilot: 'Pilot Flying',
  CO: 'CO (Commanding Officer)',
  GOO: 'GOO (Group Operations Officer)',
  Comd: 'Comd (Commander)',
  'Det Comd': 'Det Comd (Detachment Commander)',
  ACOO: 'ACOO (Air Component Operations Officer)',
  ACC: 'ACC (Air Component Commander)',
};

export const RISK_TIER_CONFIG: Record<RiskLevel, RiskTierMetadata> = {
  LOW: {
    level: 'LOW',
    label: 'LOW RISK',
    shortLabel: 'Low',
    colorHex: '#2E7D32',
    bgTintClass: 'bg-[#2E7D32]/10',
    textColorClass: 'text-[#2E7D32]',
    borderColorClass: 'border-[#2E7D32]/30',
    rangeLabel: '0–5 Pts',
    defaultMda: 'Pilot',
    mdaDisplayName: 'Pilot Flying (Auto-Cleared)',
    iconName: 'check',
  },
  MODERATE: {
    level: 'MODERATE',
    label: 'MODERATE RISK',
    shortLabel: 'Moderate',
    colorHex: '#F57F17',
    bgTintClass: 'bg-[#F57F17]/12',
    textColorClass: 'text-[#B45309]',
    borderColorClass: 'border-[#F57F17]/40',
    rangeLabel: '6–12 Pts',
    defaultMda: 'CO',
    mdaDisplayName: 'CO (Commanding Officer)',
    iconName: 'caution',
  },
  HIGH: {
    level: 'HIGH',
    label: 'HIGH RISK',
    shortLabel: 'High',
    colorHex: '#E65100',
    bgTintClass: 'bg-[#E65100]/12',
    textColorClass: 'text-[#C2410C]',
    borderColorClass: 'border-[#E65100]/40',
    rangeLabel: '13–15 Pts',
    defaultMda: 'GOO',
    mdaDisplayName: 'GOO (Group Operations Officer)',
    iconName: 'alert',
  },
  SEVERE: {
    level: 'SEVERE',
    label: 'SEVERE RISK',
    shortLabel: 'Severe',
    colorHex: '#C62828',
    bgTintClass: 'bg-[#C62828]/12',
    textColorClass: 'text-[#C62828]',
    borderColorClass: 'border-[#C62828]/40',
    rangeLabel: '16+ Pts',
    defaultMda: 'Comd',
    mdaDisplayName: 'Comd (Commander)',
    iconName: 'hazard',
  },
};

export function hasCommandAuthority(user: UserRoleProfile | null): boolean {
  if (!user) return false;
  const hasTrainingCommand = user.commandRole !== 'Pilot' && user.commandRole !== 'N/A';
  const opsRole = user.opsCommandRole ?? 'Pilot';
  const hasOpsCommand = opsRole !== 'Pilot' && opsRole !== 'N/A';
  return user.isAdmin || hasTrainingCommand || hasOpsCommand;
}

export function getUserRoleForOrmType(
  user: Pick<UserRoleProfile, 'commandRole' | 'opsCommandRole'>,
  ormType: OrmType = 'training'
): MdaRole {
  if (ormType === 'operations') {
    const opsRole = user.opsCommandRole ?? 'Pilot';
    return opsRole === 'N/A' ? 'Pilot' : opsRole;
  }
  return user.commandRole === 'N/A' ? 'Pilot' : user.commandRole;
}

export function resolveEffectiveOrmType(
  orm: Pick<OrmSubmission, 'ormType' | 'requiredMdaRole'>
): OrmType {
  if (orm.ormType === 'operations' || orm.ormType === 'training') {
    return orm.ormType;
  }
  return ['Det Comd', 'ACOO', 'ACC'].includes(orm.requiredMdaRole) ? 'operations' : 'training';
}

export function getDefaultSelections(ormType: OrmType = 'training'): OrmSelectionMap {
  const map: OrmSelectionMap = {};
  for (const item of getOrmChecklistItems(ormType)) {
    const firstOption = item.options[0];
    map[item.id] = {
      optionId: firstOption.id,
      points: firstOption.points,
    };
  }
  return map;
}

export function classifyRiskLevel(totalScore: number): RiskLevel {
  if (totalScore <= 5) return 'LOW';
  if (totalScore <= 12) return 'MODERATE';
  if (totalScore <= 15) return 'HIGH';
  return 'SEVERE';
}

export function getBaseMdaForScore(
  totalScore: number,
  ormType: OrmType = 'training'
): MdaRole {
  if (totalScore <= 5) return 'Pilot';
  if (totalScore <= 12) return ormType === 'operations' ? 'Det Comd' : 'CO';
  if (totalScore <= 15) return ormType === 'operations' ? 'ACOO' : 'GOO';
  return ormType === 'operations' ? 'ACC' : 'Comd';
}

/**
 * Score-based Mission Decision Authority (MDA) routing:
 * Training ORM (407 ACTG): <= 5 Pilot | 6-12 CO | 13-15 GOO | 16+ Comd
 * Operations ORM (AC OPSS): <= 5 Pilot | 6-12 Det Comd | 13-15 ACOO | 16+ ACC
 */
export function resolveRequiredMda(
  totalScore: number,
  _pilotRole: MdaRole,
  ormType: OrmType = 'training'
): { baseMdaRole: MdaRole; requiredMdaRole: MdaRole; escalated: boolean; escalationReason: string | null } {
  const baseMdaRole = getBaseMdaForScore(totalScore, ormType);
  return {
    baseMdaRole,
    requiredMdaRole: baseMdaRole,
    escalated: false,
    escalationReason: null,
  };
}

export function getInitialOrmStatus(requiredMdaRole: MdaRole): OrmStatus {
  switch (requiredMdaRole) {
    case 'Pilot':
      return 'CLEARED';
    case 'CO':
      return 'PENDING CO SIGN-OFF';
    case 'GOO':
      return 'PENDING GOO SIGN-OFF';
    case 'Comd':
      return 'PENDING COMD SIGN-OFF';
    case 'Det Comd':
      return 'PENDING DET COMD SIGN-OFF';
    case 'ACOO':
      return 'PENDING ACOO SIGN-OFF';
    case 'ACC':
      return 'PENDING ACC SIGN-OFF';
  }
}

export function evaluateOrmChecklist(
  selections: OrmSelectionMap,
  pilotRole: MdaRole,
  ormType: OrmType = 'training'
): OrmEvaluationResult {
  const checklistItems = getOrmChecklistItems(ormType);
  const sectionScores: Record<OrmSectionId, number> = { A: 0, B: 0, C: 0 };
  const itemizedBreakdown: OrmBreakdownEntry[] = [];
  let totalScore = 0;

  for (const item of checklistItems) {
    const sel = selections[item.id];
    const matchedOption =
      item.options.find((opt) => opt.id === sel?.optionId) ?? item.options[0];

    let points = matchedOption.points;
    if (matchedOption.variableScores && sel) {
      points = matchedOption.variableScores.includes(sel.points)
        ? sel.points
        : matchedOption.variableScores[0];
    }

    totalScore += points;
    sectionScores[item.section] += points;

    const choiceLabel = matchedOption.variableScores
      ? `${matchedOption.label} (${points} pt${points === 1 ? '' : 's'})`
      : matchedOption.label;

    itemizedBreakdown.push({
      itemNumber: item.number,
      section: item.section,
      itemId: item.id,
      title: item.title,
      choiceLabel,
      points,
    });
  }

  const riskLevel = classifyRiskLevel(totalScore);
  const baseRiskMeta = RISK_TIER_CONFIG[riskLevel];
  const { baseMdaRole, requiredMdaRole, escalated, escalationReason } = resolveRequiredMda(
    totalScore,
    pilotRole,
    ormType
  );
  const riskMeta: RiskTierMetadata = {
    ...baseRiskMeta,
    defaultMda: baseMdaRole,
    mdaDisplayName:
      baseMdaRole === 'Pilot' ? 'Pilot Flying (Auto-Cleared)' : ROLE_FULL_LABELS[baseMdaRole],
  };
  const initialStatus = getInitialOrmStatus(requiredMdaRole);

  const topRiskDrivers = [...itemizedBreakdown]
    .filter((entry) => entry.points > 0)
    .sort((a, b) => b.points - a.points || a.itemNumber - b.itemNumber)
    .slice(0, 3)
    .map((entry) => `${entry.title}: ${entry.choiceLabel} (+${entry.points})`);

  return {
    ormType,
    totalScore,
    riskLevel,
    riskMeta,
    baseMdaRole,
    requiredMdaRole,
    escalated,
    escalationReason,
    initialStatus,
    itemizedBreakdown,
    topRiskDrivers,
    requiresMitigation: totalScore >= 6,
    sectionScores,
  };
}

export function isPendingOrmStatus(status: OrmStatus): boolean {
  return (
    status === 'PENDING CO SIGN-OFF' ||
    status === 'PENDING GOO SIGN-OFF' ||
    status === 'PENDING COMD SIGN-OFF' ||
    status === 'PENDING DET COMD SIGN-OFF' ||
    status === 'PENDING ACOO SIGN-OFF' ||
    status === 'PENDING ACC SIGN-OFF'
  );
}

export function canUserApproveOrm(
  user: UserRoleProfile | null,
  orm: Pick<OrmSubmission, 'pilotId' | 'requiredMdaRole' | 'status' | 'ormType'>
): { allowed: boolean; reason?: string } {
  if (!user || user.status !== 'Verified') {
    return { allowed: false, reason: 'Account must be verified to sign off missions.' };
  }
  if (!isPendingOrmStatus(orm.status)) {
    return { allowed: false, reason: 'This ORM has already reached a final status.' };
  }

  const effectiveType = resolveEffectiveOrmType(orm);
  if (effectiveType === 'operations') {
    const userOpsRole: OpsCommandRole = user.opsCommandRole ?? 'Pilot';
    const requiredOpsRole = orm.requiredMdaRole as OpsCommandRole;
    if (
      userOpsRole === 'Pilot' ||
      OPS_ROLE_HIERARCHY[userOpsRole] < (OPS_ROLE_HIERARCHY[requiredOpsRole] ?? 99)
    ) {
      return {
        allowed: false,
        reason: `Requires ${ROLE_FULL_LABELS[orm.requiredMdaRole]} authority or higher.`,
      };
    }
    return { allowed: true };
  }

  const requiredTrainRole = orm.requiredMdaRole as CommandRole;
  if (
    user.commandRole === 'Pilot' ||
    ROLE_HIERARCHY[user.commandRole] < (ROLE_HIERARCHY[requiredTrainRole] ?? 99)
  ) {
    return {
      allowed: false,
      reason: `Requires ${ROLE_FULL_LABELS[orm.requiredMdaRole]} authority or higher.`,
    };
  }
  return { allowed: true };
}

export interface OrmFormHeaderInput {
  pilotName: string;
  rankCallsign: string;
  sortieDate: string;
  aircraftTail: string;
  missionCallsign: string;
  mitigationNotes: string;
}

export function validateOrmHeaderAndMitigation(
  input: OrmFormHeaderInput,
  totalScore: number
): string[] {
  const errors: string[] = [];
  if (!input.pilotName.trim() || input.pilotName.trim().length > 100) {
    errors.push('Pilot Name is required (max 100 characters).');
  }
  if (!input.rankCallsign.trim() || input.rankCallsign.trim().length > 60) {
    errors.push('Rank / Callsign is required (max 60 characters).');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.sortieDate.trim())) {
    errors.push('Sortie Date must be a valid YYYY-MM-DD date.');
  }
  if (!input.aircraftTail.trim() || input.aircraftTail.trim().length > 40) {
    errors.push('Aircraft / Tail Number is required (max 40 characters).');
  }
  if (!input.missionCallsign.trim() || input.missionCallsign.trim().length > 40) {
    errors.push('Mission Callsign is required (max 40 characters).');
  }
  if (totalScore >= 6 && !input.mitigationNotes.trim()) {
    errors.push('Mitigation Notes / Remarks are required for any ORM scoring 6 or higher.');
  }
  if (input.mitigationNotes.trim().length > 2000) {
    errors.push('Mitigation Notes must be 2,000 characters or fewer.');
  }
  return errors;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
