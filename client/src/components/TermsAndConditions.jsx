import React, { useEffect, useState } from 'react';
import axios from '../lib/api';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { PublicPageHeader, PublicPageShell } from './PublicPageShell.jsx';

const DEFAULT_SECTIONS = [
  {
    title: '1. Introduction',
    body: 'Welcome to NuurPath International Ltd. These Terms and Conditions govern your use of our website, your traveler account, and any Hajj, Umrah, holiday package, flight, consultation, visa, or passport inquiry submitted through NuurPath.',
  },
  {
    title: '2. Inquiries, Pricing & Confirmation',
    body: 'Submissions through the website are formal inquiries subject to availability, airline or hotel confirmation, and direct review by our team. Displayed prices are starting estimates and are confirmed in writing before any payment is requested. NuurPath does not collect automated card payments online.',
  },
  {
    title: '3. Communication & Follow-Up',
    body: 'By submitting an inquiry, you consent to NuurPath contacting you by phone, WhatsApp, or email to confirm travel dates, review documents, and coordinate next steps.',
  },
  {
    title: '4. Travel Documents & Visas',
    body: 'Travelers are responsible for ensuring passport validity (typically at least 6 months beyond travel) and accurate personal documentation. While NuurPath provides expert visa and passport guidance, final issuance rests with the respective embassy or government authority.',
  },
  {
    title: '5. Changes, Cancellations & Supplier Rules',
    body: 'Confirmed air tickets, hotels, ground transport, and pilgrimage permits are governed by the terms of the respective airlines, hotels, and official authorities. Any changes or cancellations depend on supplier rules at the time of request.',
  },
];

const TermsAndConditions = () => {
  const { siteConfig } = usePublicContent();
  const [customContent, setCustomContent] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Terms and Conditions | NuurPath International Ltd';

    axios.get('/content/terms')
      .then((res) => {
        if (res.data?.content) setCustomContent(res.data.content);
      })
      .catch(() => {});
  }, []);

  const legalEmail = siteConfig?.brand?.legalEmail || siteConfig?.brand?.email || 'info@nuurpath.com';

  return (
    <div className="bg-[#F7F8F6] text-[#0D1B24]">
      <PublicPageHeader
        eyebrow="Legal & Transparency"
        title="Terms and Conditions"
        description="Clear terms governing travel inquiries, confirmations, and documentation support with NuurPath International Ltd."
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
            Questions regarding these terms may be sent to{' '}
            <a href={`mailto:${legalEmail}`} className="font-semibold text-[#0B5694] hover:underline">
              {legalEmail}
            </a>.
          </div>
        </div>
      </PublicPageShell>
    </div>
  );
};

export default TermsAndConditions;
