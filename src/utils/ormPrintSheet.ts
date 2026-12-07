import type {
  MdaRole,
  OrmBreakdownEntry,
  OrmEvaluationResult,
  OrmSectionId,
  OrmStatus,
  OrmSubmission,
  OrmType,
  RiskLevel,
} from '../types/orm';

export interface PrintableOrmRecord {
  ormType?: OrmType;
  pilotName: string;
  rankCallsign: string;
  pilotRole: MdaRole;
  sortieDate: string;
  aircraftTail: string;
  missionCallsign: string;
  itemizedBreakdown: OrmBreakdownEntry[];
  totalScore: number;
  riskLevel: RiskLevel;
  requiredMdaRole: MdaRole;
  escalated: boolean;
  mitigationNotes: string;
  status: OrmStatus | 'DRAFT';
  decisionByName?: string;
  decisionByRole?: string;
  commandRemarks?: string;
  submittedAt?: string;
  decidedAt?: string;
}

interface PaperSheetOptionRow {
  label: string;
  ptsDisplay: string;
  matchChoiceIncludes: string[];
}

interface PaperSheetItemSpec {
  itemId: string;
  label: string;
  rows: PaperSheetOptionRow[];
}

interface PaperSheetSectionSpec {
  id: OrmSectionId;
  heading: string;
  headerBg: string;
  items: PaperSheetItemSpec[];
}

const PAPER_SHEET_SECTIONS: PaperSheetSectionSpec[] = [
  {
    id: 'A',
    heading: 'HUMAN FACTORS',
    headerBg: '#BFBDB8',
    items: [
      {
        itemId: 'last_sortie',
        label: 'Last Sortie',
        rows: [
          { label: '< 7 Days', ptsDisplay: '0', matchChoiceIncludes: ['< 7 Days'] },
          { label: '> 7 Days', ptsDisplay: '1', matchChoiceIncludes: ['> 7 Days'] },
          { label: '> 14 Days', ptsDisplay: '2', matchChoiceIncludes: ['> 14 Days'] },
          { label: '> 21 Days', ptsDisplay: '4', matchChoiceIncludes: ['> 21 Days'] },
          { label: '> 28 Days', ptsDisplay: '6', matchChoiceIncludes: ['> 28 Days'] },
        ],
      },
      {
        itemId: 'flying_cap_unsat',
        label: 'Flying CAP/Unsat (Additive)',
        rows: [
          { label: 'No', ptsDisplay: '0', matchChoiceIncludes: ['No'] },
          { label: 'CAP or Sitting on Unsat', ptsDisplay: '1', matchChoiceIncludes: ['CAP or Sitting on Unsat'] },
          { label: 'PC/EC', ptsDisplay: '2', matchChoiceIncludes: ['PC / EC', 'PC/EC'] },
        ],
      },
      {
        itemId: 'number_of_sorties',
        label: 'Number of Sorties',
        rows: [
          { label: 'First Sortie', ptsDisplay: '0', matchChoiceIncludes: ['First Sortie'] },
          { label: 'Second Sortie', ptsDisplay: '1', matchChoiceIncludes: ['Second Sortie'] },
          {
            label: '3rd Tactical Sortie/4th XC Sortie',
            ptsDisplay: '6',
            matchChoiceIncludes: ['3rd Tactical Sortie'],
          },
        ],
      },
      {
        itemId: 'consecutive_flying_days',
        label: 'Number of Days Consecutive Flying',
        rows: [
          { label: '< 4 Days', ptsDisplay: '0', matchChoiceIncludes: ['< 4 Days'] },
          { label: '5 - 7 Days', ptsDisplay: '2', matchChoiceIncludes: ['5 - 7 Days'] },
          { label: '> 7 Days', ptsDisplay: '6', matchChoiceIncludes: ['> 7 Days'] },
        ],
      },
      {
        itemId: 'early_showtime',
        label: 'Early Showtime',
        rows: [
          { label: '> 0530L', ptsDisplay: '0', matchChoiceIncludes: ['> 0530L'] },
          {
            label: '< 0530L or night to day 1st go turn',
            ptsDisplay: '1',
            matchChoiceIncludes: ['< 0530L or night to day 1st go turn'],
          },
          { label: '< 0430L', ptsDisplay: '2', matchChoiceIncludes: ['< 0430L'] },
        ],
      },
      {
        itemId: 'experience_level_ip',
        label: 'Experience Level (IP)',
        rows: [
          { label: '> 150 Hours', ptsDisplay: '0', matchChoiceIncludes: ['> 150 Hours'] },
          { label: '50-100 Hours', ptsDisplay: '1', matchChoiceIncludes: ['50 - 100 Hours', '50-100 Hours'] },
          { label: '< 50 Hours', ptsDisplay: '2', matchChoiceIncludes: ['< 50 Hours'] },
        ],
      },
      {
        itemId: 'sleep_cycle',
        label: 'Sleep Cycle',
        rows: [
          { label: 'Well Rested (>= 8 Hrs)', ptsDisplay: '0', matchChoiceIncludes: ['Well Rested'] },
          { label: 'Rested (6-7 Hrs)', ptsDisplay: '(1-3)', matchChoiceIncludes: ['Rested (6 - 7 Hrs)', 'Rested (6-7 Hrs)'] },
          { label: 'Poorly Rested (< 4 Hrs)', ptsDisplay: '6', matchChoiceIncludes: ['Poorly Rested'] },
        ],
      },
      {
        itemId: 'personal_stress',
        label: 'Personal Stress',
        rows: [
          { label: 'Low', ptsDisplay: '0', matchChoiceIncludes: ['Low'] },
          { label: 'Medium', ptsDisplay: '(1-4)', matchChoiceIncludes: ['Medium'] },
          { label: 'High', ptsDisplay: '6', matchChoiceIncludes: ['High'] },
        ],
      },
    ],
  },
  {
    id: 'B',
    heading: 'MISSION',
    headerBg: '#E6C9A8',
    items: [
      {
        itemId: 'sortie_type',
        label: 'Sortie Type',
        rows: [
          { label: 'Local', ptsDisplay: '0', matchChoiceIncludes: ['Local'] },
          { label: 'Off Station', ptsDisplay: '1', matchChoiceIncludes: ['Off Station'] },
          { label: 'CAS/SAT/BSA', ptsDisplay: '2', matchChoiceIncludes: ['CAS / SAT / BSA', 'CAS/SAT/BSA'] },
          { label: 'Evaluation', ptsDisplay: '(3-6)', matchChoiceIncludes: ['Evaluation'] },
        ],
      },
      {
        itemId: 'airfield_type',
        label: 'Airfield Type',
        rows: [
          { label: 'Familiar', ptsDisplay: '0', matchChoiceIncludes: ['Familiar'] },
          {
            label: 'Unfamiliar (Day/Night)',
            ptsDisplay: '1\\2',
            matchChoiceIncludes: ['Unfamiliar - Day', 'Unfamiliar - Night'],
          },
        ],
      },
      {
        itemId: 'low_level_sortie',
        label: 'Low Level Sortie',
        rows: [
          { label: 'Local Low Level Route', ptsDisplay: '1', matchChoiceIncludes: ['Local Low Level Route'] },
          { label: 'LOWAT (Low Altitude Training)', ptsDisplay: '2', matchChoiceIncludes: ['LOWAT'] },
          { label: 'Mountainous / Hi DA Low Level', ptsDisplay: '4', matchChoiceIncludes: ['Mountainous / Hi DA Low Level'] },
        ],
      },
      {
        itemId: 'short_notice_change',
        label: 'Short Notice Change',
        rows: [
          { label: 'Pre-Brief (Short Notice)', ptsDisplay: '1', matchChoiceIncludes: ['Pre-Brief'] },
          { label: 'During Brief (Daytime Scramble)', ptsDisplay: '2', matchChoiceIncludes: ['During Brief'] },
          { label: 'Post Brief (Nighttime Scramble)', ptsDisplay: '3', matchChoiceIncludes: ['Post Brief'] },
        ],
      },
    ],
  },
  {
    id: 'C',
    heading: 'ENVIRONMENT',
    headerBg: '#B8B4AC',
    items: [
      {
        itemId: 'winds_destination',
        label: 'Winds @ Destination',
        rows: [
          {
            label: '> 10-15kts, TW 1-5kts, Gust 5-10kts',
            ptsDisplay: '1',
            matchChoiceIncludes: ['> 10-15 kts', '> 10-15kts'],
          },
          {
            label: '> 15 kts, TW > 5kts, Gust > 10kts',
            ptsDisplay: '2',
            matchChoiceIncludes: ['> 15 kts'],
          },
        ],
      },
      {
        itemId: 'wx_destination',
        label: 'WX @ Destination',
        rows: [
          { label: 'VMC', ptsDisplay: '0', matchChoiceIncludes: ['VMC'] },
          { label: 'IMC', ptsDisplay: '1', matchChoiceIncludes: ['IMC'] },
          { label: 'Special VFR', ptsDisplay: '2', matchChoiceIncludes: ['Special VFR'] },
        ],
      },
      {
        itemId: 'its_thermal_stress',
        label: 'ITS (Index of Thermal Stress)',
        rows: [
          { label: 'NORMAL <35C', ptsDisplay: '0', matchChoiceIncludes: ['NORMAL'] },
          { label: 'CAUTION 36 - 40°C', ptsDisplay: '1', matchChoiceIncludes: ['CAUTION'] },
          { label: 'DANGER >45°C', ptsDisplay: '2', matchChoiceIncludes: ['DANGER'] },
        ],
      },
      {
        itemId: 'night_illumination',
        label: 'NIGHT',
        rows: [
          { label: 'Hi Illum (11th - Last Day of the Month)', ptsDisplay: '1', matchChoiceIncludes: ['Hi Illum'] },
          { label: 'Low Illum (1st-10th Day of the Month)', ptsDisplay: '2', matchChoiceIncludes: ['Low Illum'] },
        ],
      },
    ],
  },
];

const RISK_MATRIX_ROWS: {
  level: RiskLevel;
  label: string;
  scoreRange: string;
  mda: string;
  bgHex: string;
  textHex: string;
}[] = [
  {
    level: 'LOW',
    label: 'LOW RISK',
    scoreRange: '5 Pts or less',
    mda: 'Pilot Flying',
    bgHex: '#1B7A2B',
    textHex: '#FFFFFF',
  },
  {
    level: 'MODERATE',
    label: 'MODERATE RISK',
    scoreRange: '6 - 12 Pts',
    mda: 'CO',
    bgHex: '#F2C200',
    textHex: '#111827',
  },
  {
    level: 'HIGH',
    label: 'HIGH RISK',
    scoreRange: '13 - 15 Pts',
    mda: 'GOO',
    bgHex: '#D97706',
    textHex: '#FFFFFF',
  },
  {
    level: 'SEVERE',
    label: 'SEVERE RISK',
    scoreRange: '16 Pts or greater',
    mda: 'Comd',
    bgHex: '#C62828',
    textHex: '#FFFFFF',
  },
];

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildPrintableOrmFromSubmission(orm: OrmSubmission): PrintableOrmRecord {
  return {
    ormType:
      orm.ormType ??
      (['Det Comd', 'ACOO', 'ACC'].includes(orm.requiredMdaRole) ? 'operations' : 'training'),
    pilotName: orm.pilotName,
    rankCallsign: orm.rankCallsign,
    pilotRole: orm.pilotRole,
    sortieDate: orm.sortieDate,
    aircraftTail: orm.aircraftTail,
    missionCallsign: orm.missionCallsign,
    itemizedBreakdown: orm.itemizedBreakdown,
    totalScore: orm.totalScore,
    riskLevel: orm.riskLevel,
    requiredMdaRole: orm.requiredMdaRole,
    escalated: orm.escalated,
    mitigationNotes: orm.mitigationNotes,
    status: orm.status,
    decisionByName: orm.decisionByName,
    decisionByRole: orm.decisionByRole,
    commandRemarks: orm.commandRemarks,
    submittedAt: orm.submittedAt,
    decidedAt: orm.decidedAt,
  };
}

export function buildPrintableOrmFromDraft(input: {
  ormType?: OrmType;
  pilotName: string;
  rankCallsign: string;
  pilotRole: MdaRole;
  sortieDate: string;
  aircraftTail: string;
  missionCallsign: string;
  mitigationNotes: string;
  evaluation: OrmEvaluationResult;
}): PrintableOrmRecord {
  return {
    ormType: input.ormType ?? input.evaluation.ormType ?? 'training',
    pilotName: input.pilotName,
    rankCallsign: input.rankCallsign,
    pilotRole: input.pilotRole,
    sortieDate: input.sortieDate,
    aircraftTail: input.aircraftTail,
    missionCallsign: input.missionCallsign,
    itemizedBreakdown: input.evaluation.itemizedBreakdown,
    totalScore: input.evaluation.totalScore,
    riskLevel: input.evaluation.riskLevel,
    requiredMdaRole: input.evaluation.requiredMdaRole,
    escalated: input.evaluation.escalated,
    mitigationNotes: input.mitigationNotes,
    status: 'DRAFT',
  };
}

function getPaperSheetSections(ormType: OrmType): PaperSheetSectionSpec[] {
  if (ormType !== 'operations') return PAPER_SHEET_SECTIONS;
  return PAPER_SHEET_SECTIONS.map((sec) => {
    if (sec.id !== 'B') return sec;
    return {
      ...sec,
      headerBg: '#BFBDB8',
      items: sec.items.map((item) => {
        if (item.itemId !== 'sortie_type') return item;
        return {
          itemId: 'sortie_type',
          label: 'Sortie Type',
          rows: [
            { label: 'Local', ptsDisplay: '0', matchChoiceIncludes: ['Local'] },
            { label: 'Off Station', ptsDisplay: '1', matchChoiceIncludes: ['Off Station'] },
            { label: 'SOF\\AR', ptsDisplay: '2\\3', matchChoiceIncludes: ['SOF', 'AR'] },
            { label: 'AE/AI/CAS', ptsDisplay: '(4-6)', matchChoiceIncludes: ['AE / AI / CAS', 'AE/AI/CAS'] },
          ],
        };
      }),
    };
  });
}

function getRiskMatrixRows(ormType: OrmType) {
  if (ormType !== 'operations') return RISK_MATRIX_ROWS;
  return RISK_MATRIX_ROWS.map((row) => ({
    ...row,
    mda:
      row.level === 'LOW'
        ? 'Pilot Flying'
        : row.level === 'MODERATE'
          ? 'Det Comd'
          : row.level === 'HIGH'
            ? 'ACOO'
            : 'ACC',
  }));
}

function isRowSelected(entry: OrmBreakdownEntry | undefined, row: PaperSheetOptionRow): boolean {
  if (!entry) return false;
  const choice = entry.choiceLabel.trim().toLowerCase();
  return row.matchChoiceIncludes.some((token) => {
    const t = token.toLowerCase();
    if (t === 'ar') {
      return choice === 'ar';
    }
    return choice.includes(t);
  });
}

function formatGradeCell(entry: OrmBreakdownEntry | undefined): string {
  if (!entry) return '0';
  if (entry.itemId === 'airfield_type' && entry.points > 0) {
    if (entry.choiceLabel.toLowerCase().includes('night')) {
      return `${entry.points} (Night)`;
    }
    if (entry.choiceLabel.toLowerCase().includes('day')) {
      return `${entry.points} (Day)`;
    }
  }
  if (entry.itemId === 'sortie_type') {
    const lc = entry.choiceLabel.trim().toLowerCase();
    if (lc === 'sof') return `${entry.points} (SOF)`;
    if (lc === 'ar') return `${entry.points} (AR)`;
  }
  return String(entry.points);
}

export function renderOrmPrintHtml(record: PrintableOrmRecord): string {
  const effectiveOrmType: OrmType =
    record.ormType ??
    (['Det Comd', 'ACOO', 'ACC'].includes(record.requiredMdaRole) ? 'operations' : 'training');
  const formBannerTitle =
    effectiveOrmType === 'operations'
      ? 'OPERATIONAL RISK MANAGEMENT - AC OPSS'
      : 'OPERATIONAL RISK MANAGEMENT - 407 ACTG';
  const docTitlePrefix = effectiveOrmType === 'operations' ? 'AC OPSS ORM' : '407 ACTG ORM';

  const breakdownMap = new Map<string, OrmBreakdownEntry>();
  for (const entry of record.itemizedBreakdown) {
    breakdownMap.set(entry.itemId, entry);
  }

  const pilotDisplay = [record.rankCallsign.trim(), record.pilotName.trim()].filter(Boolean).join(' · ') || '—';
  const dateDisplay = record.sortieDate.trim() || '—';
  const tailDisplay = record.aircraftTail.trim() || '—';
  const callsignDisplay = record.missionCallsign.trim() || '—';

  const sectionRowsHtml = getPaperSheetSections(effectiveOrmType).map((section) => {
    const headerRow =
      section.id === 'A'
        ? `<tr class="sec-head" style="background:${section.headerBg};">
            <th colspan="2">${escapeHtml(section.heading)}</th>
            <th class="pts-col">PTS</th>
            <th class="grade-col">GRADE</th>
          </tr>`
        : `<tr class="sec-head" style="background:${section.headerBg};">
            <th colspan="4">${escapeHtml(section.heading)}</th>
          </tr>`;

    const itemRows = section.items
      .map((item) => {
        const entry = breakdownMap.get(item.itemId);
        const gradeText = formatGradeCell(entry);
        const rowCount = item.rows.length;

        return item.rows
          .map((optRow, idx) => {
            const selected = isRowSelected(entry, optRow);
            const rowClass = selected ? 'selected-opt' : '';
            const factorCell =
              idx === 0
                ? `<td class="factor-cell" rowspan="${rowCount}">${escapeHtml(item.label)}</td>`
                : '';
            const gradeCell =
              idx === 0
                ? `<td class="grade-cell ${entry && entry.points > 0 ? 'grade-nonzero' : ''}" rowspan="${rowCount}">${escapeHtml(gradeText)}</td>`
                : '';

            return `<tr class="${rowClass}">
              ${factorCell}
              <td class="crit-cell">${selected ? '&#9745; ' : ''}${escapeHtml(optRow.label)}</td>
              <td class="pts-cell">${escapeHtml(optRow.ptsDisplay)}</td>
              ${gradeCell}
            </tr>`;
          })
          .join('');
      })
      .join('');

    return headerRow + itemRows;
  }).join('');

  const riskMatrixHtml = getRiskMatrixRows(effectiveOrmType).map((row) => {
    const isActive = row.level === record.riskLevel;
    return `<tr class="${isActive ? 'risk-active' : ''}">
      <td class="risk-label" style="background:${row.bgHex};color:${row.textHex};">
        ${escapeHtml(row.label)}${isActive ? ' <span class="active-pill">ACTIVE</span>' : ''}
      </td>
      <td class="risk-score">${escapeHtml(row.scoreRange)}</td>
      <td class="risk-mda">${escapeHtml(row.mda)}</td>
    </tr>`;
  }).join('');

  const hasSignoff = Boolean(record.decisionByName || record.commandRemarks);
  const mitigationText = record.mitigationNotes.trim();

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitlePrefix)} - ${escapeHtml(callsignDisplay)} (${escapeHtml(dateDisplay)})</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 7mm 9mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 9.2px;
      line-height: 1.22;
      color: #111827;
      background: #ffffff;
    }
    .sheet {
      width: 100%;
      max-width: 780px;
      margin: 0 auto;
    }
    .classification {
      text-align: center;
      font-size: 10.5px;
      letter-spacing: 0.14em;
      font-weight: 700;
      color: #374151;
      margin: 2px 0 4px;
    }
    .meta-table {
      width: 100%;
      border-collapse: collapse;
      border: 1.5px solid #1f2937;
    }
    .meta-table td {
      border: 1px solid #4b5563;
      padding: 3px 6px;
      font-size: 9px;
      background: #ecebe4;
    }
    .meta-label {
      font-weight: 700;
      font-style: italic;
      margin-right: 4px;
    }
    .title-banner {
      border: 1.5px solid #1f2937;
      border-top: none;
      background: #d5d4c8;
      text-align: center;
      font-size: 13.5px;
      font-weight: 800;
      font-style: italic;
      letter-spacing: 0.03em;
      padding: 4px 6px;
    }
    .orm-table {
      width: 100%;
      border-collapse: collapse;
      border: 1.5px solid #1f2937;
      border-top: none;
    }
    .orm-table th,
    .orm-table td {
      border: 1px solid #374151;
      padding: 1.8px 5px;
      vertical-align: middle;
    }
    .sec-head th {
      font-size: 9.5px;
      font-weight: 800;
      text-align: center;
      padding: 2.5px 5px;
      color: #111827;
    }
    .pts-col {
      width: 46px;
      text-align: center;
    }
    .grade-col {
      width: 112px;
      text-align: center;
    }
    .factor-cell {
      width: 31%;
      text-align: center;
      font-weight: 700;
      font-size: 8.8px;
      background: #fafafa;
    }
    .crit-cell {
      font-weight: 600;
      font-size: 8.7px;
    }
    .pts-cell {
      width: 46px;
      text-align: center;
      font-weight: 800;
      color: #b91c1c;
      font-size: 9px;
    }
    .grade-cell {
      width: 112px;
      text-align: center;
      font-weight: 700;
      font-size: 9.5px;
      background: #ffffff;
    }
    .grade-nonzero {
      color: #991b1b;
      background: #fef2f2;
    }
    tr.selected-opt td.crit-cell,
    tr.selected-opt td.pts-cell {
      background: #fef3c7;
      font-weight: 800;
    }
    .total-row td {
      background: #e5e7eb;
      font-weight: 800;
      font-size: 10.5px;
      padding: 3.5px 6px;
      text-align: center;
    }
    .risk-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 6px;
      border: 1.5px solid #1f2937;
    }
    .risk-table th,
    .risk-table td {
      border: 1px solid #374151;
      padding: 3px 6px;
      font-size: 9px;
    }
    .risk-table th {
      background: #e5e7eb;
      text-align: left;
      font-weight: 800;
    }
    .risk-label {
      width: 31%;
      font-weight: 800;
    }
    .risk-score {
      width: 35%;
      font-weight: 700;
    }
    .risk-mda {
      font-weight: 700;
    }
    tr.risk-active td {
      outline: 2px solid #111827;
      outline-offset: -2px;
      font-weight: 800;
    }
    .active-pill {
      display: inline-block;
      margin-left: 6px;
      padding: 1px 4px;
      border-radius: 3px;
      background: #111827;
      color: #ffffff;
      font-size: 7.5px;
      letter-spacing: 0.05em;
      vertical-align: middle;
    }
    .notes-box {
      margin-top: 6px;
      border: 1px solid #374151;
      padding: 4px 6px;
      background: #f9fafb;
    }
    .notes-title {
      font-weight: 800;
      font-size: 8.8px;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    .notes-body {
      font-size: 8.6px;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .esc-note {
      margin-top: 4px;
      font-size: 8.5px;
      font-weight: 700;
      color: #9a3412;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="classification">RESTRICTED</div>

    <table class="meta-table">
      <tr>
        <td style="width:62%;"><span class="meta-label">PILOT:</span> ${escapeHtml(pilotDisplay)}</td>
        <td style="width:38%;"><span class="meta-label">DATE:</span> ${escapeHtml(dateDisplay)}</td>
      </tr>
      <tr>
        <td><span class="meta-label">AIRCRAFT / TAIL:</span> ${escapeHtml(tailDisplay)} &nbsp;|&nbsp; <span class="meta-label">CALLSIGN:</span> ${escapeHtml(callsignDisplay)}</td>
        <td><span class="meta-label">STATUS:</span> ${escapeHtml(record.status)} &nbsp;|&nbsp; <span class="meta-label">MDA:</span> ${escapeHtml(record.requiredMdaRole)}</td>
      </tr>
    </table>

    <div class="title-banner">${escapeHtml(formBannerTitle)}</div>

    <table class="orm-table">
      ${sectionRowsHtml}
      <tr class="total-row">
        <td colspan="3">TOTAL</td>
        <td>${record.totalScore}</td>
      </tr>
    </table>

    <table class="risk-table">
      <thead>
        <tr>
          <th>OVERALL RISK</th>
          <th>SCORE</th>
          <th>MISSION DECISION AUTHORITY (MDA)</th>
        </tr>
      </thead>
      <tbody>
        ${riskMatrixHtml}
      </tbody>
    </table>

    ${
      record.escalated
        ? `<div class="esc-note">Anti-Self-Approval Escalation Applied: Required MDA escalated to ${escapeHtml(record.requiredMdaRole)}.</div>`
        : ''
    }

    ${
      mitigationText
        ? `<div class="notes-box">
            <div class="notes-title">Mitigation Notes / Remarks</div>
            <div class="notes-body">${escapeHtml(mitigationText)}</div>
          </div>`
        : ''
    }

    ${
      hasSignoff
        ? `<div class="notes-box">
            <div class="notes-title">Command Sign-Off &mdash; ${escapeHtml(record.decisionByName || '')} (${escapeHtml(record.decisionByRole || '')})${record.decidedAt ? ` &middot; ${escapeHtml(new Date(record.decidedAt).toLocaleString())}` : ''}</div>
            <div class="notes-body">${escapeHtml(record.commandRemarks?.trim() || 'No additional command remarks recorded.')}</div>
          </div>`
        : ''
    }

    <div class="classification" style="margin-top:5px;">RESTRICTED</div>
  </div>
</body>
</html>`;
}

export function printOrmSheet(record: PrintableOrmRecord): void {
  if (typeof document === 'undefined') return;
  const html = renderOrmPrintHtml(record);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    cleanup();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    const win = iframe.contentWindow;
    if (!win) {
      cleanup();
      return;
    }
    win.addEventListener('afterprint', cleanup, { once: true });
    setTimeout(() => {
      try {
        win.focus();
        win.print();
      } finally {
        setTimeout(cleanup, 1500);
      }
    }, 100);
  };

  if (doc.readyState === 'complete') {
    triggerPrint();
  } else {
    iframe.addEventListener('load', triggerPrint, { once: true });
  }
}
