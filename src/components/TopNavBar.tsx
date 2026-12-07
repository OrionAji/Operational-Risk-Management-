import React, { useEffect, useState } from 'react';
import {
  Bell,
  ChevronRight,
  ClipboardCheck,
  CloudUpload,
  LogOut,
  Menu,
  ShieldAlert,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import type { ThemePreference, UserRoleProfile } from '../types/orm';
import { hasCommandAuthority } from '../utils/ormScoring';
import { PilotAvatar } from './PilotAvatar';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeToggleButton } from './ThemeToggleButton';

export type ActiveTab = 'my-orm' | 'profile' | 'command-queue' | 'admin';

interface TopNavBarProps {
  user: UserRoleProfile;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  pendingQueueCount: number;
  pendingUsersCount: number;
  unreadNotificationsCount: number;
  onOpenNotifications: () => void;
  onSignOut: () => Promise<void>;
  isOnline: boolean;
  pendingSyncCount: number;
  theme: ThemePreference;
  onToggleTheme: () => void;
}

const EMBLEM_SRC = '/assets/aistudio/407_Logo_without_BG_309bff86.png';

export const TopNavBar: React.FC<TopNavBarProps> = ({
  user,
  activeTab,
  onSelectTab,
  pendingQueueCount,
  pendingUsersCount,
  unreadNotificationsCount,
  onOpenNotifications,
  onSignOut,
  isOnline,
  pendingSyncCount,
  theme,
  onToggleTheme,
}) => {
  const [emblemFailed, setEmblemFailed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const hasCommandAccess = hasCommandAuthority(user);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const handleNavigate = (tab: ActiveTab) => {
    onSelectTab(tab);
    setDrawerOpen(false);
  };

  const renderBrandEmblem = (sizeClass = 'w-8 h-8 sm:w-9 sm:h-9') =>
    !emblemFailed ? (
      <img
        src={EMBLEM_SRC}
        alt="407 ACTG Emblem"
        referrerPolicy="no-referrer"
        onError={() => setEmblemFailed(true)}
        className={`${sizeClass} object-contain shrink-0`}
      />
    ) : (
      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-[#0F172A] dark:bg-slate-100 text-white dark:text-slate-950 font-display font-bold text-sm flex items-center justify-center shrink-0">
        407
      </div>
    );

  return (
    <>
      <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          {/* Left: Three-Dash Drawer Toggle + Brand Title */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="orm-nav-drawer"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2.5 shrink-0">
              {renderBrandEmblem()}
              <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                407 ACTG ORM
              </span>
            </div>
          </div>

          {/* Right: PWA Install, Theme Toggle, Notifications */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton />
            </div>

            <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />

            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`Notifications${unreadNotificationsCount > 0 ? `, ${unreadNotificationsCount} unread` : ''}`}
              className="relative min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C62828] text-white font-mono-data text-[10px] font-bold flex items-center justify-center">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Collapsible Side Panel Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Primary navigation"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />

          {/* Slide-Out Side Panel */}
          <aside
            id="orm-nav-drawer"
            className="relative z-10 w-72 max-w-[85vw] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
          >
            {/* Panel Header */}
            <div className="px-4 h-14 sm:h-16 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {renderBrandEmblem('w-8 h-8')}
                <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                  407 ACTG ORM
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Primary Navigation Links */}
            <nav
              aria-label="Side panel navigation"
              className="flex-1 overflow-y-auto p-3 space-y-1.5"
            >
              <button
                type="button"
                onClick={() => handleNavigate('my-orm')}
                aria-current={activeTab === 'my-orm' ? 'page' : undefined}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-between gap-3 transition-colors ${
                  activeTab === 'my-orm'
                    ? 'bg-[#0F172A] dark:bg-slate-100 text-white dark:text-slate-950 shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>My Flight ORM</span>
                </span>
              </button>

              {hasCommandAccess && (
                <button
                  type="button"
                  onClick={() => handleNavigate('command-queue')}
                  aria-current={activeTab === 'command-queue' ? 'page' : undefined}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-between gap-3 transition-colors ${
                    activeTab === 'command-queue'
                      ? 'bg-[#0F172A] dark:bg-slate-100 text-white dark:text-slate-950 shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Command Sign-Off Queue</span>
                  </span>
                  {pendingQueueCount > 0 && (
                    <span
                      className={`font-mono-data text-xs font-bold px-2 py-0.5 rounded-full ${
                        activeTab === 'command-queue'
                          ? 'bg-[#C62828] text-white'
                          : 'bg-red-100 dark:bg-red-950/70 text-[#C62828] dark:text-[#F87171]'
                      }`}
                    >
                      {pendingQueueCount}
                    </span>
                  )}
                </button>
              )}

              {user.isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNavigate('admin')}
                  aria-current={activeTab === 'admin' ? 'page' : undefined}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-between gap-3 transition-colors ${
                    activeTab === 'admin'
                      ? 'bg-[#0F172A] dark:bg-slate-100 text-white dark:text-slate-950 shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Admin Directory</span>
                  </span>
                  {pendingUsersCount > 0 && (
                    <span
                      className={`font-mono-data text-xs font-bold px-2 py-0.5 rounded-full ${
                        activeTab === 'admin'
                          ? 'bg-[#F57F17] text-slate-950'
                          : 'bg-amber-100 dark:bg-amber-950/70 text-[#B45309] dark:text-[#FBBF24]'
                      }`}
                    >
                      {pendingUsersCount}
                    </span>
                  )}
                </button>
              )}

              <div className="sm:hidden pt-3">
                <PWAInstallButton />
              </div>
            </nav>

            {/* Bottom Account Section: My Profile + Sign Out */}
            <div className="mt-auto border-t border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/70 dark:bg-slate-950/50">
              <button
                type="button"
                onClick={() => handleNavigate('profile')}
                aria-current={activeTab === 'profile' ? 'page' : undefined}
                className={`w-full min-h-[52px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors ${
                  activeTab === 'profile'
                    ? 'border-[#0F172A] dark:border-slate-200 bg-[#0F172A] dark:bg-slate-100 text-white dark:text-slate-950 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <PilotAvatar
                    displayName={user.displayName}
                    callsign={user.callsign}
                    avatarPreset={user.avatarPreset}
                    avatarDataUrl={user.avatarDataUrl}
                    size="md"
                  />
                  <div className="min-w-0 leading-tight">
                    <div className="text-xs font-bold truncate">
                      {user.displayName}
                    </div>
                    <div
                      className={`text-[11px] truncate mt-0.5 ${
                        activeTab === 'profile'
                          ? 'text-slate-200 dark:text-slate-700'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      My Profile · {user.rankCallsign || user.commandRole}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-75" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  void onSignOut();
                }}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-[#C62828] dark:hover:text-red-300 hover:border-red-200 dark:hover:border-red-800/70 transition-colors inline-flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Offline / Pending Sync Banner (only visible when offline or syncing queued local writes) */}
      {(!isOnline || pendingSyncCount > 0) && (
        <div
          role="status"
          className="px-4 py-1.5 text-xs font-semibold flex items-center justify-center gap-2"
          style={{
            backgroundColor: !isOnline ? '#F57F17' : '#0F172A',
            color: !isOnline ? '#0F172A' : '#FFFFFF',
          }}
        >
          {!isOnline ? (
            <>
              <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Offline Mode — ORMs are cached locally and will auto-sync to Firestore once
                reconnected.
              </span>
            </>
          ) : (
            <>
              <CloudUpload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Syncing {pendingSyncCount} offline ORM record{pendingSyncCount === 1 ? '' : 's'} to
                Cloud Firestore...
              </span>
            </>
          )}
        </div>
      )}
    </>
  );
};
