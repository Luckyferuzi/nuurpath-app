import React, { useEffect, useState } from 'react';
import axios, { resolveBackendUrl } from '../lib/api';
import { PublicPageShell, PublicSectionHeading } from './PublicPageShell.jsx';

const MemoriesGallery = () => {
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('/reviews')
      .then((res) => setMemories(Array.isArray(res.data) ? res.data : []))
      .catch(() => setMemories([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading || memories.length === 0) {
    return null;
  }

  return (
    <PublicPageShell background="white" contentClassName="py-14 sm:py-16 lg:py-20">
      <PublicSectionHeading
        eyebrow="Traveler Voices"
        title="Reflections from past travelers"
        description="Approved testimonials and memories shared by pilgrims and holiday guests who traveled with NuurPath."
      />

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {memories.slice(0, 6).map((memory) => (
          <article
            key={memory.id}
            className="flex flex-col overflow-hidden rounded-2xl bg-[#F7F8F6]"
          >
            {(memory.videos?.length > 0 || memory.images?.length > 0) && (
              <div className="relative h-52 overflow-hidden bg-[#081B26]">
                {memory.videos?.length > 0 ? (
                  <video
                    src={resolveBackendUrl(memory.videos[0])}
                    className="h-full w-full object-cover"
                    controls
                    poster={memory.images?.[0] ? resolveBackendUrl(memory.images[0]) : ''}
                  />
                ) : (
                  <img
                    src={resolveBackendUrl(memory.images[0])}
                    alt={memory.package?.title || 'Travel Memory'}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            )}

            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#081B26] text-xs font-bold text-[#E9D9B3]">
                    {memory.user?.profilePicture ? (
                      <img src={resolveBackendUrl(memory.user.profilePicture)} alt={memory.name} className="h-full w-full object-cover" />
                    ) : (
                      (memory.name || 'T').charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-[#0D1B24]">{memory.name || 'Traveler'}</h4>
                    {memory.package?.title && (
                      <p className="text-xs text-[#0B5D3B]">{memory.package.title}</p>
                    )}
                  </div>
                </div>
                <span className="text-xs text-[#C49A3D]">{'★'.repeat(memory.rating || 5)}</span>
              </div>

              <p className="mt-4 flex-1 text-sm italic leading-6 text-[#52626D]">
                "{memory.comment}"
              </p>

              <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.14em] text-[#7A8791]">
                {new Date(memory.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            </div>
          </article>
        ))}
      </div>
    </PublicPageShell>
  );
};

export default MemoriesGallery;
