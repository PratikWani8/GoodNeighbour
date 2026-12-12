import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Users } from 'lucide-react';
import { Reveal } from './MotionPrimitives';

export const FinalCtaSection: React.FC = () => {
  return (
    <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#FFF9F5]">
      <div className="mx-auto max-w-7xl">
        <Reveal className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#FF671A] via-[#FF671A] to-[#E9560D] px-6 py-14 sm:px-14 sm:py-20 text-center text-white shadow-[0_28px_60px_-15px_rgba(255,103,26,0.45)]">
          {/* Abstract community-inspired concentric rings & pin motifs */}
          <svg
            aria-hidden="true"
            viewBox="0 0 900 420"
            fill="none"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
            preserveAspectRatio="xMidYMid slice"
          >
            <circle cx="140" cy="90" r="140" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="6 6" />
            <circle cx="140" cy="90" r="85" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="770" cy="340" r="170" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="8 8" />
            <circle cx="770" cy="340" r="105" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M140 90 Q 450 20 770 340" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="5 7" />
          </svg>

          <div className="relative mx-auto max-w-2xl space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              Ready to Connect Locally?
            </span>

            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
              Your Neighbourhood Needs You.
            </h2>

            <p className="text-base sm:text-lg text-white/90 leading-relaxed">
              Whether you need a helping hand or have one to offer, your next meaningful connection starts here.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/get-started"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#171717] px-7 py-4 text-base font-semibold text-white shadow-lg hover:bg-black hover:-translate-y-0.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Join GoodNeighbour
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <a
                href="#community"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-7 py-4 text-base font-semibold text-[#171717] shadow-sm hover:bg-[#FFF9F5] hover:-translate-y-0.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Explore Community
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
