import React from 'react';
import {
  Sparkles,
  MapPin,
  PackageCheck,
  CalendarHeart,
  Languages,
  ShieldCheck,
  Wrench,
  BookOpen,
  Armchair,
  Trees,
} from 'lucide-react';
import { Reveal, SectionHeader } from './MotionPrimitives';

export const FeaturesBentoSection: React.FC = () => {
  return (
    <section id="features" className="py-20 sm:py-28 bg-[#FFF9F5] relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Core Platform Features"
          title={
            <>
              Everything a Caring Neighbourhood{' '}
              <span className="text-[#FF671A]">Needs in One Place</span>
            </>
          }
          subtitle="Designed around real-world local coordination from smart volunteer discovery to resource libraries and safe communication."
        />

        {/* Bento Grid */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-6 gap-5 sm:gap-6">
          {/* Card 1: AI-Powered Volunteer Matching (Wide: 4 cols) */}
          <Reveal className="md:col-span-4 group rounded-3xl border border-[#F0E5DE] bg-white p-7 sm:p-8 shadow-xs transition-all duration-300 hover:border-[#FF671A]/40 hover:shadow-[0_20px_42px_-16px_rgba(255,103,26,0.18)] flex flex-col justify-between overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
              <div className="space-y-3 max-w-md">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF671A] text-white shadow-sm shadow-[#FF671A]/25">
                  <Sparkles className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="font-display text-2xl font-bold text-[#171717]">
                  AI-Powered Volunteer Matching
                </h3>
                <p className="text-sm sm:text-base text-[#777777] leading-relaxed">
                  Find suitable volunteers based on skills, availability, distance, and language compatibility so the right neighbour answers the call.
                </p>
              </div>

              {/* Distinct Mini Visual */}
              <div className="lg:w-64 shrink-0 rounded-2xl bg-[#FFF9F5] border border-[#F0E5DE] p-4 space-y-2.5 group-hover:border-[#FF671A]/30 transition-colors">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF671A]">
                  Matching Signals
                </div>
                {[
                  { label: 'Skills & Experience', pct: 'w-[92%]' },
                  { label: 'Time Availability', pct: 'w-[86%]' },
                  { label: 'Language Fit', pct: 'w-[95%]' },
                  { label: 'Walking Distance', pct: 'w-[78%]' },
                ].map((bar) => (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-medium text-[#252525]">
                      <span>{bar.label}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#F0E5DE] overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-[#FF671A] ${bar.pct} transition-all duration-500`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          {/* Card 2: Hyperlocal Community Map (2 cols) */}
          <Reveal
            delay={0.08}
            className="md:col-span-2 group rounded-3xl border border-[#F0E5DE] bg-[#171717] text-white p-7 sm:p-8 transition-all duration-300 hover:border-[#FF671A] hover:shadow-[0_20px_42px_-16px_rgba(23,23,23,0.35)] flex flex-col justify-between relative overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -bottom-10 h-44 w-44 rounded-full bg-[#FF671A]/20 blur-2xl"
            />
            <div className="space-y-3 relative">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF671A]/15 border border-[#FF671A]/30 text-[#FF671A]">
                <MapPin className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Hyperlocal Community Map
              </h3>
              <p className="text-sm text-white/75 leading-relaxed">
                Discover nearby help requests, lendable resources, volunteers, and neighbourhood activities within a privacy-safe radius.
              </p>
            </div>

            <div className="relative mt-6 flex flex-wrap gap-2">
              {['Requests', 'Volunteers', 'Tools', 'Events'].map((chip) => (
                <span
                  key={chip}
                  className="rounded-full bg-white/10 border border-white/10 px-3 py-1 text-xs font-medium text-white/90"
                >
                  {chip}
                </span>
              ))}
            </div>
          </Reveal>

          {/* Card 3: Community Resource Sharing (3 cols) */}
          <Reveal
            delay={0.12}
            className="md:col-span-3 group rounded-3xl border border-[#F0E5DE] bg-white p-7 sm:p-8 shadow-xs transition-all duration-300 hover:border-[#FF671A]/40 hover:shadow-[0_20px_42px_-16px_rgba(255,103,26,0.16)] flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0E6] text-[#FF671A] group-hover:bg-[#FF671A] group-hover:text-white transition-colors">
                <PackageCheck className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#171717]">
                Community Resource Sharing
              </h3>
              <p className="text-sm text-[#777777] leading-relaxed">
                Give, lend, borrow, and exchange useful items such as books, tools, and furniture reducing waste while saving neighbours money.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-2.5">
              {[
                { icon: Wrench, name: 'Tools' },
                { icon: BookOpen, name: 'Books' },
                { icon: Armchair, name: 'Furniture' },
              ].map((item) => {
                const ItemIcon = item.icon;
                return (
                  <div
                    key={item.name}
                    className="rounded-2xl bg-[#FFF9F5] border border-[#F0E5DE] p-3 text-center group-hover:border-[#FF671A]/25 transition-colors"
                  >
                    <ItemIcon className="w-4 h-4 mx-auto text-[#FF671A]" aria-hidden="true" />
                    <span className="mt-1.5 block text-xs font-semibold text-[#252525]">
                      {item.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </Reveal>

          {/* Card 4: Community Events (3 cols) */}
          <Reveal
            delay={0.16}
            className="md:col-span-3 group rounded-3xl border border-[#F0E5DE] bg-[#FFF0E6]/65 p-7 sm:p-8 shadow-xs transition-all duration-300 hover:bg-white hover:border-[#FF671A]/40 hover:shadow-[0_20px_42px_-16px_rgba(255,103,26,0.16)] flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-[#F0E5DE] text-[#FF671A] group-hover:bg-[#FF671A] group-hover:text-white transition-colors">
                <CalendarHeart className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#171717]">
                Community Events
              </h3>
              <p className="text-sm text-[#777777] leading-relaxed">
                Discover and participate in cleanup drives, donation campaigns, skill-share workshops, and local initiatives around the corner.
              </p>
            </div>

            <div className="mt-6 rounded-2xl bg-white border border-[#F0E5DE] p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0E6] text-[#FF671A]">
                  <Trees className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#171717]">
                    Weekend Pocket Park Cleanup
                  </p>
                  <p className="text-[11px] text-[#777777]">
                    Sample event · Saturday 9:00 AM
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#FFF0E6] px-2.5 py-1 text-[10px] font-bold text-[#FF671A]">
                Local
              </span>
            </div>
          </Reveal>

          {/* Card 5: Multilingual AI Assistant (3 cols) */}
          <Reveal
            delay={0.2}
            className="md:col-span-3 group rounded-3xl border border-[#F0E5DE] bg-white p-7 sm:p-8 shadow-xs transition-all duration-300 hover:border-[#FF671A]/40 hover:shadow-[0_20px_42px_-16px_rgba(255,103,26,0.16)] flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0E6] text-[#FF671A] group-hover:bg-[#FF671A] group-hover:text-white transition-colors">
                <Languages className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#171717]">
                Multilingual AI Assistant
              </h3>
              <p className="text-sm text-[#777777] leading-relaxed">
                Make community assistance more accessible through natural-language interaction so language barriers never stop neighbours from connecting.
              </p>
            </div>

            <div className="mt-6 rounded-2xl bg-[#FFF9F5] border border-[#F0E5DE] p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#252525]">
                <span className="rounded-md bg-[#171717] px-2 py-0.5 text-[10px] font-bold text-white">
                  You
                </span>
                <span className="truncate italic">
                  “Need math tutoring in Hindi on Tuesday afternoon”
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#FF671A] font-medium">
                <span className="rounded-md bg-[#FF671A] px-2 py-0.5 text-[10px] font-bold text-white">
                  AI
                </span>
                <span>Drafts structured request &amp; matches bilingual volunteers</span>
              </div>
            </div>
          </Reveal>

          {/* Card 6: Trust and Safety (3 cols) */}
          <Reveal
            delay={0.24}
            className="md:col-span-3 group rounded-3xl border border-[#F0E5DE] bg-white p-7 sm:p-8 shadow-xs transition-all duration-300 hover:border-[#FF671A]/40 hover:shadow-[0_20px_42px_-16px_rgba(255,103,26,0.16)] flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0E6] text-[#FF671A] group-hover:bg-[#FF671A] group-hover:text-white transition-colors">
                <ShieldCheck className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#171717]">
                Trust and Safety
              </h3>
              <p className="text-sm text-[#777777] leading-relaxed">
                Support responsible community interactions through clear member profiles, peer reviews, easy reporting, and granular privacy controls.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {[
                'Approximate Location Only',
                'Member Profiles',
                'Community Reviews',
                'Report & Block Controls',
              ].map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF9F5] border border-[#F0E5DE] px-3 py-1.5 text-xs font-medium text-[#252525]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF671A]" aria-hidden="true" />
                  {badge}
                </span>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
