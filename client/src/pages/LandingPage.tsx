import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { HeroSection } from '../components/HeroSection';
import { ImpactStatsSection } from '../components/ImpactStatsSection';
import { ProblemSolutionSection } from '../components/ProblemSolutionSection';
import { HowItWorksSection } from '../components/HowItWorksSection';
import { FeaturesBentoSection } from '../components/FeaturesBentoSection';
import { AiMatchingSection } from '../components/AiMatchingSection';
import { StoriesSection } from '../components/StoriesSection';
import { FinalCtaSection } from '../components/FinalCtaSection';
import { Footer } from '../components/Footer';

export const LandingPage: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [location.hash]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F5] text-[#252525]">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <ImpactStatsSection />
        <ProblemSolutionSection />
        <HowItWorksSection />
        <FeaturesBentoSection />
        <AiMatchingSection />
        <StoriesSection />
        <FinalCtaSection />
      </main>
      <Footer />
    </div>
  );
};
