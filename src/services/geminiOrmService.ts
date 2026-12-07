import { getGenerativeModel, Schema, type InlineDataPart } from 'firebase/ai';
import { ai, GEMINI_MODEL_ID } from '../firebase/config';
import type { OrmEvaluationResult, OrmSelectionMap, OrmType } from '../types/orm';
import {
  buildMitigationPrompt,
  buildOrmChecklistPromptReference,
  formatGeminiError,
  normalizeScannedOrmPayload,
  sanitizeMitigationDraft,
  validateUploadFileForGemini,
  type NormalizedOrmScanResult,
  type ScannedOrmPayload,
} from '../utils/ormAiHelpers';

const SCAN_ORM_RESPONSE_SCHEMA = Schema.object({
  properties: {
    pilotName: Schema.string({
      description: 'Pilot name written on the header of the 407 ACTG ORM sheet, if present.',
    }),
    sortieDate: Schema.string({
      description: 'Sortie date normalized to YYYY-MM-DD if clearly visible.',
    }),
    aircraftTail: Schema.string({
      description: 'Aircraft type or tail number if written on the sheet.',
    }),
    missionCallsign: Schema.string({
      description: 'Mission callsign if written on the sheet.',
    }),
    mitigationNotes: Schema.string({
      description: 'Handwritten or typed remarks/mitigation notes on the sheet, if any.',
    }),
    confidenceNotes: Schema.string({
      description: 'Brief note on legibility, ambiguous markings, or items that need manual verification.',
    }),
    selections: Schema.array({
      description: 'Matched selections from the 16-item 407 ACTG ORM checklist.',
      items: Schema.object({
        properties: {
          itemId: Schema.string({
            description: 'Exact itemId from the checklist reference.',
          }),
          optionId: Schema.string({
            description: 'Exact optionId from the checklist reference.',
          }),
          points: Schema.integer({
            description:
              'Exact integer points for variable-score items (Sleep Cycle 1-3, Personal Stress 1-4, Evaluation 3-6) or the option point value.',
          }),
        },
        optionalProperties: ['points'],
      }),
    }),
  },
  optionalProperties: [
    'pilotName',
    'sortieDate',
    'aircraftTail',
    'missionCallsign',
    'mitigationNotes',
    'confidenceNotes',
  ],
});

async function fileToInlineDataPart(file: File): Promise<InlineDataPart> {
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Failed to read file contents.'));
        return;
      }
      const commaIndex = reader.result.indexOf(',');
      resolve(commaIndex >= 0 ? reader.result.slice(commaIndex + 1) : reader.result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read uploaded file.'));
    reader.readAsDataURL(file);
  });

  return {
    type: 'inlineData',
    inlineData: {
      data: base64Data,
      mimeType: file.type,
    },
  };
}

export async function scanPaperOrmSheet(
  file: File,
  currentSelections?: OrmSelectionMap,
  ormType: OrmType = 'training'
): Promise<NormalizedOrmScanResult> {
  const validation = validateUploadFileForGemini(file);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Invalid file selected.');
  }

  try {
    const inlinePart = await fileToInlineDataPart(file);
    const checklistRef = buildOrmChecklistPromptReference(ormType);
    const sheetTitle =
      ormType === 'operations'
        ? 'OPERATIONAL RISK MANAGEMENT - AC OPSS'
        : 'OPERATIONAL RISK MANAGEMENT - 407 ACTG';
    const sortieHint =
      ormType === 'operations'
        ? 'For Sortie Type: map SOF\\AR ("2\\3") to optionId "sof" (2 pts) or "ar" (3 pts), and AE/AI/CAS ("4-6") to optionId "ae_ai_cas" with exact integer points 4, 5, or 6.'
        : 'For variable-score rows (sleep_cycle "rested" 1-3, personal_stress "medium" 1-4, sortie_type "evaluation" 3-6), extract the exact integer marked in PTS/GRADE.';

    const prompt = [
      `You are digitizing a paper "${sheetTitle}" sheet from an image or PDF.`,
      'Extract only header fields and checklist rows that have a visible checkmark, circle, highlight, X, or written point score in the PTS/GRADE columns.',
      'Do NOT guess unmarked rows; omit rows that have no clear selection or appear to be 0 baseline unless explicitly marked.',
      'For Airfield Type unfamiliar markings ("1\\2"), map Day to optionId "unfamiliar_day" (1 pt) and Night to optionId "unfamiliar_night" (2 pts); if unclear, mention it in confidenceNotes.',
      sortieHint,
      '',
      `Authoritative ${sheetTitle} Checklist Reference:`,
      checklistRef,
    ].join('\n');

    const model = getGenerativeModel(ai, {
      model: GEMINI_MODEL_ID,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: SCAN_ORM_RESPONSE_SCHEMA,
        temperature: 0.1,
      },
    });

    const result = await model.generateContent([prompt, inlinePart]);
    const rawText = result.response.text();
    const parsed = JSON.parse(rawText) as ScannedOrmPayload;
    return normalizeScannedOrmPayload(parsed, currentSelections, ormType);
  } catch (err) {
    if (err instanceof SyntaxError) {
      throw new Error('Gemini returned an unreadable scan payload. Try a clearer photo of the ORM sheet.');
    }
    throw new Error(formatGeminiError(err));
  }
}

export async function draftRiskMitigations(input: {
  evaluation: OrmEvaluationResult;
  aircraftTail: string;
  missionCallsign: string;
  sortieDate: string;
  existingNotes: string;
}): Promise<string> {
  try {
    const model = getGenerativeModel(ai, {
      model: GEMINI_MODEL_ID,
      systemInstruction:
        'You are an experienced military aviation safety officer assisting 407 ACTG aircrew with Operational Risk Management (ORM) pre-flight mitigation planning. Be concise, operational, and specific to the listed risk drivers.',
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 700,
      },
    });

    const prompt = buildMitigationPrompt(input);
    const result = await model.generateContent(prompt);
    const cleaned = sanitizeMitigationDraft(result.response.text());
    if (!cleaned) {
      throw new Error('Empty mitigation response.');
    }
    return cleaned;
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}
