import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, ArrowRight } from 'lucide-react';
import { Logo } from './Logo';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Community', href: '#community' },
  { label: 'About', href: '#about' },
];

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile drawer when route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileOpen(false);

    if (location.pathname !== '/') {
      navigate('/' + href);
      return;
    }

    const id = href.replace('#', '');
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 pointer-events-none">
      <nav
        aria-label="Primary Navigation"
        className={`pointer-events-auto mx-auto max-w-7xl rounded-2xl transition-all duration-300 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md shadow-[0_10px_35px_-10px_rgba(23,23,23,0.08)] border border-[#F0E5DE]'
            : 'bg-[#FFF9F5]/90 backdrop-blur-sm border border-[#F0E5DE]/80'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          {/* Left: Logo + Brand */}
          <Link
            to="/"
            onClick={(e) => {
              if (location.pathname === '/') {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF671A] rounded-xl"
            aria-label="GoodNeighbour Home"
          >
            <Logo size="md" />
          </Link>

          {/* Center: Navigation Links */}
          <ul className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href)}
                  className="px-3.5 py-2 rounded-xl text-sm font-medium text-[#252525] hover:text-[#FF671A] hover:bg-[#FFF0E6]/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF671A]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          {/* Right: Auth Actions */}
          <div className="hidden lg:flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl text-sm font-semibold text-[#252525] hover:text-[#FF671A] hover:bg-[#FFF0E6]/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF671A]"
            >
              Log In
            </Link>
            <Link
              to="/get-started"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF671A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#FF671A]/25 hover:bg-[#E9560D] active:scale-[0.98] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF671A] focus-visible:ring-offset-2"
            >
              Get Started
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center rounded-xl p-2 text-[#252525] hover:bg-[#FFF0E6] hover:text-[#FF671A] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF671A]"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              id="mobile-nav-menu"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden lg:hidden border-t border-[#F0E5DE]"
            >
              <div className="px-4 py-4 space-y-1.5 bg-white rounded-b-2xl">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    className="block rounded-xl px-3.5 py-2.5 text-base font-medium text-[#252525] hover:bg-[#FFF0E6] hover:text-[#FF671A] transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
                <div className="pt-3 mt-3 border-t border-[#F0E5DE] flex flex-col sm:flex-row gap-2.5">
                  <Link
                    to="/login"
                    className="flex-1 text-center rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-4 py-2.5 text-sm font-semibold text-[#252525] hover:border-[#FF671A]/40 hover:text-[#FF671A] transition-colors"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/get-started"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF671A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E9560D] transition-colors"
                  >
                    Get Started
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
};
