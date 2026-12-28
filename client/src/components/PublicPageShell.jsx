import React from 'react';

const BACKGROUNDS = {
  white: 'bg-white text-[#0D1B24]',
  stone: 'bg-[#F7F8F6] text-[#0D1B24]',
  soft: 'bg-[#F7F8F6] text-[#0D1B24]',
  deep: 'np-nuur-dark text-white',
};

const CONTENT_WIDTH = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8';

export const PublicPageShell = ({
  children,
  background = 'white',
  className = '',
  contentClassName = 'py-12 sm:py-16 lg:py-20',
}) => (
  <section className={`${BACKGROUNDS[background] || BACKGROUNDS.white} ${className}`}>
    <div className={`${CONTENT_WIDTH} ${contentClassName}`}>
      {children}
    </div>
  </section>
);

export const PublicSectionHeading = ({
  eyebrow,
  title,
  description,
  align = 'left',
  actions = null,
  className = '',
}) => {
  const isCentered = align === 'center';

  return (
    <div className={`flex flex-col gap-5 ${isCentered ? 'mx-auto max-w-2xl items-center text-center' : 'lg:flex-row lg:items-end lg:justify-between'} ${className}`}>
      <div className={isCentered ? '' : 'max-w-2xl'}>
        {eyebrow ? (
          <div className={`flex items-center gap-3 ${isCentered ? 'justify-center' : ''}`}>
            <span className="h-[2px] w-7 bg-[#C49A3D]" aria-hidden="true" />
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#9A7422]">
              {eyebrow}
            </p>
          </div>
        ) : null}
        <h2 className="font-display mt-3 text-3xl font-semibold leading-tight text-[#081B26] sm:text-4xl lg:text-[2.65rem]">
          {title}
        </h2>
        {description ? (
          <p className="mt-3 text-base leading-7 text-[#52626D]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className={`flex flex-wrap gap-3 ${isCentered ? 'justify-center' : 'shrink-0'}`}>
          {actions}
        </div>
      ) : null}
    </div>
  );
};

export const PublicPageHeader = ({
  eyebrow,
  title,
  description,
  actions = null,
  aside = null,
  coverImage = '',
  className = '',
}) => (
  <section className={`relative overflow-hidden ${coverImage ? 'bg-[#081B26]' : 'np-nuur-dark'} text-white ${className}`}>
    {coverImage ? (
      <>
        <img
          src={coverImage}
          alt={title || 'NuurPath'}
          className="absolute inset-0 h-full w-full object-cover object-[center_68%] opacity-70"
          loading="eager"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#081B26]/88 via-[#081B26]/60 to-[#081B26]/22"
          aria-hidden="true"
        />
      </>
    ) : null}

    <div className={`${CONTENT_WIDTH} relative z-10 py-12 sm:py-16`}>
      <div className={`grid gap-8 ${aside ? 'lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center' : ''}`}>
        <div>
          {eyebrow ? (
            <div className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#E9D9B3]">
              <span className="h-2 w-2 rounded-full bg-[#0B5D3B] ring-2 ring-[#6EE7B7]/40" aria-hidden="true" />
              <span>{eyebrow}</span>
            </div>
          ) : null}
          <h1 className="font-display mt-3 text-3xl font-semibold leading-[1.08] text-white sm:text-4xl lg:text-[3rem]">
            {title}
          </h1>
          {description ? (
            <p className="mt-3 max-w-2xl text-base leading-7 text-slate-200">
              {description}
            </p>
          ) : null}
          {actions ? (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {actions}
            </div>
          ) : null}
        </div>
        {aside ? (
          <div className="grid gap-3 self-start">
            {aside}
          </div>
        ) : null}
      </div>
    </div>
  </section>
);
