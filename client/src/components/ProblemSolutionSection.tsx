import React from 'react';
import {
  SearchX,
  PackageOpen,
  Unplug,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  MapPin,
  Users,
} from 'lucide-react';
import { PROBLEM_POINTS } from '../data/landingData';
import { Reveal, SectionHeader } from './MotionPrimitives';

const PROBLEM_ICONS = [SearchX, PackageOpen, Unplug];

export const ProblemSolutionSection: React.FC = () => {
  return (
    <section id="about" className="py-20 sm:py-28 bg-[#FFF9F5] relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="The Neighbourhood Gap"
          title={
            <>
              Small Acts. <span className="text-[#FF671A]">Big Community Impact.</span>
            </>
          }
          subtitle="People often need everyday assistance, while helpful neighbours nearby may be completely unaware of those needs."
        />

        {/* Before & After Comparison Layout */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* BEFORE: Three Problem Cards */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
            <Reveal className="flex items-center gap-2.5">
              <span className="inline-flex items-center rounded-lg bg-[#171717] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                Before GoodNeighbour
              </span>
              <span className="text-sm text-[#777777]">
                Goodwill exists, but stays invisible
              </span>
            </Reveal>

            <div className="grid grid-cols-1 gap-4">
              {PROBLEM_POINTS.map((point, index) => {
                const Icon = PROBLEM_ICONS[index] ?? SearchX;
                return (
                  <Reveal
                    key={point.id}
                    delay={index * 0.08}
                    className="group rounded-2xl border border-[#F0E5DE] bg-white p-6 transition-all duration-300 hover:border-[#FF671A]/35 hover:shadow-[0_14px_30px_-14px_rgba(23,23,23,0.12)]"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0E6] text-[#FF671A] group-hover:bg-[#FF671A] group-hover:text-white transition-colors">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-display text-lg font-bold text-[#171717]">
                          {point.title}
                        </h3>
                        <p className="text-sm text-[#777777] leading-relaxed">
                          {point.description}
                        </p>
                        <p className="pt-1 text-xs font-medium text-[#252525]/80 italic">
                          Example: {point.scenario}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>

          {/* AFTER: GoodNeighbour Solution Card */}
          <Reveal delay={0.18} className="lg:col-span-5 flex flex-col">
            <div className="flex items-center gap-2.5 mb-5">
              <span className="inline-flex items-center rounded-lg bg-[#FF671A] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                With GoodNeighbour
              </span>
              <span className="text-sm text-[#777777]">
                Connected, trusted, hyperlocal
              </span>
            </div>

            <div className="relative flex-1 rounded-[28px] bg-[#171717] text-white p-7 sm:p-9 overflow-hidden flex flex-col justify-between shadow-[0_24px_50px_-15px_rgba(23,23,23,0.28)]">
              {/* Subtle warm corner accent */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[#FF671A]/20 blur-3xl"
              />

              <div className="relative space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#FF671A]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  The Solution
                </div>

                <h3 className="font-display text-2xl sm:text-3xl font-bold leading-snug text-white">
                  One platform to discover help, connect people, and create stronger neighbourhoods.
                </h3>

                <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                  Instead of scattered chats and missed opportunities, GoodNeighbour organizes local needs, skills, and lendable items into one calm, intelligent community hub.
                </p>

                {/* Mini visual transformation pillars */}
                <div className="space-y-3 pt-2">
                  {[
                    {
                      icon: MapPin,
                      text: 'Hyperlocal requests visible within your safe neighbourhood radius',
                    },
                    {
                      icon: Users,
                      text: 'Skill, language & schedule-aware AI volunteer recommendations',
                    },
                    {
                      icon: CheckCircle2,
                      text: 'Shared tool libraries & local events that build lasting trust',
                    },
                  ].map((item, idx) => {
                    const ItemIcon = item.icon;
                    return (
                      <div
                        key={idx}
                        className="flex items-start gap-3 rounded-2xl bg-white/[0.06] border border-white/10 p-3.5"
                      >
                        <ItemIcon className="w-4 h-4 text-[#FF671A] shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="text-sm text-white/90 leading-snug">{item.text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="relative pt-8 mt-6 border-t border-white/10 flex items-center justify-between">
                <span className="text-xs font-medium text-white/60">
                  Kindness made easy to coordinate
                </span>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF671A] hover:text-white transition-colors"
                >
                  See the 4 steps
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
