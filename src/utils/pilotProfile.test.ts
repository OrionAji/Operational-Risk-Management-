import test from 'node:test';
import assert from 'node:assert/strict';
import {
  composeRankCallsign,
  getPilotInitials,
  isValidAvatarDataUrl,
  MAX_AVATAR_DATA_URL_LENGTH,
  parseRankAndCallsign,
  validatePilotProfileInput,
} from './pilotProfile';

test('parseRankAndCallsign splits combined Rank / Callsign and preserves explicit values', () => {
  assert.deepEqual(parseRankAndCallsign('Capt / ATLAS 41'), {
    rank: 'Capt',
    callsign: 'ATLAS 41',
  });
  assert.deepEqual(parseRankAndCallsign('Maj'), {
    rank: 'Maj',
    callsign: '',
  });
  assert.deepEqual(parseRankAndCallsign('Capt / OLD', 'LtCol', 'SPEAR 09'), {
    rank: 'LtCol',
    callsign: 'SPEAR 09',
  });
});

test('composeRankCallsign joins rank and callsign cleanly within 60 chars', () => {
  assert.equal(composeRankCallsign('Capt', 'ATLAS 41'), 'Capt / ATLAS 41');
  assert.equal(composeRankCallsign('Capt', ''), 'Capt');
  assert.equal(composeRankCallsign('', 'ATLAS 41'), 'ATLAS 41');
  assert.equal(composeRankCallsign('', '', '1Lt / HAWK 02'), '1Lt / HAWK 02');
});

test('getPilotInitials extracts up to two initials', () => {
  assert.equal(getPilotInitials('Elena Vance'), 'EV');
  assert.equal(getPilotInitials('Maverick'), 'MA');
  assert.equal(getPilotInitials('', 'SPEAR 04'), 'SP');
});

test('isValidAvatarDataUrl accepts empty or safe raster data URLs and rejects SVG/oversized payloads', () => {
  assert.equal(isValidAvatarDataUrl(''), true);
  assert.equal(isValidAvatarDataUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isValidAvatarDataUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isValidAvatarDataUrl('data:image/webp;base64,UklGRh4='), true);

  assert.equal(isValidAvatarDataUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isValidAvatarDataUrl('javascript:alert(1)'), false);
  assert.equal(
    isValidAvatarDataUrl(`data:image/jpeg;base64,${'A'.repeat(MAX_AVATAR_DATA_URL_LENGTH)}`),
    false
  );
});

test('validatePilotProfileInput validates required fields, roles, and bounds', () => {
  const validErrors = validatePilotProfileInput({
    displayName: 'Capt Elena Vance',
    rank: 'Capt',
    callsign: 'ATLAS 41',
    rankCallsign: 'Capt / ATLAS 41',
    commandRole: 'CO',
    opsCommandRole: 'Det Comd',
    squadronUnit: '407 ACTG · Flight B',
    aircraftQualification: 'C-130J Aircraft Commander',
    totalFlightHours: 1450,
    bio: 'NVG tactical airlift IP.',
    avatarPreset: 'wings-gold',
    avatarDataUrl: '',
  });
  assert.deepEqual(validErrors, []);

  const validNaErrors = validatePilotProfileInput({
    displayName: 'Capt Elena Vance',
    rank: 'Capt',
    callsign: 'ATLAS 41',
    rankCallsign: 'Capt / ATLAS 41',
    commandRole: 'N/A',
    opsCommandRole: 'Pilot',
    squadronUnit: 'AC OPSS',
    aircraftQualification: 'C-130J',
    totalFlightHours: 900,
    bio: '',
    avatarPreset: 'initials',
    avatarDataUrl: '',
  });
  assert.deepEqual(validNaErrors, []);

  const invalidErrors = validatePilotProfileInput({
    displayName: '',
    rank: 'R'.repeat(45),
    callsign: 'C',
    rankCallsign: '',
    commandRole: 'InvalidRole' as unknown as 'Pilot',
    opsCommandRole: 'InvalidOps' as unknown as 'Pilot',
    squadronUnit: '407 ACTG',
    aircraftQualification: 'C-130J',
    totalFlightHours: -5,
    bio: 'B'.repeat(320),
    avatarPreset: 'wings-gold',
    avatarDataUrl: 'data:image/svg+xml;base64,PHN2Zz4=',
  });
  assert.equal(invalidErrors.length, 8);
});
