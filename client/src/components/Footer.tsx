import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Globe, Share2, MessageCircle } from 'lucide-react';
import { Logo } from './Logo';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#171717] text-white border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <Link to="/" aria-label="GoodNeighbour Home" className="inline-block">
              <Logo size="md" darkText={false} />
            </Link>
            <p className="text-sm font-medium text-[#FF671A]">
              Stronger Neighbourhoods. Smarter Communities.
            </p>
            <p className="text-sm text-white/65 leading-relaxed max-w-sm">
              Bringing neighbours together through technology, kindness, and community-powered support.
            </p>
            <div className="flex items-center gap-3 pt-2">
              {[
                { label: 'Community Portal', icon: Globe, href: '#home' },
                { label: 'Share GoodNeighbour', icon: Share2, href: '#community' },
                { label: 'Community Updates', icon: MessageCircle, href: '#features' },
                { label: 'Email Contact', icon: Mail, href: 'mailto:hello@goodneighbour.community' },
              ].map((social) => {
                const SocialIcon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    aria-label={social.label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/80 hover:bg-[#FF671A] hover:text-white transition-colors"
                  >
                    <SocialIcon className="w-4 h-4" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Link Columns */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white/90 mb-4">
                Product
              </h3>
              <ul className="space-y-2.5 text-sm text-white/65">
                <li>
                  <a href="/#how-it-works" className="hover:text-[#FF671A] transition-colors">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="/#features" className="hover:text-[#FF671A] transition-colors">
                    AI Volunteer Matching
                  </a>
                </li>
                <li>
                  <a href="/#features" className="hover:text-[#FF671A] transition-colors">
                    Community Map
                  </a>
                </li>
                <li>
                  <a href="/#features" className="hover:text-[#FF671A] transition-colors">
                    Resource Sharing
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white/90 mb-4">
                Community
              </h3>
              <ul className="space-y-2.5 text-sm text-white/65">
                <li>
                  <a href="/#community" className="hover:text-[#FF671A] transition-colors">
                    Community Stories
                  </a>
                </li>
                <li>
                  <a href="/#about" className="hover:text-[#FF671A] transition-colors">
                    Our Mission
                  </a>
                </li>
                <li>
                  <Link to="/get-started?intent=volunteer" className="hover:text-[#FF671A] transition-colors">
                    Become a Volunteer
                  </Link>
                </li>
                <li>
                  <Link to="/get-started?intent=help" className="hover:text-[#FF671A] transition-colors">
                    Ask for Help
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white/90 mb-4">
                Resources
              </h3>
              <ul className="space-y-2.5 text-sm text-white/65">
                <li>
                  <Link to="/trust-and-safety" className="hover:text-[#FF671A] transition-colors">
                    Safety Guidelines
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-[#FF671A] transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-[#FF671A] transition-colors">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white/90 mb-4">
                Contact
              </h3>
              <ul className="space-y-2.5 text-sm text-white/65">
                <li>
                  <a
                    href="mailto:hello@goodneighbour.community"
                    className="hover:text-[#FF671A] transition-colors break-all"
                  >
                    hello@goodneighbour.community
                  </a>
                </li>
                <li className="text-xs text-white/50">
                  Community Partnerships &amp; Neighbourhood Pilots
                </li>
                <li className="pt-1">
                  <Link
                    to="/login"
                    className="inline-flex items-center text-xs font-semibold text-[#FF671A] hover:underline"
                  >
                    Member Log In →
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55">
          <p className="font-medium text-white/80">
            Building stronger communities, one connection at a time.
          </p>
          <p>© {new Date().getFullYear()} GoodNeighbour. Built for people, powered by community.</p>
        </div>
      </div>
    </footer>
  );
};
