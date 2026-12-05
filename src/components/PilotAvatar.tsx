import React from 'react';
import type { AvatarPresetId } from '../types/orm';
import { getPilotInitials, isValidAvatarDataUrl } from '../utils/pilotProfile';

interface PilotAvatarProps {
  displayName: string;
  callsign?: string;
  avatarPreset?: AvatarPresetId;
  avatarDataUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PilotAvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-xs rounded-lg',
  md: 'w-10 h-10 text-sm rounded-xl',
  lg: 'w-14 h-14 text-lg rounded-xl',
  xl: 'w-20 h-20 text-2xl rounded-2xl',
};

const ICON_SIZES: Record<NonNullable<PilotAvatarProps['size']>, string> = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-7 h-7',
  xl: 'w-10 h-10',
};

export const PilotAvatar: React.FC<PilotAvatarProps> = ({
  displayName,
  callsign,
  avatarPreset = 'initials',
  avatarDataUrl = '',
  size = 'md',
  className = '',
}) => {
  const sizeClass = SIZE_CLASSES[size];
  const iconClass = ICON_SIZES[size];
  const hasPhoto = Boolean(avatarDataUrl && isValidAvatarDataUrl(avatarDataUrl));

  if (hasPhoto) {
    return (
      <img
        src={avatarDataUrl}
        alt={`${displayName || 'Pilot'} avatar`}
        className={`${sizeClass} object-cover border border-slate-200 dark:border-slate-700 bg-slate-900 shrink-0 ${className}`}
      />
    );
  }

  const renderPresetGraphic = () => {
    switch (avatarPreset) {
      case 'wings-gold':
        return {
          bg: 'bg-[#1E293B] text-[#FBBF24] border-[#FBBF24]/35',
          content: (
            <svg viewBox="0 0 24 24" fill="none" className={iconClass} aria-hidden="true">
              <path
                d="M2 10l5.5 1.5L12 8l4.5 3.5L22 10l-3 5H5l-3-5z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="13" r="1.75" fill="currentColor" />
            </svg>
          ),
        };
      case 'flight-helmet':
        return {
          bg: 'bg-[#1E3A5F] text-[#38BDF8] border-[#38BDF8]/35',
          content: (
            <svg viewBox="0 0 24 24" fill="none" className={iconClass} aria-hidden="true">
              <path
                d="M5 13a7 7 0 1114 0v2.5a2.5 2.5 0 01-2.5 2.5H14l-1.5 2h-1L10 18H7.5A2.5 2.5 0 015 15.5V13z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path d="M7.5 12.5h9l-1 3h-7l-1-3z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          ),
        };
      case 'fighter-patch':
        return {
          bg: 'bg-[#312E81] text-[#C4B5FD] border-[#C4B5FD]/35',
          content: (
            <svg viewBox="0 0 24 24" fill="none" className={iconClass} aria-hidden="true">
              <path
                d="M12 3l7 4v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V7l7-4z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path d="M12 7l3 7H9l3-7z" fill="currentColor" />
            </svg>
          ),
        };
      case 'airlift-407':
        return {
          bg: 'bg-[#14532D] text-[#4ADE80] border-[#4ADE80]/35',
          content: (
            <svg viewBox="0 0 24 24" fill="none" className={iconClass} aria-hidden="true">
              <path
                d="M12 3v18M4 13l8-4 8 4M8 19l4-2 4 2"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ),
        };
      case 'radar-ops':
        return {
          bg: 'bg-[#0F4C5C] text-[#5EEAD4] border-[#5EEAD4]/35',
          content: (
            <svg viewBox="0 0 24 24" fill="none" className={iconClass} aria-hidden="true">
              <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.7" />
              <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.4" />
              <path d="M12 12l5.2-5.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="12" cy="12" r="1.4" fill="currentColor" />
            </svg>
          ),
        };
      case 'night-nvg':
        return {
          bg: 'bg-[#18181B] text-[#A3E635] border-[#A3E635]/40',
          content: (
            <svg viewBox="0 0 24 24" fill="none" className={iconClass} aria-hidden="true">
              <circle cx="8.5" cy="13.5" r="3.5" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="15.5" cy="13.5" r="3.5" stroke="currentColor" strokeWidth="1.8" />
              <path d="M10 9l2-3 2 3M11.8 13.5h.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          ),
        };
      case 'initials':
      default:
        return {
          bg: 'bg-[#0F172A] dark:bg-slate-800 text-slate-100 border-slate-700/80',
          content: (
            <span className="font-display font-bold tracking-wider leading-none select-none">
              {getPilotInitials(displayName, callsign)}
            </span>
          ),
        };
    }
  };

  const preset = renderPresetGraphic();

  return (
    <div
      className={`${sizeClass} ${preset.bg} border inline-flex items-center justify-center shrink-0 ${className}`}
      aria-label={`${displayName || 'Pilot'} avatar`}
    >
      {preset.content}
    </div>
  );
};
