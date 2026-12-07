import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  Mail,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  AvatarPresetId,
  CommandRole,
  OpsCommandRole,
  OrmSubmission,
  PilotProfileUpdateInput,
  UserRoleProfile,
} from '../types/orm';
import {
  OPS_COMMAND_ROLES,
  ROLE_FULL_LABELS,
  TRAINING_COMMAND_ROLES,
} from '../utils/ormScoring';
import {
  AVATAR_PRESETS,
  composeRankCallsign,
  compressAvatarFileToDataUrl,
  parseRankAndCallsign,
  validatePilotProfileInput,
} from '../utils/pilotProfile';
import { PilotAvatar } from './PilotAvatar';

interface PilotProfileViewProps {
  user: UserRoleProfile;
  email: string;
  mySubmissions: OrmSubmission[];
  onSaveProfile: (updates: PilotProfileUpdateInput) => Promise<void>;
}

export const PilotProfileView: React.FC<PilotProfileViewProps> = ({
  user,
  email,
  mySubmissions,
  onSaveProfile,
}) => {
  const initialParsed = useMemo(
    () => parseRankAndCallsign(user.rankCallsign, user.rank, user.callsign),
    [user.rankCallsign, user.rank, user.callsign]
  );

  const [displayName, setDisplayName] = useState(user.displayName);
  const [rank, setRank] = useState(initialParsed.rank);
  const [callsign, setCallsign] = useState(initialParsed.callsign);
  const [commandRole, setCommandRole] = useState<CommandRole>(user.commandRole);
  const [opsCommandRole, setOpsCommandRole] = useState<OpsCommandRole>(
    user.opsCommandRole ?? 'Pilot'
  );
  const [squadronUnit, setSquadronUnit] = useState(user.squadronUnit ?? '');
  const [aircraftQualification, setAircraftQualification] = useState(
    user.aircraftQualification ?? ''
  );
  const [flightHoursText, setFlightHoursText] = useState(
    user.totalFlightHours !== undefined ? String(user.totalFlightHours) : ''
  );
  const [bio, setBio] = useState(user.bio ?? '');
  const [avatarPreset, setAvatarPreset] = useState<AvatarPresetId>(
    user.avatarPreset ?? 'initials'
  );
  const [avatarDataUrl, setAvatarDataUrl] = useState(user.avatarDataUrl ?? '');

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    const parsed = parseRankAndCallsign(user.rankCallsign, user.rank, user.callsign);
    setDisplayName(user.displayName);
    setRank(parsed.rank);
    setCallsign(parsed.callsign);
    setCommandRole(user.commandRole);
    setOpsCommandRole(user.opsCommandRole ?? 'Pilot');
    setSquadronUnit(user.squadronUnit ?? '');
    setAircraftQualification(user.aircraftQualification ?? '');
    setFlightHoursText(
      user.totalFlightHours !== undefined ? String(user.totalFlightHours) : ''
    );
    setBio(user.bio ?? '');
    setAvatarPreset(user.avatarPreset ?? 'initials');
    setAvatarDataUrl(user.avatarDataUrl ?? '');
  }, [user]);

  const combinedRankCallsign = useMemo(
    () => composeRankCallsign(rank, callsign, user.rankCallsign),
    [rank, callsign, user.rankCallsign]
  );

  const profileStats = useMemo(() => {
    const total = mySubmissions.length;
    if (total === 0) {
      return { totalSorties: 0, avgScore: '—', lastSortieDate: 'None yet' };
    }
    const sum = mySubmissions.reduce((acc, s) => acc + s.totalScore, 0);
    return {
      totalSorties: total,
      avgScore: (sum / total).toFixed(1),
      lastSortieDate: mySubmissions[0]?.sortieDate || '—',
    };
  }, [mySubmissions]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAvatarMessage(null);
    setUploadingAvatar(true);
    try {
      const compressedDataUrl = await compressAvatarFileToDataUrl(file);
      setAvatarDataUrl(compressedDataUrl);
      setAvatarMessage({
        type: 'success',
        text: 'Avatar photo ready. Click "Save Profile Changes" below to persist.',
      });
    } catch (err) {
      setAvatarMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to process avatar photo.',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSelectPreset = (presetId: AvatarPresetId) => {
    setAvatarPreset(presetId);
    setAvatarDataUrl('');
    setAvatarMessage(null);
  };

  const handleReset = () => {
    const parsed = parseRankAndCallsign(user.rankCallsign, user.rank, user.callsign);
    setDisplayName(user.displayName);
    setRank(parsed.rank);
    setCallsign(parsed.callsign);
    setCommandRole(user.commandRole);
    setOpsCommandRole(user.opsCommandRole ?? 'Pilot');
    setSquadronUnit(user.squadronUnit ?? '');
    setAircraftQualification(user.aircraftQualification ?? '');
    setFlightHoursText(
      user.totalFlightHours !== undefined ? String(user.totalFlightHours) : ''
    );
    setBio(user.bio ?? '');
    setAvatarPreset(user.avatarPreset ?? 'initials');
    setAvatarDataUrl(user.avatarDataUrl ?? '');
    setValidationErrors([]);
    setSaveFeedback(null);
    setAvatarMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveFeedback(null);

    const parsedHours =
      flightHoursText.trim() === '' ? undefined : Number(flightHoursText.trim());

    const payload: PilotProfileUpdateInput = {
      displayName: displayName.trim(),
      rank: rank.trim(),
      callsign: callsign.trim(),
      rankCallsign: combinedRankCallsign,
      commandRole,
      opsCommandRole,
      squadronUnit: squadronUnit.trim(),
      aircraftQualification: aircraftQualification.trim(),
      totalFlightHours: parsedHours,
      bio: bio.trim(),
      avatarPreset,
      avatarDataUrl,
    };

    const errors = validatePilotProfileInput(payload);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors([]);
    setSaving(true);
    try {
      await onSaveProfile(payload);
      setSaveFeedback({
        type: 'success',
        text: 'Pilot profile updated. Your rank, callsign, and avatar are now synced across ORM forms.',
      });
      setAvatarMessage(null);
    } catch (err) {
      setSaveFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to save profile changes. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pb-16 space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-none">
          Pilot Profile
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Manage your aircrew rank, callsign, flight qualification, and unit avatar
        </p>
      </div>

      {/* Top Identity & Flight Stats Summary Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <PilotAvatar
              displayName={displayName || user.displayName}
              callsign={callsign}
              avatarPreset={avatarPreset}
              avatarDataUrl={avatarDataUrl}
              size="xl"
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 leading-none truncate">
                  {displayName || user.displayName}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-[#2E7D32] dark:text-emerald-300 text-xs font-semibold">
                  <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{user.status}</span>
                </span>
              </div>
              <p className="font-mono-data text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                {combinedRankCallsign || 'Rank / Callsign not set'}
                {squadronUnit.trim() ? ` · ${squadronUnit.trim()}` : ''}
              </p>
              <div className="flex items-center gap-3 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>
                    TRN: {commandRole} · OPS: {opsCommandRole}
                  </span>
                  {user.isAdmin ? ' · Unit Admin' : ''}
                </span>
                {email && (
                  <span className="inline-flex items-center gap-1 truncate">
                    <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{email}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Sortie Stats */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 md:pl-6 shrink-0">
            <div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                ORMs Logged
              </div>
              <div className="font-mono-data text-xl font-bold text-slate-900 dark:text-slate-100">
                {profileStats.totalSorties}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Avg Risk Score
              </div>
              <div className="font-mono-data text-xl font-bold text-slate-900 dark:text-slate-100">
                {profileStats.avgScore}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Last Sortie
              </div>
              <div className="font-mono-data text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1">
                {profileStats.lastSortieDate}
              </div>
            </div>
          </div>
        </div>
      </section>

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Avatar Studio */}
        <section
          aria-labelledby="avatar-studio-heading"
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div>
            <h2
              id="avatar-studio-heading"
              className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100"
            >
              Pilot Avatar
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Upload a photo (auto-resized to 160×160) or select a squadron emblem below.
            </p>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <PilotAvatar
              displayName={displayName || user.displayName}
              callsign={callsign}
              avatarPreset={avatarPreset}
              avatarDataUrl={avatarDataUrl}
              size="lg"
            />
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleAvatarUpload(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0F172A] dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-white disabled:opacity-60 transition-colors"
              >
                {uploadingAvatar ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{uploadingAvatar ? 'Processing...' : 'Upload Photo'}</span>
              </button>

              {avatarDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setAvatarDataUrl('');
                    setAvatarMessage(null);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Remove Photo</span>
                </button>
              )}
            </div>
          </div>

          {avatarMessage && (
            <div
              role={avatarMessage.type === 'error' ? 'alert' : 'status'}
              className={`rounded-lg border px-3 py-2 text-xs flex items-start justify-between gap-2 ${
                avatarMessage.type === 'error'
                  ? 'border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200'
                  : 'border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-100'
              }`}
            >
              <span>{avatarMessage.text}</span>
              <button
                type="button"
                aria-label="Dismiss avatar message"
                onClick={() => setAvatarMessage(null)}
                className="p-0.5 rounded hover:bg-black/10"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
              Aviation Emblem Presets
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
              {AVATAR_PRESETS.map((preset) => {
                const isSelected = !avatarDataUrl && avatarPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    aria-pressed={isSelected}
                    className={`flex items-center gap-3 p-2.5 rounded-lg border text-left transition-all ${
                      isSelected
                        ? 'border-[#0F172A] dark:border-slate-200 bg-slate-100 dark:bg-slate-800 ring-1 ring-[#0F172A]/20 dark:ring-slate-200/30'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <PilotAvatar
                      displayName={displayName || user.displayName}
                      callsign={callsign}
                      avatarPreset={preset.id}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {preset.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {preset.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Column: Editable Aircrew Details */}
        <section
          aria-labelledby="aircrew-details-heading"
          className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="aircrew-details-heading"
                className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100"
              >
                Aircrew Details
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Changes automatically pre-fill your future Pre-Flight ORM worksheets.
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Changes</span>
            </button>
          </div>

          {validationErrors.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-800 dark:text-red-200"
            >
              <p className="font-semibold mb-1">Please fix the following profile fields:</p>
              <ul className="list-disc list-inside space-y-0.5">
                {validationErrors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {saveFeedback && (
            <div
              role={saveFeedback.type === 'error' ? 'alert' : 'status'}
              className={`rounded-lg border p-3.5 text-xs flex items-start justify-between gap-3 ${
                saveFeedback.type === 'error'
                  ? 'border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200'
                  : 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              <div className="flex items-start gap-2">
                {saveFeedback.type === 'success' && (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#2E7D32] dark:text-emerald-400" aria-hidden="true" />
                )}
                <span>{saveFeedback.text}</span>
              </div>
              <button
                type="button"
                aria-label="Dismiss save status"
                onClick={() => setSaveFeedback(null)}
                className="p-0.5 rounded hover:bg-black/10"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="profile-display-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Full Name
              </label>
              <input
                id="profile-display-name"
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Capt Elena Vance"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-slate-400/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-rank"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Rank
              </label>
              <input
                id="profile-rank"
                type="text"
                maxLength={40}
                value={rank}
                onChange={(e) => setRank(e.target.value)}
                placeholder="e.g. Capt, Maj, 1Lt"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-slate-400/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-callsign"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Callsign
              </label>
              <input
                id="profile-callsign"
                type="text"
                maxLength={40}
                value={callsign}
                onChange={(e) => setCallsign(e.target.value)}
                placeholder="e.g. ATLAS 41"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-data text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-slate-400/20"
              />
            </div>

            <div className="sm:col-span-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                Combined ORM Sheet Header (Rank / Callsign)
              </span>
              <span className="font-mono-data font-semibold text-slate-900 dark:text-slate-100">
                {combinedRankCallsign || '—'}
              </span>
            </div>

            <div>
              <label
                htmlFor="profile-squadron"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Squadron / Flight Unit
              </label>
              <input
                id="profile-squadron"
                type="text"
                maxLength={80}
                value={squadronUnit}
                onChange={(e) => setSquadronUnit(e.target.value)}
                placeholder="e.g. 407 ACTG · Flight A"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-slate-400/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-qualification"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Aircraft / Qualification
              </label>
              <input
                id="profile-qualification"
                type="text"
                maxLength={80}
                value={aircraftQualification}
                onChange={(e) => setAircraftQualification(e.target.value)}
                placeholder="e.g. C-130J Aircraft Commander / IP"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-slate-400/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-hours"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Total Flight Hours
              </label>
              <input
                id="profile-hours"
                type="number"
                min={0}
                max={50000}
                step="0.1"
                value={flightHoursText}
                onChange={(e) => setFlightHoursText(e.target.value)}
                placeholder="e.g. 1250"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-data text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-slate-400/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-training-role"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Training ORM Role (407 ACTG)
              </label>
              <select
                id="profile-training-role"
                value={commandRole}
                onChange={(e) => setCommandRole(e.target.value as CommandRole)}
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-slate-400/20"
              >
                {TRAINING_COMMAND_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_FULL_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-ops-role"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Operations ORM Role (AC OPSS)
              </label>
              <select
                id="profile-ops-role"
                value={opsCommandRole}
                onChange={(e) => setOpsCommandRole(e.target.value as OpsCommandRole)}
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-slate-400/20"
              >
                {OPS_COMMAND_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_FULL_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                Dual responsibilities supported (e.g., Comd + ACC); select Not Applicable (N/A) if a category does not apply.
              </span>
              <span className="font-mono-data text-emerald-700 dark:text-emerald-400 font-semibold">
                {user.status}
                {user.isAdmin ? ' · Admin' : ''}
              </span>
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="profile-bio"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Operational Bio / Notes
                </label>
                <span className="font-mono-data text-[11px] text-slate-400 dark:text-slate-500">
                  {bio.length}/300
                </span>
              </div>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={300}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Current NVG/LOWAT currencies, flight safety duties, or crew notes..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#0F172A] dark:focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-slate-400/20"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={saving || uploadingAvatar}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F172A] dark:bg-slate-100 text-white dark:text-slate-950 text-sm font-semibold hover:bg-slate-800 dark:hover:bg-white disabled:opacity-60 transition-colors inline-flex items-center gap-2"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{saving ? 'Saving Profile...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </section>
      </form>
    </div>
  );
};
