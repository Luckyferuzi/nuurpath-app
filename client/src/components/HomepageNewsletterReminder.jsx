import React, { useEffect, useState } from 'react';
import NewsletterForm from './NewsletterForm';
import {
  canShowNewsletterReminder,
  dismissNewsletterReminder,
} from '../lib/newsletterPreferences.js';

const REMINDER_DELAY_MS = 14000;

const HomepageNewsletterReminder = () => {
  const [isEligible, setIsEligible] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsEligible(canShowNewsletterReminder());
  }, []);

  useEffect(() => {
    if (!isEligible) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setIsVisible(true);
    }, REMINDER_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [isEligible]);

  const handleDismiss = () => {
    dismissNewsletterReminder();
    setIsEligible(false);
    setIsVisible(false);
  };

  const handleSuccess = () => {
    setIsEligible(false);
    setIsVisible(false);
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center sm:inset-x-auto sm:right-5 sm:w-[30rem] sm:justify-end">
      <section className="pointer-events-auto w-full overflow-hidden rounded-[1.75rem] border border-[#E4E8E5] bg-white shadow-[0_24px_54px_rgba(16,28,45,0.18)]">
        <div className="bg-[linear-gradient(135deg,_#F7F8F6_0%,_#f5f1e7_52%,_#efe7d6_100%)] px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.24em] text-[#9A7422]">Travel Updates</p>
              <h3 className="mt-2 text-xl font-black text-[#081B26]">Receive thoughtful updates from NuurPath</h3>
              <p className="mt-2 text-sm leading-6 text-[#52626D]">
                Subscribe for selected package highlights, travel guidance, and important notices. The reminder is here whenever you are ready and can be closed at any time.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              className="rounded-full border border-[#ded5c4] bg-white px-3 py-1.5 text-xs font-bold text-[#52626D] transition hover:text-[#081B26]"
              aria-label="Dismiss newsletter reminder"
            >
              Close
            </button>
          </div>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-6">
          <NewsletterForm variant="reminder" onSuccess={handleSuccess} />
          <div className="flex items-center justify-end border-t border-[#efe8d8] pt-4">
            <button
              type="button"
              onClick={handleDismiss}
              className="text-sm font-semibold text-[#52626D] transition hover:text-[#081B26]"
            >
              Maybe later
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomepageNewsletterReminder;
