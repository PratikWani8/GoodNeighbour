import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  MapPin,
  Clock,
  Languages,
  CheckCircle2,
  Info,
  SlidersHorizontal,
  ArrowUpRight,
} from 'lucide-react';
import { DEMO_HELP_REQUEST, VOLUNTEER_DEMO_MATCHES } from '../data/landingData';
import { Reveal, SectionHeader } from './MotionPrimitives';

type SortMode = 'ai' | 'distance';

export const AiMatchingSection: React.FC = () => {
  const [sortMode, setSortMode] = useState<SortMode>('ai');
  const [selectedId, setSelectedId] = useState<string>('priya');

  const orderedMatches =
    sortMode === 'ai'
      ? VOLUNTEER_DEMO_MATCHES
      : [
          VOLUNTEER_DEMO_MATCHES[1], // Daniel (~300 m)
          VOLUNTEER_DEMO_MATCHES[0], // Priya (~450 m)
          VOLUNTEER_DEMO_MATCHES[2], // Meera (~850 m)
        ];

  return (
    <section className="py-20 sm:py-28 bg-white border-y border-[#F0E5DE] relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-72 w-[700px] rounded-full bg-[#FF671A]/[0.05] blur-3xl"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
        <SectionHeader
          eyebrow="AI Matching Showcase"
          title={
            <>
              Not Just Nearby.{' '}
              <span className="text-[#FF671A]">The Right Neighbour.</span>
            </>
          }
          subtitle="Distance matters, but true compatibility depends on skills, timing, and language. Explore how GoodNeighbour ranks recommendations."
        />

        {/* Sample Help Request Card + Mode Toggle */}
        <Reveal className="mt-12 rounded-3xl border border-[#F0E5DE] bg-[#FFF9F5] p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF671A] px-3 py-1 text-xs font-bold text-white">
                  Sample Help Request
                </span>
                <span className="rounded-full bg-white border border-[#F0E5DE] px-3 py-1 text-xs font-medium text-[#252525]">
                  {DEMO_HELP_REQUEST.category}
                </span>
                <span className="rounded-full bg-[#FFF0E6] px-3 py-1 text-xs font-medium text-[#FF671A]">
                  Illustrative Demo Data
                </span>
              </div>

              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#171717] leading-snug">
                {DEMO_HELP_REQUEST.title}
              </h3>

              <p className="text-sm text-[#777777]">{DEMO_HELP_REQUEST.details}</p>

              <div className="flex items-center gap-2 text-xs font-medium text-[#252525]">
                <MapPin className="w-3.5 h-3.5 text-[#FF671A]" aria-hidden="true" />
                {DEMO_HELP_REQUEST.approximateArea}
              </div>
            </div>

            {/* Interactive Comparison Toggle */}
            <div className="shrink-0 rounded-2xl bg-white border border-[#F0E5DE] p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#777777] px-1">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF671A]" aria-hidden="true" />
                Compare Ranking Logic
              </div>
              <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Ranking comparison mode">
                <button
                  type="button"
                  onClick={() => {
                    setSortMode('ai');
                    setSelectedId('priya');
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    sortMode === 'ai'
                      ? 'bg-[#FF671A] text-white shadow-xs'
                      : 'bg-[#FFF9F5] text-[#252525] hover:bg-[#FFF0E6]'
                  }`}
                >
                  AI Multi-Factor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortMode('distance');
                    setSelectedId('daniel');
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    sortMode === 'distance'
                      ? 'bg-[#171717] text-white shadow-xs'
                      : 'bg-[#FFF9F5] text-[#252525] hover:bg-[#FFF0E6]'
                  }`}
                >
                  Distance Only
                </button>
              </div>
            </div>
          </div>
        </Reveal>

        {/* Three Fictional Volunteer Recommendation Cards */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {orderedMatches.map((volunteer, index) => {
            const isSelected = selectedId === volunteer.id;
            const isHighlightedTop = sortMode === 'ai' && volunteer.isTopRecommendation;

            return (
              <motion.div
                layout
                key={volunteer.id}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setSelectedId(volunteer.id)}
                className={`relative rounded-3xl border p-6 sm:p-7 transition-all cursor-pointer flex flex-col justify-between ${
                  isHighlightedTop || isSelected
                    ? 'border-[#FF671A] bg-white shadow-[0_22px_45px_-16px_rgba(255,103,26,0.22)]'
                    : 'border-[#F0E5DE] bg-[#FFF9F5]/65 hover:bg-white hover:border-[#FF671A]/40 hover:shadow-md'
                }`}
              >
                <div>
                  {/* Rank & Illustrative Score Header */}
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        isHighlightedTop
                          ? 'bg-[#FF671A] text-white'
                          : sortMode === 'distance' && index === 0
                            ? 'bg-[#171717] text-white'
                            : 'bg-[#FFF0E6] text-[#FF671A]'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      {sortMode === 'ai'
                        ? index === 0
                          ? '#1 AI Best Fit'
                          : `Rank #${index + 1}`
                        : index === 0
                          ? 'Closest Only (#1)'
                          : `Distance #${index + 1}`}
                    </span>

                    <div className="text-right">
                      <span className="font-display text-lg font-extrabold text-[#171717]">
                        {volunteer.matchScore}
                        <span className="text-xs font-semibold text-[#777777]">/100</span>
                      </span>
                      <span className="block text-[10px] font-medium text-[#777777]">
                        Demo fit index
                      </span>
                    </div>
                  </div>

                  {/* Volunteer Profile */}
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`h-13 w-13 rounded-2xl ${volunteer.avatarBg} text-white font-display font-bold text-base flex items-center justify-center shrink-0 shadow-xs`}
                      aria-hidden="true"
                    >
                      {volunteer.initials}
                    </div>
                    <div>
                      <h4 className="font-display text-lg font-bold text-[#171717]">
                        {volunteer.name}
                      </h4>
                      <p className="text-xs font-medium text-[#777777]">{volunteer.role}</p>
                    </div>
                  </div>

                  {/* Key Factors */}
                  <div className="mt-5 space-y-2.5 text-xs text-[#252525]">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#FF671A] shrink-0" aria-hidden="true" />
                      <span>
                        <strong>Distance:</strong> {volunteer.distance}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#FF671A] shrink-0" aria-hidden="true" />
                      <span>
                        <strong>Availability:</strong> {volunteer.availability}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Languages className="w-3.5 h-3.5 text-[#FF671A] shrink-0" aria-hidden="true" />
                      <span>
                        <strong>Languages:</strong> {volunteer.languages.join(', ')}
                      </span>
                    </div>
                  </div>

                  {/* Skills */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {volunteer.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg bg-[#FFF9F5] border border-[#F0E5DE] px-2.5 py-1 text-[11px] font-medium text-[#252525]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Match Explanation */}
                <div className="mt-5 pt-4 border-t border-[#F0E5DE] space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FF671A]">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Why Recommended
                  </div>
                  <p className="text-xs text-[#777777] leading-relaxed">
                    {volunteer.matchExplanation}
                  </p>
                  <div className="pt-1 flex items-center justify-between text-[11px] font-semibold text-[#171717]">
                    <span>{volunteer.factors.skillFit}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#FF671A]" aria-hidden="true" />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Clear Illustrative Disclaimer */}
        <Reveal delay={0.15} className="mt-7">
          <div className="flex items-start sm:items-center gap-3 rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] px-5 py-3.5 text-xs text-[#777777]">
            <Info className="w-4 h-4 text-[#FF671A] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <p>
              <strong className="text-[#252525]">Illustrative Demo Profiles:</strong> All volunteer names, schedules, and fit scores above are fictional examples created to explain multi-factor matching. A match score is a compatibility indicator never a probability or safety guarantee.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
