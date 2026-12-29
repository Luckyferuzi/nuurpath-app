import React, { useState } from 'react';
import axios from '../lib/api';
import { markNewsletterSubscribed } from '../lib/newsletterPreferences.js';

const NewsletterForm = ({ variant = 'footer', onSuccess = null }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const isPanelVariant = variant === 'panel';
  const isReminderVariant = variant === 'reminder';

  const handleSubscribe = async (event) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail) {
      return;
    }

    setStatus('loading');
    setMessage('');

    try {
      const response = await axios.post('/newsletter/subscribe', {
        name: trimmedName,
        email: trimmedEmail,
      });
      setStatus('success');
      setMessage(response.data?.message || 'Subscribed successfully!');
      markNewsletterSubscribed();
      if (typeof onSuccess === 'function') {
        onSuccess({
          name: trimmedName,
          email: trimmedEmail,
        });
      }
      setName('');
      setEmail('');
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.message || err.response?.data?.msg || 'Failed to subscribe.');
    }
  };

  if (isPanelVariant) {
    return (
      <form onSubmit={handleSubscribe} className="space-y-3">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="newsletter-panel-name" className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52626D]">
              Your name
            </label>
            <input
              id="newsletter-panel-name"
              type="text"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Amina Hassan"
              className="w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 text-sm text-[#081B26] placeholder:text-[#7A8791] shadow-[0_1px_2px_rgba(8,27,38,0.03)] outline-none transition focus:border-[#0B5D3B] focus:ring-2 focus:ring-[#0B5D3B]/15"
            />
          </div>
          <div>
            <label htmlFor="newsletter-panel-email" className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52626D]">
              Email address
            </label>
            <input
              id="newsletter-panel-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 text-sm text-[#081B26] placeholder:text-[#7A8791] shadow-[0_1px_2px_rgba(8,27,38,0.03)] outline-none transition focus:border-[#0B5D3B] focus:ring-2 focus:ring-[#0B5D3B]/15"
            />
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="submit"
            disabled={status === 'loading'}
            className="inline-flex w-full shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#081B26] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#0B5D3B] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
          >
            {status === 'loading' ? 'Joining...' : 'Join Seasonal List'}
          </button>
          <p className="text-[11px] leading-4 text-[#64747F]">
            Occasional seasonal notices only. Unsubscribe anytime.
          </p>
        </div>
        {message && (
          <p className={`rounded-lg px-3 py-1.5 text-xs font-medium ${status === 'success' ? 'bg-emerald-50 text-[#0B5D3B]' : 'bg-red-50 text-red-700'}`}>
            {message}
          </p>
        )}
      </form>
    );
  }

  if (isReminderVariant) {
    return (
      <form onSubmit={handleSubscribe} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            className="w-full rounded-2xl border border-[#ddd3bf] bg-white px-4 py-3 text-sm text-[#081B26] outline-none transition focus:border-[#9A7422]"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email address"
            className="w-full rounded-2xl border border-[#ddd3bf] bg-white px-4 py-3 text-sm text-[#081B26] outline-none transition focus:border-[#9A7422]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={status === 'loading'}
            className="rounded-full bg-[#081B26] px-5 py-3 text-sm font-black uppercase tracking-[0.16em] text-white transition hover:bg-[#0D2B3E] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {status === 'loading' ? 'Joining...' : 'Join Newsletter'}
          </button>
          <p className="text-xs leading-6 text-[#6b7280]">
            Occasional updates only. Your details help us keep the message personal and respectful.
          </p>
        </div>
        {message ? (
          <p className={`text-sm ${status === 'success' ? 'text-green-700' : 'text-red-600'}`}>
            {message}
          </p>
        ) : null}
      </form>
    );
  }

  return (
    <form onSubmit={handleSubscribe} className="flex flex-col gap-2">
      <input
        type="text"
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Your name"
        className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white outline-none transition-colors placeholder:text-gray-400 focus:border-[#C49A3D]"
      />
      <div className="flex">
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email address"
          className="w-full rounded-l-xl border border-white/10 bg-white/5 p-3 text-xs text-white outline-none transition-colors focus:border-[#C49A3D]"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="rounded-r-xl bg-[#C49A3D] px-4 text-[10px] font-bold uppercase text-[#081B26] transition-colors hover:bg-white disabled:opacity-70"
        >
          {status === 'loading' ? '...' : 'Join'}
        </button>
      </div>
      <p className="text-[10px] text-gray-400">
        Simple updates only. We now keep your name with your email for cleaner future greetings.
      </p>
      {message && (
        <p className={`text-[10px] ${status === 'success' ? 'text-green-400' : 'text-red-400'}`}>
          {message}
        </p>
      )}
    </form>
  );
};

export default NewsletterForm;
