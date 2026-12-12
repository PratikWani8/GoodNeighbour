import React from 'react';
import { ClipboardEdit, Sparkles, MessageSquareHeart, Award } from 'lucide-react';
import { HOW_IT_WORKS_STEPS } from '../data/landingData';
import { Reveal, SectionHeader } from './MotionPrimitives';

const STEP_ICONS = [ClipboardEdit, Sparkles, MessageSquareHeart, Award];

export const HowItWorksSection: React.FC = () => {
  return (
    <section
      id="how-it-works"
      className="py-20 sm:py-28 bg-white border-y border-[#F0E5DE] relative overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="How It Works"
          title={
            <>
              From a Local Need to{' '}
              <span className="text-[#FF671A]">Lasting Impact</span>
            </>
          }
          subtitle="Four thoughtful steps designed to make asking for help and offering support effortless, safe, and respectful."
        />

        {/* Horizontal Timeline */}
        <div className="relative mt-16">
          {/* Desktop horizontal connector line */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-11 left-[10%] right-[10%] h-[2px] bg-gradient-to-r from-[#FF671A]/20 via-[#FF671A] to-[#FF671A]/20"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
            {HOW_IT_WORKS_STEPS.map((step, index) => {
              const Icon = STEP_ICONS[index] ?? ClipboardEdit;
              return (
                <Reveal
                  key={step.stepNumber}
                  delay={index * 0.1}
                  className="group relative flex flex-col"
                >
                  {/* Step Node Circle */}
                  <div className="relative z-10 flex items-center justify-between lg:justify-center mb-5">
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#FFF9F5] border-2 border-[#F0E5DE] shadow-sm group-hover:border-[#FF671A] group-hover:bg-[#FFF0E6] transition-all duration-300">
                      <Icon
                        className="w-8 h-8 text-[#FF671A] transition-transform duration-300 group-hover:scale-110"
                        aria-hidden="true"
                      />
                    </div>
                    <span className="lg:hidden font-display text-3xl font-extrabold text-[#F0E5DE]">
                      {step.stepNumber}
                    </span>
                  </div>

                  {/* Step Card */}
                  <div className="flex-1 rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5]/70 p-6 transition-all duration-300 group-hover:bg-white group-hover:border-[#FF671A]/35 group-hover:shadow-[0_18px_36px_-14px_rgba(255,103,26,0.16)]">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center rounded-full bg-[#FFF0E6] px-2.5 py-0.5 text-xs font-bold text-[#FF671A]">
                        Step {step.stepNumber}
                      </span>
                      <span className="text-[11px] font-medium text-[#777777]">
                        {step.accentLabel}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-bold text-[#171717]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#252525]/85 leading-relaxed">
                      {step.description}
                    </p>
                    <p className="mt-4 pt-3.5 border-t border-[#F0E5DE] text-xs text-[#777777]">
                      {step.detail}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
