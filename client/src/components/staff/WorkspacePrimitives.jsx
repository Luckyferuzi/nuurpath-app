import React from 'react';
import { getOperationalStatusBadgeClassName, getOperationalStatusLabel } from '../../lib/operationalPipeline.js';

export function StaffPageShell({ eyebrow = 'NuurPath Workspace', title, description, actions, children }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-[#E4E8E5] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl">
          {eyebrow && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7422]">{eyebrow}</p>
          )}
          <h1 className="font-display mt-0.5 text-2xl font-semibold text-[#081B26] sm:text-[1.75rem]">{title}</h1>
          {description && <p className="mt-1 text-sm leading-6 text-[#4A5A53]">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {children}
    </div>
  );
}

export function StaffMetricCard({ label, value, hint, tone = 'default' }) {
  const toneClasses = {
    default: 'text-[#081B26]',
    accent: 'text-[#0B5D3B]',
    warm: 'text-[#9A7422]',
    info: 'text-[#0B5694]',
    danger: 'text-[#b42318]',
  };

  return (
    <div className="rounded-2xl border border-[#E4E8E5] bg-white p-4 shadow-xs sm:p-5">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6D7C75]">{label}</div>
      <div className={`mt-2 font-display text-2xl font-semibold sm:text-3xl ${toneClasses[tone] || toneClasses.default}`}>{value}</div>
      {hint && <p className="mt-1 text-xs leading-5 text-[#4A5A53]">{hint}</p>}
    </div>
  );
}

export function StaffCardSection({ title, description, actions, children }) {
  return (
    <section className="rounded-2xl border border-[#E4E8E5] bg-white p-5 shadow-xs sm:p-6">
      {(title || description || actions) && (
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            {title && <h2 className="font-display text-xl font-semibold text-[#081B26]">{title}</h2>}
            {description && <p className="mt-1 text-sm leading-6 text-[#4A5A53]">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function StaffDetailSection({ title, description, children }) {
  return (
    <section className="rounded-2xl border border-[#E4E8E5] bg-white p-5 shadow-xs">
      <div className="mb-4">
        <h3 className="font-display text-lg font-semibold text-[#081B26]">{title}</h3>
        {description && <p className="mt-1 text-sm leading-6 text-[#4A5A53]">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function StaffDetailRow({ label, value, subtle = false }) {
  return (
    <div className="rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-4 py-3">
      <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6D7C75]">{label}</div>
      <div className={`mt-1.5 text-sm leading-6 ${subtle ? 'text-[#4A5A53]' : 'text-[#081B26]'}`}>
        {value || 'Not provided'}
      </div>
    </div>
  );
}

export function StaffStatusPill({ status }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getOperationalStatusBadgeClassName(status)}`}>
      {getOperationalStatusLabel(status)}
    </span>
  );
}

export function StaffInfoPill({ children, tone = 'neutral' }) {
  const toneClasses = {
    neutral: 'bg-[#F1F4F2] text-[#4A5A53]',
    accent: 'bg-emerald-50 text-[#0B5D3B]',
    warm: 'bg-amber-50 text-[#9A7422]',
    info: 'bg-sky-50 text-[#0B5694]',
    danger: 'bg-red-50 text-red-700',
    dark: 'bg-[#081B26] text-white',
  };

  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${toneClasses[tone] || toneClasses.neutral}`}>
      {children}
    </span>
  );
}

export function StaffFilterPills({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const isActive = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              isActive
                ? 'bg-[#081B26] text-white shadow-xs'
                : 'border border-[#E4E8E5] bg-white text-[#4A5A53] hover:border-[#081B26] hover:text-[#081B26]'
            }`}
          >
            {option.label}
            {option.count !== undefined ? ` (${option.count})` : ''}
          </button>
        );
      })}
    </div>
  );
}

export function StaffSectionTabs({ tabs, value, onChange }) {
  return (
    <div className="overflow-x-auto">
      <div className="inline-flex min-w-full gap-1.5 rounded-2xl border border-[#E4E8E5] bg-[#F7F8F6] p-1.5">
        {tabs.map((tab) => {
          const isActive = tab.value === value;

          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onChange(tab.value)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                isActive
                  ? 'bg-[#081B26] text-white shadow-xs'
                  : 'text-[#4A5A53] hover:bg-white hover:text-[#081B26]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${isActive ? 'bg-white/15 text-white' : 'bg-white text-[#9A7422]'}`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function StaffEmptyState({ title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#E4E8E5] bg-[#F7F8F6] p-10 text-center">
      <h3 className="font-display text-xl font-semibold text-[#081B26]">{title}</h3>
      {description && <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#4A5A53]">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
