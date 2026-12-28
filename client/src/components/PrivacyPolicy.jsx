import React, { useEffect, useState } from 'react';
import axios from '../lib/api';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { PublicPageHeader, PublicPageShell } from './PublicPageShell.jsx';

const DEFAULT_SECTIONS = [
  {
    title: '1. Information We Collect',
    body: 'We collect the details you provide when creating an account or submitting a package, flight, consultation, visa, or passport inquiry—including your name, email, phone/WhatsApp number, travel dates, and any passport documents you choose to upload.',
  },
  {
    title: '2. How We Use Your Information',
    body: 'Your details are used solely to review your inquiry, coordinate travel and visa arrangements, communicate with you on phone, email, or WhatsApp, and share relevant updates when you subscribe.',
  },
  {
    title: '3. Document Protection & Confidentiality',
    body: 'Passport copies and private consultation notes (including Sisters in Nuur confidential inquiries) are restricted to authorized NuurPath staff and are never publicly exposed or sold.',
  },
  {
    title: '4. Sharing With Travel Partners',
    body: 'Relevant traveler details are shared with airlines, hotels, or official visa processors only when required to fulfill your confirmed arrangement.',
  },
  {
    title: '5. Your Rights & Preferences',
    body: 'You may update your profile details, unsubscribe from promotional emails at any time, or contact our team to request corrections to your stored records.',
  },
];

const PrivacyPolicy = () => {
  const { siteConfig } = usePublicContent();
  const [customContent, setCustomContent] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Privacy Policy | NuurPath International Ltd';

    axios.get('/content/privacy')
      .then((res) => {
        if (res.data?.content) setCustomContent(res.data.content);
      })
      .catch(() => {});
  }, []);

  const legalEmail = siteConfig?.brand?.legalEmail || siteConfig?.brand?.email || 'info@nuurpath.com';

  return (
    <div className="bg-[#F7F8F6] text-[#0D1B24]">
      <PublicPageHeader
        eyebrow="Legal & Confidentiality"
        title="Privacy Policy"
        description="How NuurPath International Ltd handles traveler inquiries, passport records, and personal communications."
      />

      <PublicPageShell background="stone" contentClassName="py-12">
        <div className="mx-auto max-w-4xl rounded-2xl bg-white p-7 shadow-[0_6px_28px_rgba(8,27,38,0.06)] sm:p-10">
          {customContent ? (
            <div className="whitespace-pre-line text-sm leading-7 text-[#52626D]">
              {customContent}
            </div>
          ) : (
            <div className="space-y-7">
              {DEFAULT_SECTIONS.map((section) => (
                <section key={section.title}>
                  <h2 className="font-display text-2xl font-semibold text-[#081B26]">{section.title}</h2>
                  <p className="mt-2 text-sm leading-7 text-[#52626D]">{section.body}</p>
                </section>
              ))}
            </div>
          )}

          <div className="mt-8 border-t border-[#E4E8E5] pt-5 text-sm text-[#52626D]">
            For privacy questions, contact{' '}
            <a href={`mailto:${legalEmail}`} className="font-semibold text-[#0B5694] hover:underline">
              {legalEmail}
            </a>.
          </div>
        </div>
      </PublicPageShell>
    </div>
  );
};

export default PrivacyPolicy;
