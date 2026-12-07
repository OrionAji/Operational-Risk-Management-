export type OrmType = 'training' | 'operations';

export type CommandRole = 'Pilot' | 'CO' | 'GOO' | 'Comd' | 'N/A';

export type OpsCommandRole = 'Pilot' | 'Det Comd' | 'ACOO' | 'ACC' | 'N/A';

export type MdaRole = Exclude<CommandRole | OpsCommandRole, 'N/A'>;

export type AccountStatus = 'Pending' | 'Verified' | 'Suspended';

export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE';

export type ThemePreference = 'light' | 'dark';

export type AvatarPresetId =
  | 'initials'
  | 'wings-gold'
  | 'flight-helmet'
  | 'fighter-patch'
  | 'airlift-407'
  | 'radar-ops'
  | 'night-nvg';

export type OrmStatus =
  | 'CLEARED'
  | 'PENDING CO SIGN-OFF'
  | 'PENDING GOO SIGN-OFF'
  | 'PENDING COMD SIGN-OFF'
  | 'PENDING DET COMD SIGN-OFF'
  | 'PENDING ACOO SIGN-OFF'
  | 'PENDING ACC SIGN-OFF'
  | 'APPROVED'
  | 'REJECTED';

export type OrmSectionId = 'A' | 'B' | 'C';

export interface OrmItemOption {
  id: string;
  label: string;
  points: number;
  variableScores?: number[];
}

export interface OrmChecklistItem {
  id: string;
  number: number;
  section: OrmSectionId;
  title: string;
  subtitle?: string;
  options: OrmItemOption[];
}

export interface OrmItemSelection {
  optionId: string;
  points: number;
}

export type OrmSelectionMap = Record<string, OrmItemSelection>;

export interface OrmBreakdownEntry {
  itemNumber: number;
  section: OrmSectionId;
  itemId: string;
  title: string;
  choiceLabel: string;
  points: number;
}

export interface RiskTierMetadata {
  level: RiskLevel;
  label: string;
  shortLabel: string;
  colorHex: string;
  bgTintClass: string;
  textColorClass: string;
  borderColorClass: string;
  rangeLabel: string;
  defaultMda: MdaRole;
  mdaDisplayName: string;
  iconName: 'check' | 'caution' | 'alert' | 'hazard';
}

export interface OrmEvaluationResult {
  ormType: OrmType;
  totalScore: number;
  riskLevel: RiskLevel;
  riskMeta: RiskTierMetadata;
  baseMdaRole: MdaRole;
  requiredMdaRole: MdaRole;
  escalated: boolean;
  escalationReason: string | null;
  initialStatus: OrmStatus;
  itemizedBreakdown: OrmBreakdownEntry[];
  topRiskDrivers: string[];
  requiresMitigation: boolean;
  sectionScores: Record<OrmSectionId, number>;
}

export interface UserRoleProfile {
  uid: string;
  displayName: string;
  rankCallsign: string;
  commandRole: CommandRole;
  opsCommandRole?: OpsCommandRole;
  status: AccountStatus;
  isAdmin: boolean;
  email?: string;
  notificationsEnabled?: boolean;
  themePreference?: ThemePreference;
  rank?: string;
  callsign?: string;
  squadronUnit?: string;
  aircraftQualification?: string;
  totalFlightHours?: number;
  bio?: string;
  avatarPreset?: AvatarPresetId;
  avatarDataUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PilotProfileUpdateInput {
  displayName: string;
  rank: string;
  callsign: string;
  rankCallsign: string;
  commandRole: CommandRole;
  opsCommandRole: OpsCommandRole;
  squadronUnit: string;
  aircraftQualification: string;
  totalFlightHours?: number;
  bio: string;
  avatarPreset: AvatarPresetId;
  avatarDataUrl: string;
}

export interface OrmSubmission {
  id: string;
  ormType?: OrmType;
  pilotId: string;
  pilotName: string;
  rankCallsign: string;
  pilotRole: MdaRole;
  sortieDate: string;
  aircraftTail: string;
  missionCallsign: string;
  itemizedBreakdown: OrmBreakdownEntry[];
  totalScore: number;
  riskLevel: RiskLevel;
  baseMdaRole: MdaRole;
  requiredMdaRole: MdaRole;
  escalated: boolean;
  topRiskDrivers: string[];
  mitigationNotes: string;
  status: OrmStatus;
  decisionByUid: string;
  decisionByName: string;
  decisionByRole: string;
  commandRemarks: string;
  submittedAt: string;
  decidedAt?: string;
  updatedAt: string;
  hasPendingWrites?: boolean;
}

export type AuditAction =
  | 'ORM_SUBMITTED'
  | 'ORM_CLEARED_AUTO'
  | 'ORM_APPROVED'
  | 'ORM_REJECTED'
  | 'USER_VERIFIED'
  | 'USER_ROLE_UPDATED'
  | 'USER_SUSPENDED';

export interface AuditLogEntry {
  id: string;
  ormId: string;
  action: AuditAction;
  actorUid: string;
  actorName: string;
  actorRole: string;
  targetPilotId: string;
  summary: string;
  score: number;
  riskLevel: string;
  timestamp: string;
}

export interface OrmNotification {
  id: string;
  ormId: string;
  type: 'MDA_REVIEW_REQUIRED' | 'ORM_DECISION';
  recipientUid: string;
  recipientRole: MdaRole;
  senderUid: string;
  pilotName: string;
  missionCallsign: string;
  score: number;
  riskLevel: RiskLevel;
  topRiskDrivers: string[];
  title: string;
  body: string;
  readBy: string[];
  createdAt: string;
}
