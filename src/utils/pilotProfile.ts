import type { AvatarPresetId, PilotProfileUpdateInput } from '../types/orm';

export const MAX_AVATAR_DATA_URL_LENGTH = 65536;
export const MAX_AVATAR_UPLOAD_BYTES = 8 * 1024 * 1024;
export const AVATAR_DATA_URL_REGEX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export interface AvatarPresetMeta {
  id: AvatarPresetId;
  label: string;
  subtitle: string;
  bgHex: string;
  accentHex: string;
}

export const AVATAR_PRESETS: AvatarPresetMeta[] = [
  {
    id: 'initials',
    label: 'Callsign Monogram',
    subtitle: 'Clean unit initials',
    bgHex: '#0F172A',
    accentHex: '#E2E8F0',
  },
  {
    id: 'wings-gold',
    label: 'Pilot Wings',
    subtitle: 'Command aviation wings',
    bgHex: '#1E293B',
    accentHex: '#FBBF24',
  },
  {
    id: 'flight-helmet',
    label: 'Flight Helmet',
    subtitle: 'Tactical visor badge',
    bgHex: '#1E3A5F',
    accentHex: '#38BDF8',
  },
  {
    id: 'fighter-patch',
    label: 'Strike Delta',
    subtitle: 'Squadron flight patch',
    bgHex: '#312E81',
    accentHex: '#C4B5FD',
  },
  {
    id: 'airlift-407',
    label: '407 Airlift',
    subtitle: '407 ACTG tail emblem',
    bgHex: '#14532D',
    accentHex: '#4ADE80',
  },
  {
    id: 'radar-ops',
    label: 'Radar Ops',
    subtitle: 'All-weather navigation',
    bgHex: '#0F4C5C',
    accentHex: '#5EEAD4',
  },
  {
    id: 'night-nvg',
    label: 'Night Ops NVG',
    subtitle: 'Low-illum tactical',
    bgHex: '#18181B',
    accentHex: '#A3E635',
  },
];

export const ALLOWED_AVATAR_PRESET_IDS: readonly AvatarPresetId[] = AVATAR_PRESETS.map(
  (preset) => preset.id
);

export function isValidAvatarPreset(value: unknown): value is AvatarPresetId {
  return (
    typeof value === 'string' &&
    ALLOWED_AVATAR_PRESET_IDS.includes(value as AvatarPresetId)
  );
}

export function parseRankAndCallsign(
  rankCallsign: string,
  rank?: string,
  callsign?: string
): { rank: string; callsign: string } {
  const explicitRank = (rank ?? '').trim();
  const explicitCallsign = (callsign ?? '').trim();
  if (explicitRank || explicitCallsign) {
    return {
      rank: explicitRank.slice(0, 40),
      callsign: explicitCallsign.slice(0, 40),
    };
  }

  const trimmed = rankCallsign.trim();
  if (!trimmed) {
    return { rank: '', callsign: '' };
  }

  const slashIdx = trimmed.indexOf('/');
  if (slashIdx >= 0) {
    return {
      rank: trimmed.slice(0, slashIdx).trim().slice(0, 40),
      callsign: trimmed.slice(slashIdx + 1).trim().slice(0, 40),
    };
  }

  return {
    rank: trimmed.slice(0, 40),
    callsign: '',
  };
}

export function composeRankCallsign(
  rank: string,
  callsign: string,
  fallback = ''
): string {
  const cleanRank = rank.trim();
  const cleanCallsign = callsign.trim();
  if (cleanRank && cleanCallsign) {
    return `${cleanRank} / ${cleanCallsign}`.slice(0, 60);
  }
  if (cleanRank) {
    return cleanRank.slice(0, 60);
  }
  if (cleanCallsign) {
    return cleanCallsign.slice(0, 60);
  }
  return fallback.trim().slice(0, 60);
}

export function getPilotInitials(displayName: string, callsign?: string): string {
  const words = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
  }
  if (words.length === 1 && words[0].length >= 2) {
    return words[0].slice(0, 2).toUpperCase();
  }
  const cleanCall = (callsign ?? '').trim().replace(/[^a-zA-Z0-9]/g, '');
  if (cleanCall.length >= 2) {
    return cleanCall.slice(0, 2).toUpperCase();
  }
  return (words[0]?.[0] || cleanCall[0] || '47').toUpperCase();
}

export function isValidAvatarDataUrl(url: string): boolean {
  if (url === '') return true;
  if (url.length > MAX_AVATAR_DATA_URL_LENGTH) return false;
  return AVATAR_DATA_URL_REGEX.test(url);
}

export function validatePilotProfileInput(input: PilotProfileUpdateInput): string[] {
  const errors: string[] = [];

  const name = input.displayName.trim();
  if (!name || name.length > 100) {
    errors.push('Full Name is required (max 100 characters).');
  }

  if (input.rank.trim().length > 40) {
    errors.push('Rank must be 40 characters or fewer.');
  }

  if (input.callsign.trim().length > 40) {
    errors.push('Callsign must be 40 characters or fewer.');
  }

  const combined = input.rankCallsign.trim();
  if (!combined || combined.length > 60) {
    errors.push('Enter a Rank or Callsign (combined max 60 characters).');
  }

  if (!['N/A', 'Pilot', 'CO', 'GOO', 'Comd'].includes(input.commandRole)) {
    errors.push('Select a valid Training ORM role.');
  }

  if (!['N/A', 'Pilot', 'Det Comd', 'ACOO', 'ACC'].includes(input.opsCommandRole)) {
    errors.push('Select a valid Operations ORM role.');
  }

  if (input.squadronUnit.trim().length > 80) {
    errors.push('Squadron / Unit must be 80 characters or fewer.');
  }

  if (input.aircraftQualification.trim().length > 80) {
    errors.push('Aircraft / Qualification must be 80 characters or fewer.');
  }

  if (input.totalFlightHours !== undefined) {
    if (
      typeof input.totalFlightHours !== 'number' ||
      !Number.isFinite(input.totalFlightHours) ||
      input.totalFlightHours < 0 ||
      input.totalFlightHours > 50000
    ) {
      errors.push('Total Flight Hours must be a number between 0 and 50,000.');
    }
  }

  if (input.bio.trim().length > 300) {
    errors.push('Operational Bio must be 300 characters or fewer.');
  }

  if (!isValidAvatarPreset(input.avatarPreset)) {
    errors.push('Select a valid aviation avatar preset.');
  }

  if (!isValidAvatarDataUrl(input.avatarDataUrl)) {
    errors.push('Avatar image must be a valid JPEG, PNG, or WebP image under 64 KB.');
  }

  return errors;
}

export async function compressAvatarFileToDataUrl(file: File): Promise<string> {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedMimes.includes(file.type.toLowerCase())) {
    throw new Error('Unsupported avatar image format. Upload a JPG, PNG, or WebP photo.');
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    throw new Error('Selected image file is empty.');
  }
  if (file.size > MAX_AVATAR_UPLOAD_BYTES) {
    throw new Error('Selected photo exceeds 8 MB. Choose a smaller image.');
  }

  const sourceDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unable to decode selected image.'));
    image.src = sourceDataUrl;
  });

  const targetSize = 160;
  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas image processing is unavailable in this browser.');
  }

  const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - side) / 2));
  const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - side) / 2));

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, targetSize, targetSize);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

  const qualities = [0.84, 0.72, 0.58, 0.45];
  for (const quality of qualities) {
    const webp = canvas.toDataURL('image/webp', quality);
    if (isValidAvatarDataUrl(webp)) {
      return webp;
    }
    const jpeg = canvas.toDataURL('image/jpeg', quality);
    if (isValidAvatarDataUrl(jpeg)) {
      return jpeg;
    }
  }

  throw new Error('Unable to compress avatar image below 64 KB. Choose a simpler photo.');
}
