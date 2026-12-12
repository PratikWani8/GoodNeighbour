import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  HeartHandshake,
  MapPin,
  Sparkles,
  Wrench,
  Clock,
  Languages,
  CheckCircle2,
} from 'lucide-react';

type ActiveNode = 'volunteer' | 'request' | 'resource';

export const HeroSection: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const [activeNode, setActiveNode] = useState<ActiveNode>('volunteer');

  const scrollToHowItWorks = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const el = document.getElementById('how-it-works');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden pt-8 pb-16 sm:pt-12 sm:pb-24 lg:pt-16 lg:pb-28"
    >
      {/* Subtle warm radial glow behind the visual */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-[520px] w-[520px] rounded-full bg-[#FF671A]/[0.07] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[-10%] h-[360px] w-[360px] rounded-full bg-[#FFF0E6] blur-3xl"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Content */}
          <div className="lg:col-span-6 space-y-7">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF0E6] border border-[#FF671A]/25 px-4 py-1.5 text-xs font-bold tracking-wider uppercase text-[#FF671A]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                AI-POWERED COMMUNITY NETWORK
              </span>
            </motion.div>

            <motion.h1
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-[#171717] leading-[1.08]"
            >
              Good Neighbours Make{' '}
              <span className="relative inline-block text-[#FF671A]">
                Stronger Communities.
                <svg
                  aria-hidden="true"
                  viewBox="0 0 320 14"
                  fill="none"
                  className="absolute -bottom-1.5 left-0 w-full h-3 text-[#FF671A]/30"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M3 10.5C75 3.5 205 2.5 317 9.5"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </motion.h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-xl text-lg sm:text-xl text-[#777777] leading-relaxed"
            >
              Find nearby help, share what you have, and make a difference in your
              neighbourhood. Because a little help can create a big impact.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1"
            >
              <Link
                to="/get-started?intent=help"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF671A] px-7 py-4 text-base font-semibold text-white shadow-lg shadow-[#FF671A]/25 hover:bg-[#E9560D] hover:-translate-y-0.5 active:translate-y-0 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF671A] focus-visible:ring-offset-2"
              >
                Find Community Help
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                onClick={scrollToHowItWorks}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#F0E5DE] bg-white px-7 py-4 text-base font-semibold text-[#252525] shadow-sm hover:border-[#FF671A]/40 hover:bg-[#FFF0E6]/50 hover:text-[#171717] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF671A]"
              >
                <Compass className="w-4 h-4 text-[#FF671A]" aria-hidden="true" />
                Explore How It Works
              </a>
            </motion.div>

            {/* Trust Indicator */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.34 }}
              className="flex flex-wrap items-center gap-3 pt-2 text-sm text-[#777777]"
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-white border border-[#F0E5DE] px-3.5 py-1.5 shadow-xs">
                <HeartHandshake className="w-4 h-4 text-[#FF671A]" aria-hidden="true" />
                <span className="font-medium text-[#252525]">
                  Built for people. Powered by community.
                </span>
              </span>
              <span className="text-xs text-[#777777]">
                Privacy-first approximate locations · Interactive concept preview
              </span>
            </motion.div>
          </div>

          {/* Right Visual: Custom Interactive Neighbourhood Composition */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 relative"
          >
            <div className="relative mx-auto max-w-[560px] rounded-[28px] border border-[#F0E5DE] bg-white p-4 sm:p-6 shadow-[0_24px_60px_-15px_rgba(23,23,23,0.1)]">
              {/* Top Mini Header of Interactive Neighbourhood Canvas */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#F0E5DE]">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#FF671A]" />
                  <span className="text-xs font-semibold tracking-wide uppercase text-[#252525]">
                    Oakridge Block · Live Concept Map
                  </span>
                </div>
                <span className="rounded-full bg-[#FFF0E6] px-2.5 py-1 text-[11px] font-semibold text-[#FF671A]">
                  Interactive Preview
                </span>
              </div>

              {/* Neighbourhood Map Canvas with SVG Streets, Pins, and Connecting Lines */}
              <div className="relative h-[430px] sm:h-[460px] rounded-2xl bg-[#FFF9F5] border border-[#F0E5DE] overflow-hidden">
                {/* Custom SVG Neighbourhood Streets & Connecting Lines */}
                <svg
                  viewBox="0 0 520 460"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="absolute inset-0 w-full h-full"
                  aria-hidden="true"
                >
                  {/* Soft neighbourhood park zones */}
                  <rect x="28" y="34" width="135" height="96" rx="18" fill="#FFF0E6" fillOpacity="0.65" />
                  <rect x="335" y="295" width="150" height="125" rx="22" fill="#FFF0E6" fillOpacity="0.55" />
                  <circle cx="260" cy="230" r="145" stroke="#F0E5DE" strokeWidth="1.2" strokeDasharray="5 5" />
                  <circle cx="260" cy="230" r="84" stroke="#FF671A" strokeOpacity="0.18" strokeWidth="1.2" />

                  {/* Stylised streets */}
                  <path d="M0 155 C 140 135, 310 185, 520 140" stroke="#F0E5DE" strokeWidth="10" strokeLinecap="round" />
                  <path d="M0 325 C 190 295, 340 335, 520 295" stroke="#F0E5DE" strokeWidth="8" strokeLinecap="round" />
                  <path d="M165 0 C 185 150, 150 310, 195 460" stroke="#F0E5DE" strokeWidth="9" strokeLinecap="round" />
                  <path d="M365 0 C 345 140, 385 300, 345 460" stroke="#F0E5DE" strokeWidth="8" strokeLinecap="round" />

                  {/* Connecting Lines Between Neighbour Nodes */}
                  <motion.path
                    d="M148 118 Q 250 155 270 225"
                    stroke="#FF671A"
                    strokeWidth={activeNode === 'request' ? 3 : 2}
                    strokeOpacity={activeNode === 'request' ? 0.95 : 0.45}
                    strokeDasharray="6 6"
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { strokeDashoffset: [0, -24] }
                    }
                    transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
                  />
                  <motion.path
                    d="M388 128 Q 330 190 270 225"
                    stroke="#FF671A"
                    strokeWidth={activeNode === 'volunteer' ? 3 : 2}
                    strokeOpacity={activeNode === 'volunteer' ? 0.95 : 0.55}
                    strokeDasharray="6 6"
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { strokeDashoffset: [0, -24] }
                    }
                    transition={{ repeat: Infinity, duration: 2.4, ease: 'linear' }}
                  />
                  <motion.path
                    d="M270 225 Q 245 310 342 352"
                    stroke="#171717"
                    strokeWidth={activeNode === 'resource' ? 2.6 : 1.6}
                    strokeOpacity={activeNode === 'resource' ? 0.85 : 0.3}
                    strokeDasharray="5 5"
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { strokeDashoffset: [0, -20] }
                    }
                    transition={{ repeat: Infinity, duration: 2.8, ease: 'linear' }}
                  />

                  {/* Centre Community Hub Pin */}
                  <circle cx="270" cy="225" r="18" fill="#FF671A" fillOpacity="0.14" />
                  <circle cx="270" cy="225" r="8" fill="#FF671A" />
                  <circle cx="270" cy="225" r="3" fill="#FFFFFF" />

                  {/* Node Pins */}
                  <circle cx="148" cy="118" r="7" fill="#171717" />
                  <circle cx="148" cy="118" r="2.5" fill="#FFFFFF" />

                  <circle cx="388" cy="128" r="7" fill="#FF671A" />
                  <circle cx="388" cy="128" r="2.5" fill="#FFFFFF" />

                  <circle cx="342" cy="352" r="7" fill="#171717" />
                  <circle cx="342" cy="352" r="2.5" fill="#FFFFFF" />
                </svg>

                {/* Neighbours Helping Illustration Badge (Center-Left) */}
                <motion.div
                  animate={
                    prefersReducedMotion ? undefined : { y: [0, -5, 0] }
                  }
                  transition={{ repeat: Infinity, duration: 4.6, ease: 'easeInOut' }}
                  className="hidden sm:flex absolute left-4 top-[178px] items-center gap-2.5 rounded-2xl bg-white/95 backdrop-blur-xs border border-[#F0E5DE] px-3.5 py-2.5 shadow-md"
                >
                  <div className="flex -space-x-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FF671A] text-xs font-bold text-white ring-2 ring-white">
                      AN
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#171717] text-xs font-bold text-white ring-2 ring-white">
                      PN
                    </span>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#171717] leading-tight">
                      Connected Neighbours
                    </p>
                    <p className="text-[10px] text-[#777777]">
                      2 streets apart · Same language
                    </p>
                  </div>
                </motion.div>

                {/* Card 1: Assistance Request Card (Top Left) */}
                <motion.button
                  type="button"
                  onClick={() => setActiveNode('request')}
                  onMouseEnter={() => setActiveNode('request')}
                  animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
                  transition={{ repeat: Infinity, duration: 5.2, ease: 'easeInOut' }}
                  className={`text-left absolute left-3 sm:left-4 top-3 sm:top-4 w-[215px] sm:w-[235px] rounded-2xl bg-white p-3.5 border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF671A] ${
                    activeNode === 'request'
                      ? 'border-[#FF671A] shadow-[0_12px_30px_-8px_rgba(255,103,26,0.25)] scale-[1.02]'
                      : 'border-[#F0E5DE] shadow-md hover:border-[#FF671A]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0E6] px-2 py-0.5 text-[10px] font-bold text-[#FF671A]">
                      <MapPin className="w-3 h-3" aria-hidden="true" />
                      Help Request
                    </span>
                    <span className="text-[10px] font-medium text-[#777777]">~350 m</span>
                  </div>
                  <p className="text-xs font-bold text-[#171717] leading-snug">
                    Grade 7 Algebra homework support needed
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-[10px] text-[#777777]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#FF671A]" aria-hidden="true" />
                      4–6 PM
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Languages className="w-3 h-3 text-[#FF671A]" aria-hidden="true" />
                      EN / HI
                    </span>
                  </div>
                </motion.button>

                {/* Card 2: Volunteer Profile Card (Top Right / Mid Right) */}
                <motion.button
                  type="button"
                  onClick={() => setActiveNode('volunteer')}
                  onMouseEnter={() => setActiveNode('volunteer')}
                  animate={prefersReducedMotion ? undefined : { y: [0, 6, 0] }}
                  transition={{ repeat: Infinity, duration: 4.8, ease: 'easeInOut' }}
                  className={`text-left absolute right-3 sm:right-4 top-28 sm:top-20 w-[225px] sm:w-[248px] rounded-2xl bg-white p-3.5 border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF671A] ${
                    activeNode === 'volunteer'
                      ? 'border-[#FF671A] shadow-[0_12px_30px_-8px_rgba(255,103,26,0.28)] scale-[1.02]'
                      : 'border-[#F0E5DE] shadow-md hover:border-[#FF671A]/50'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-[#FF671A] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                      PN
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-[#171717] truncate">
                          Priya Nair
                        </p>
                        <span className="rounded-full bg-[#FFF0E6] px-2 py-0.5 text-[10px] font-bold text-[#FF671A]">
                          Demo Match
                        </span>
                      </div>
                      <p className="text-[11px] text-[#777777] truncate">
                        Volunteer Math Tutor · 450 m
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <span className="rounded-md bg-[#FFF9F5] border border-[#F0E5DE] px-2 py-0.5 text-[10px] font-medium text-[#252525]">
                      Algebra
                    </span>
                    <span className="rounded-md bg-[#FFF9F5] border border-[#F0E5DE] px-2 py-0.5 text-[10px] font-medium text-[#252525]">
                      English &amp; Hindi
                    </span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-[#F0E5DE] flex items-center gap-1.5 text-[10px] font-semibold text-[#171717]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#FF671A]" aria-hidden="true" />
                    Available today 4:00 – 6:30 PM
                  </div>
                </motion.button>

                {/* Card 3: Resource Sharing Card (Bottom) */}
                <motion.button
                  type="button"
                  onClick={() => setActiveNode('resource')}
                  onMouseEnter={() => setActiveNode('resource')}
                  animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 5.6, ease: 'easeInOut' }}
                  className={`text-left absolute left-3 sm:left-6 bottom-3 sm:bottom-4 right-3 sm:right-auto sm:w-[275px] rounded-2xl bg-[#171717] text-white p-3.5 border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF671A] ${
                    activeNode === 'resource'
                      ? 'border-[#FF671A] shadow-[0_14px_34px_-8px_rgba(23,23,23,0.45)] scale-[1.02]'
                      : 'border-[#171717] shadow-lg hover:border-[#FF671A]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#FF671A]">
                      <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                      Resource Sharing
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/80">
                      Borrow · Free
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-white">
                    Cordless Drill &amp; Home Repair Kit
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/70">
                    Shared by Marcus · 2 blocks away · Pickup this weekend
                  </p>
                </motion.button>
              </div>

              {/* Caption below interactive map */}
              <div className="mt-3.5 flex items-center justify-between text-xs text-[#777777]">
                <span>Hover or tap cards to trace neighbour connections</span>
                <span className="font-medium text-[#252525]">Sample neighbourhood view</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
