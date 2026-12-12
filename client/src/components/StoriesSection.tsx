import React from 'react';
import { COMMUNITY_STORIES } from '../data/landingData';
import { Reveal, SectionHeader } from './MotionPrimitives';
import { Sparkles } from 'lucide-react';

export const StoriesSection: React.FC = () => {
  return (
    <section id="community" className="py-20 sm:py-28 bg-[#FFF9F5]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Community Stories"
          title={
            <>
              Every Neighbour Has{' '}
              <span className="text-[#FF671A]">Something to Give.</span>
            </>
          }
          subtitle="Illustrative scenarios showing how small everyday skills, spare tools, and local organizing ripple across a neighbourhood."
        />

        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-7">
          {COMMUNITY_STORIES.map((story, idx) => (
            <Reveal
              key={story.id}
              delay={idx * 0.1}
              className="group flex flex-col overflow-hidden rounded-3xl border border-[#F0E5DE] bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#FF671A]/40 hover:shadow-[0_22px_42px_-16px_rgba(23,23,23,0.14)]"
            >
              {/* Editorial Illustration */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#FFF0E6]">
                <img
                  src={story.image}
                  alt={story.imageAlt}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur-xs px-3 py-1 text-[11px] font-bold text-[#171717] shadow-xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF671A]" aria-hidden="true" />
                  {story.participants}
                </span>
              </div>

              {/* Story Body */}
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF671A]">
                    {story.tag}
                  </span>
                  <h3 className="mt-2 font-display text-xl font-bold text-[#171717] leading-snug">
                    {story.title}
                  </h3>
                  <p className="mt-3 text-sm text-[#777777] leading-relaxed">
                    {story.summary}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#F0E5DE] flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-[#FF671A] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs font-semibold text-[#252525] leading-relaxed">
                    {story.outcome}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};
