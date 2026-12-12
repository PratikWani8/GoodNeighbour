import React from 'react';
import { Info } from 'lucide-react';
import { IMPACT_STATS } from '../data/landingData';
import { AnimatedCounter, Reveal } from './MotionPrimitives';

export const ImpactStatsSection: React.FC = () => {
  return (
    <section
      aria-label="Community Impact Preview Metrics"
      className="relative py-10 sm:py-14 border-y border-[#F0E5DE] bg-white"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Transparent Demo Label */}
        <Reveal className="flex flex-wrap items-center justify-between gap-3 mb-7">
          <p className="text-xs font-bold uppercase tracking-wider text-[#777777]">
            Community Growth Benchmarks
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0E6] border border-[#FF671A]/20 px-3 py-1 text-xs font-medium text-[#252525]">
            <Info className="w-3.5 h-3.5 text-[#FF671A]" aria-hidden="true" />
            Sample / Demo Placeholders - live figures connect once communities onboard
          </span>
        </Reveal>

        {/* Horizontal 4-Column Stat Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {IMPACT_STATS.map((stat, idx) => (
            <Reveal
              key={stat.id}
              delay={idx * 0.08}
              className="group relative rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] p-6 transition-all duration-300 hover:border-[#FF671A]/40 hover:bg-white hover:shadow-[0_14px_32px_-12px_rgba(255,103,26,0.16)]"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FF671A]">
                  Demo Goal
                </span>
                <span className="h-2 w-2 rounded-full bg-[#FF671A]/40 group-hover:bg-[#FF671A] transition-colors" />
              </div>
              <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#171717]">
                <AnimatedCounter value={stat.sampleValue} suffix={stat.suffix} />
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#252525]">
                {stat.label}
              </p>
              <p className="mt-1 text-xs text-[#777777]">{stat.note}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};
