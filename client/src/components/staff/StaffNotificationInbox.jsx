import React from 'react';
import { Link } from 'react-router-dom';
import { useStaffNotifications } from '../../contexts/StaffNotificationsContext.jsx';

function BellIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" />
      <path d="M9 17a3 3 0 0 0 6 0" />
    </svg>
  );
}

function DeviceIcon({ inactive = false }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="7" y="2.5" width="10" height="19" rx="2.2" />
      <path d="M11 18h2" />
      <path d="M10 6.5h4" />
      {inactive && <path d="m6 6 12 12" />}
    </svg>
  );
}

function SoundIcon({ muted }) {
  if (muted) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 5 6 9H3v6h3l5 4V5Z" />
        <path d="m19 9-6 6" />
        <path d="m13 9 6 6" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="M15.5 9.5a5 5 0 0 1 0 5" />
      <path d="M18.5 7a9 9 0 0 1 0 10" />
    </svg>
  );
}

const StaffNotificationInbox = () => {
  const {
    unreadCount,
    pushEnabled,
    notificationPermission,
    soundEnabled,
    requestDeviceAlerts,
    disableBackgroundAlerts,
    toggleSound,
  } = useStaffNotifications();

  const deviceAlertsEnabled = pushEnabled || notificationPermission === 'granted';
  const deviceAlertsBlocked = notificationPermission === 'denied';
  const deviceAlertLabel = pushEnabled
    ? 'Turn off background alerts'
    : deviceAlertsEnabled
      ? 'Browser alerts are available'
      : 'Turn on device alerts';

  return (
    <div className="border-b border-white/10 px-4 py-4">
      <Link to="/admin" className="flex items-center gap-3">
        <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/95 p-1 shadow-xs">
          <img
            src="/nuurpath-logo-clean.png"
            alt="NuurPath"
            className="h-full w-auto object-contain"
            onError={(e) => {
              e.currentTarget.src = '/nuurpath-logo.png';
            }}
          />
        </div>
        <div className="min-w-0">
          <p className="font-display text-base font-semibold leading-tight text-white">NuurPath</p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C49A3D]">Staff Desk</p>
        </div>
      </Link>

      <div className="mt-3.5 flex items-center gap-2">
        <Link
          to="/admin/notifications"
          className="inline-flex flex-1 items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/6 px-3 py-2 text-xs font-semibold text-white/90 transition hover:bg-white/12 hover:text-white"
          aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : 'Open notifications'}
          title="View alerts inbox"
        >
          <span className="inline-flex items-center gap-2">
            <BellIcon />
            <span>Alerts</span>
          </span>
          {unreadCount > 0 && (
            <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-[#C49A3D] px-1.5 py-0.5 text-[10px] font-bold text-[#081B26]">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={pushEnabled ? disableBackgroundAlerts : requestDeviceAlerts}
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
            pushEnabled
              ? 'border-[#C49A3D]/50 bg-[#C49A3D]/20 text-[#F4DF9C] hover:bg-[#C49A3D]/30'
              : deviceAlertsBlocked
                ? 'border-red-400/35 bg-red-500/10 text-red-200 hover:bg-red-500/15'
                : deviceAlertsEnabled
                  ? 'border-white/15 bg-white/10 text-white hover:bg-white/14'
                  : 'border-white/10 bg-white/6 text-white/68 hover:bg-white/10 hover:text-white'
          }`}
          aria-label={deviceAlertLabel}
          title={deviceAlertLabel}
        >
          <DeviceIcon inactive={!deviceAlertsEnabled} />
        </button>

        <button
          type="button"
          onClick={toggleSound}
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
            soundEnabled
              ? 'border-white/10 bg-white/6 text-white/85 hover:bg-white/10 hover:text-white'
              : 'border-white/10 bg-transparent text-white/45 hover:bg-white/6 hover:text-white/75'
          }`}
          aria-label={soundEnabled ? 'Mute notification sound' : 'Turn on notification sound'}
          title={soundEnabled ? 'Mute notification sound' : 'Turn on notification sound'}
        >
          <SoundIcon muted={!soundEnabled} />
        </button>
      </div>
    </div>
  );
};

export default StaffNotificationInbox;
