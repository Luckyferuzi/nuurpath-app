import React from 'react';
import { StaffInfoPill } from '../staff/WorkspacePrimitives.jsx';

const NewsletterCampaignPreview = ({
  previewData,
  previewLoading,
  previewError,
  selectedRecipientLabel,
  isReady,
}) => {
  return (
    <section className="rounded-[1.75rem] border border-[#E4E8E5] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#081B26]">Live Preview</h2>
          <p className="mt-2 text-sm leading-6 text-[#52626D]">
            This preview updates as the admin writes the subject and message.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {previewData?.messageTypeLabel ? <StaffInfoPill tone="info">{previewData.messageTypeLabel}</StaffInfoPill> : null}
          {previewData?.audienceLabel ? <StaffInfoPill tone="warm">{previewData.audienceLabel}</StaffInfoPill> : null}
        </div>
      </div>

      <div className="mt-5 rounded-[1.5rem] border border-[#ece4d2] bg-[#F7F8F6] px-4 py-4">
        <div className="text-xs font-black uppercase tracking-[0.18em] text-[#9A7422]">Preview Recipient</div>
        <div className="mt-2 text-sm text-[#081B26]">{selectedRecipientLabel}</div>
      </div>

      {!isReady ? (
        <div className="mt-5 rounded-[1.5rem] border border-dashed border-[#DCE2DE] bg-[#F7F8F6] p-8 text-center text-sm leading-6 text-[#52626D]">
          Add the subject and message to see the live preview.
        </div>
      ) : previewError ? (
        <div className="mt-5 rounded-[1.5rem] border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {previewError}
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-[#E4E8E5] bg-[#f5f1e7]">
          <div className="border-b border-[#ece4d2] bg-white px-5 py-4">
            <div className="text-xs font-black uppercase tracking-[0.18em] text-[#9A7422]">Subject</div>
            <div className="mt-2 text-sm font-semibold text-[#081B26]">
              {previewLoading ? 'Refreshing preview...' : previewData?.subject || 'Preview unavailable'}
            </div>
          </div>
          <div className="bg-[#f5f1e7] p-3 sm:p-4">
            <div
              className={`rounded-[1.5rem] bg-white shadow-[0_16px_36px_rgba(16,28,45,0.06)] transition-opacity ${
                previewLoading ? 'opacity-70' : 'opacity-100'
              }`}
              dangerouslySetInnerHTML={{ __html: previewData?.html || '' }}
            />
          </div>
        </div>
      )}

      {isReady && !previewError && previewData?.preferencesUrl && (
        <div className="mt-5 rounded-[1.5rem] border border-[#ece4d2] bg-[#F7F8F6] px-4 py-4">
          <div className="text-xs font-black uppercase tracking-[0.18em] text-[#9A7422]">Trust Footer</div>
          <p className="mt-2 text-sm leading-6 text-[#52626D]">
            Recipients will see a calm trust note and a direct link to manage their email preference.
          </p>
          <p className="mt-2 break-all text-xs leading-6 text-[#081B26]">{previewData.preferencesUrl}</p>
        </div>
      )}
    </section>
  );
};

export default NewsletterCampaignPreview;
