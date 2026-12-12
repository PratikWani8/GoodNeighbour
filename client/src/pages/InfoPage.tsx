import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Lock, FileText } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

interface InfoPageProps {
  topic: 'privacy' | 'terms' | 'trust';
}

const CONTENT_MAP = {
  privacy: {
    icon: Lock,
    eyebrow: 'Privacy Policy',
    title: 'Your Location and Personal Details Stay Protected.',
    lead: 'GoodNeighbour is designed around hyperlocal privacy. Neighbours see only approximate neighbourhood areas on the public map—never your exact house number.',
    sections: [
      {
        heading: 'Approximate Location by Default',
        body: 'Help requests and lendable items appear within an approximate neighbourhood zone. Exact meeting spots or pickup details are shared only when both neighbours choose to coordinate.',
      },
      {
        heading: 'Minimal Data Collection',
        body: 'Profiles collect only what is helpful for thoughtful matching: preferred skills, general availability windows, spoken languages, and your chosen neighbourhood.',
      },
      {
        heading: 'User-Controlled Visibility',
        body: 'Pause volunteer visibility, edit your availability, or remove active requests at any time from your account preferences.',
      },
    ],
  },
  terms: {
    icon: FileText,
    eyebrow: 'Terms of Service',
    title: 'Community Guidelines & Responsible Participation.',
    lead: 'GoodNeighbour connects neighbours for everyday assistance, skill sharing, and resource lending built on mutual respect.',
    sections: [
      {
        heading: 'Respectful Conduct',
        body: 'All members agree to communicate kindly, honour commitments, return borrowed items in good condition, and respect personal boundaries.',
      },
      {
        heading: 'AI Recommendations Are Advisory',
        body: 'GoodNeighbour’s matching suggestions highlight skills, timing, distance, and language alignment to help you choose members always decide whom to connect with.',
      },
      {
        heading: 'Safety First',
        body: 'For first-time meetups or item handoffs, we recommend daylight hours, public neighbourhood spaces, or letting a household member know.',
      },
    ],
  },
  trust: {
    icon: ShieldCheck,
    eyebrow: 'Trust & Safety',
    title: 'Built for Safe, Transparent Neighbourhood Support.',
    lead: 'Technology should reinforce real-world community trust without compromising personal privacy or safety.',
    sections: [
      {
        heading: 'Clear Member Profiles & Reviews',
        body: 'Members build credibility over time through completed help requests, resource returns, and respectful peer appreciation.',
      },
      {
        heading: 'Report & Block Controls',
        body: 'Every thread and profile includes straightforward tools to flag concerning behaviour or pause contact immediately.',
      },
      {
        heading: 'Community-Led Standards',
        body: 'GoodNeighbour is built for everyday kindness—never spam, unsolicited promotion, or high-risk emergency replacement.',
      },
    ],
  },
};

export const InfoPage: React.FC<InfoPageProps> = ({ topic }) => {
  const data = CONTENT_MAP[topic];
  const Icon = data.icon;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [topic]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F5] text-[#252525]">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#252525] hover:text-[#FF671A] transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Home
        </Link>

        <div className="rounded-[28px] border border-[#F0E5DE] bg-white p-7 sm:p-12 shadow-xs">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF0E6] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#FF671A]">
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            {data.eyebrow}
          </div>

          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-[#171717] leading-tight">
            {data.title}
          </h1>

          <p className="mt-4 text-base sm:text-lg text-[#777777] leading-relaxed">
            {data.lead}
          </p>

          <div className="mt-10 space-y-6 border-t border-[#F0E5DE] pt-8">
            {data.sections.map((section) => (
              <div key={section.heading} className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#171717]">
                  {section.heading}
                </h2>
                <p className="text-sm sm:text-base text-[#777777] leading-relaxed">
                  {section.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};
