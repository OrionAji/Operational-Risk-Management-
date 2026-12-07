import { getOrmChecklistItems } from '../data/ormChecklist';
import type { OrmEvaluationResult, OrmSelectionMap, OrmType } from '../types/orm';
import { getDefaultSelections } from './ormScoring';

export const MAX_ORM_SCAN_FILE_BYTES = 15 * 1024 * 1024;

export const SUPPORTED_ORM_SCAN_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
] as const;

export interface ScannedOrmSelectionInput {
  itemId: string;
  optionId: string;
  points?: number;
}

export interface ScannedOrmPayload {
  pilotName?: string;
  sortieDate?: string;
  aircraftTail?: string;
  missionCallsign?: string;
  mitigationNotes?: string;
  selections?: ScannedOrmSelectionInput[];
  confidenceNotes?: string;
}

export interface NormalizedOrmScanResult {
  selections: OrmSelectionMap;
  matchedCount: number;
  headerUpdates: {
    pilotName?: string;
    sortieDate?: string;
    aircraftTail?: string;
    missionCallsign?: string;
    mitigationNotes?: string;
  };
  warnings: string[];
  confidenceNotes: string;
}

export function validateUploadFileForGemini(file: {
  type: string;
  size: number;
  name?: string;
}): { valid: boolean; error?: string } {
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { valid: false, error: 'Selected file is empty. Choose a valid photo or PDF of an ORM sheet.' };
  }
  if (file.size > MAX_ORM_SCAN_FILE_BYTES) {
    return {
      valid: false,
      error: 'File exceeds the 15 MB inline scan limit. Use a smaller photo or compressed PDF.',
    };
  }
  const normalizedType = file.type.trim().toLowerCase();
  if (!SUPPORTED_ORM_SCAN_MIME_TYPES.includes(normalizedType as (typeof SUPPORTED_ORM_SCAN_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: 'Unsupported file format. Upload a JPG, PNG, WebP, HEIC, or PDF document.',
    };
  }
  return { valid: true };
}

export function buildOrmChecklistPromptReference(ormType: OrmType = 'training'): string {
  return getOrmChecklistItems(ormType)
    .map((item) => {
      const optionsList = item.options
        .map((opt) => {
          const scoreDesc = opt.variableScores
            ? `variableScores=[${opt.variableScores.join(',')}] (default ${opt.points})`
            : `points=${opt.points}`;
          return `  - optionId="${opt.id}" | label="${opt.label}" | ${scoreDesc}`;
        })
        .join('\n');
      return `${item.number}. itemId="${item.id}" | title="${item.title}"\n${optionsList}`;
    })
    .join('\n');
}

function findNearestVariableScore(allowed: number[], candidate: number): number {
  let best = allowed[0];
  let bestDiff = Math.abs(candidate - best);
  for (const val of allowed) {
    const diff = Math.abs(candidate - val);
    if (diff < bestDiff) {
      best = val;
      bestDiff = diff;
    }
  }
  return best;
}

export function normalizeScannedOrmPayload(
  raw: ScannedOrmPayload,
  currentSelections?: OrmSelectionMap,
  ormType: OrmType = 'training'
): NormalizedOrmScanResult {
  const checklistItems = getOrmChecklistItems(ormType);
  const base = currentSelections ?? getDefaultSelections(ormType);
  const selections: OrmSelectionMap = {};
  for (const [k, v] of Object.entries(base)) {
    selections[k] = { ...v };
  }

  const warnings: string[] = [];
  const matchedIds = new Set<string>();

  for (const entry of raw.selections ?? []) {
    const item = checklistItems.find((i) => i.id === entry.itemId);
    if (!item) {
      warnings.push(`Ignored unrecognized checklist item "${entry.itemId}".`);
      continue;
    }
    const option = item.options.find((o) => o.id === entry.optionId);
    if (!option) {
      warnings.push(`Ignored unrecognized option "${entry.optionId}" for ${item.title}.`);
      continue;
    }

    let resolvedPoints = option.points;
    if (option.variableScores && option.variableScores.length > 0) {
      if (typeof entry.points === 'number' && Number.isFinite(entry.points)) {
        if (option.variableScores.includes(entry.points)) {
          resolvedPoints = entry.points;
        } else {
          resolvedPoints = findNearestVariableScore(option.variableScores, entry.points);
          warnings.push(
            `Clamped ${item.title} (${option.label}) score from ${entry.points} to allowed value ${resolvedPoints}.`
          );
        }
      } else {
        resolvedPoints = option.points;
      }
    }

    selections[item.id] = {
      optionId: option.id,
      points: resolvedPoints,
    };
    matchedIds.add(item.id);
  }

  const headerUpdates: NormalizedOrmScanResult['headerUpdates'] = {};

  if (typeof raw.pilotName === 'string' && raw.pilotName.trim()) {
    headerUpdates.pilotName = raw.pilotName.trim().slice(0, 100);
  }
  if (typeof raw.aircraftTail === 'string' && raw.aircraftTail.trim()) {
    headerUpdates.aircraftTail = raw.aircraftTail.trim().slice(0, 40);
  }
  if (typeof raw.missionCallsign === 'string' && raw.missionCallsign.trim()) {
    headerUpdates.missionCallsign = raw.missionCallsign.trim().slice(0, 40);
  }
  if (typeof raw.mitigationNotes === 'string' && raw.mitigationNotes.trim()) {
    headerUpdates.mitigationNotes = raw.mitigationNotes.trim().slice(0, 2000);
  }
  if (typeof raw.sortieDate === 'string' && raw.sortieDate.trim()) {
    const trimmedDate = raw.sortieDate.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      headerUpdates.sortieDate = trimmedDate;
    } else {
      warnings.push(`Ignored non-ISO sortie date "${trimmedDate}" (expected YYYY-MM-DD).`);
    }
  }

  const confidenceNotes =
    typeof raw.confidenceNotes === 'string' ? raw.confidenceNotes.trim().slice(0, 500) : '';

  return {
    selections,
    matchedCount: matchedIds.size,
    headerUpdates,
    warnings,
    confidenceNotes,
  };
}

export function buildMitigationPrompt(input: {
  evaluation: OrmEvaluationResult;
  aircraftTail: string;
  missionCallsign: string;
  sortieDate: string;
  existingNotes: string;
}): string {
  const activeDrivers = input.evaluation.itemizedBreakdown
    .filter((item) => item.points > 0)
    .map((item) => `- [Sec ${item.section}] ${item.title}: ${item.choiceLabel} (+${item.points} pts)`)
    .join('\n');

  const tailText = input.aircraftTail.trim() || 'Unspecified Aircraft';
  const callsignText = input.missionCallsign.trim() || 'Unspecified Callsign';
  const dateText = input.sortieDate.trim() || 'Unspecified Date';
  const existingText = input.existingNotes.trim();

  const formLabel =
    input.evaluation.ormType === 'operations'
      ? 'AC OPSS Operations ORM'
      : '407 ACTG Training ORM';

  return [
    `Draft actionable ${formLabel} pre-flight risk mitigations for the following sortie assessment:`,
    `Mission Callsign: ${callsignText} | Aircraft: ${tailText} | Sortie Date: ${dateText}`,
    `Total Score: ${input.evaluation.totalScore} pts | Risk Tier: ${input.evaluation.riskLevel} | Required MDA: ${input.evaluation.requiredMdaRole}`,
    `Section Scores: Human Factors (A)=${input.evaluation.sectionScores.A}, Mission (B)=${input.evaluation.sectionScores.B}, Environment (C)=${input.evaluation.sectionScores.C}`,
    ``,
    `Active Risk Drivers:`,
    activeDrivers || '- None recorded above baseline',
    existingText ? `\nExisting Aircrew Notes to incorporate/refine:\n${existingText}` : '',
    ``,
    `Requirements:`,
    `- Return concise, operational bullet points (using "-" bullets) in plain text only—no markdown headings (#) and no code fences.`,
    `- Address specific fatigue/rest gates, weather/wind abort limits, low-level/airfield briefing checks, and clear go/no-go triggers tied to the drivers above.`,
    `- Keep total output under 1,500 characters.`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function sanitizeMitigationDraft(rawText: string): string {
  const stripped = rawText
    .trim()
    .replace(/^```[a-zA-Z0-9_-]*\s*/i, '')
    .replace(/```$/i, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return stripped.slice(0, 2000);
}

export function formatGeminiError(err: unknown): string {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('offline') ||
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('networkerror')
  ) {
    return 'Gemini AI requires an active internet connection. Your ORM checklist still works offline.';
  }

  if (lower.includes('app-check') || lower.includes('appcheck') || lower.includes('recaptcha')) {
    return 'Firebase App Check verification failed. Refresh the page or register your local App Check debug token in Firebase Console.';
  }

  if (
    lower.includes('permission_denied') ||
    lower.includes('api_key') ||
    lower.includes('not enabled') ||
    lower.includes('403') ||
    lower.includes('ai-logic') ||
    lower.includes('firebaseai')
  ) {
    return 'Firebase AI Logic (Gemini Developer API) is not yet enabled on project orm-407-actg-app. Enable it in Firebase Console → AI Logic, then retry.';
  }

  if (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return 'Gemini API rate limit or quota reached. Wait a moment and try again.';
  }

  return 'Unable to complete Gemini AI request. Verify your connection or enter values manually.';
}
