import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export type ActivePage = 'portal' | 'rooms' | 'dining' | 'bookings' | 'admin';

interface NavbarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage, sectionId?: string) => void;
  itineraryCount: number;
  onOpenItinerary: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  onNavigate,
  itineraryCount,
  onOpenItinerary,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (page: ActivePage, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(page, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#1C1917]/10">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        {/* Zone 1: Responsive Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('portal')}
          className="font-display text-[15px] leading-[1.1] sm:text-xl lg:text-2xl font-bold tracking-tight text-[#1C1917] text-left min-w-0 sm:whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7A1F2B] rounded py-1"
        >
          GD Palace Hotel &amp; Restaurant
        </button>

        {/* Zone 2: Clean Single-Line Nav Links (desktop & landscape tablet) */}
        <nav className="hidden lg:flex items-center gap-6 xl:gap-8 text-sm font-medium text-[#6B635B] shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('rooms')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'rooms' ? 'text-[#7A1F2B] font-semibold' : 'hover:text-[#1C1917]'
            }`}
          >
            Rooms
            {activePage === 'rooms' && (
              <motion.span
                layoutId="nav-underline"
                className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#7A1F2B]"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('dining')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'dining' ? 'text-[#7A1F2B] font-semibold' : 'hover:text-[#1C1917]'
            }`}
          >
            Dining
            {activePage === 'dining' && (
              <motion.span
                layoutId="nav-underline"
                className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#7A1F2B]"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('bookings')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'bookings' ? 'text-[#7A1F2B] font-semibold' : 'hover:text-[#1C1917]'
            }`}
          >
            My Bookings
            {activePage === 'bookings' && (
              <motion.span
                layoutId="nav-underline"
                className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#7A1F2B]"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('admin')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'admin' ? 'text-[#7A1F2B] font-semibold' : 'hover:text-[#1C1917]'
            }`}
          >
            Admin
            {activePage === 'admin' && (
              <motion.span
                layoutId="nav-underline"
                className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#7A1F2B]"
              />
            )}
          </button>
        </nav>

        {/* Zone 3: Primary Itinerary Action & Mobile/Tablet Drawer Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenItinerary}
            aria-label={`Open itinerary (${itineraryCount} selected)`}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 min-h-[40px] sm:min-h-[42px] text-xs sm:text-sm font-medium text-white bg-[#7A1F2B] hover:bg-[#621722] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>Itinerary</span>
            <AnimatePresence mode="popLayout">
              {itineraryCount > 0 && (
                <motion.span
                  key={itineraryCount}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                  className="font-mono tabular-nums text-[11px] sm:text-xs bg-white/20 px-1.5 py-0.5 rounded leading-none"
                >
                  {itineraryCount}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#1C1917] hover:bg-[#F2EDE4] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Phone & Portrait Tablet Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-[#1C1917]/10 bg-[#FAF8F4] px-4 py-3 flex flex-col gap-1 shadow-md"
          >
            <button
              type="button"
              onClick={() => handleLinkClick('rooms')}
              className={`text-left px-3.5 min-h-[44px] text-sm font-medium rounded-lg cursor-pointer ${
                activePage === 'rooms'
                  ? 'bg-[#7A1F2B]/10 text-[#7A1F2B] font-semibold'
                  : 'text-[#1C1917] hover:bg-[#F2EDE4]'
              }`}
            >
              Rooms
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('dining')}
              className={`text-left px-3.5 min-h-[44px] text-sm font-medium rounded-lg cursor-pointer ${
                activePage === 'dining'
                  ? 'bg-[#7A1F2B]/10 text-[#7A1F2B] font-semibold'
                  : 'text-[#1C1917] hover:bg-[#F2EDE4]'
              }`}
            >
              Dining
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('bookings')}
              className={`text-left px-3.5 min-h-[44px] text-sm font-medium rounded-lg cursor-pointer ${
                activePage === 'bookings'
                  ? 'bg-[#7A1F2B]/10 text-[#7A1F2B] font-semibold'
                  : 'text-[#1C1917] hover:bg-[#F2EDE4]'
              }`}
            >
              My Bookings
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('admin')}
              className={`text-left px-3.5 min-h-[44px] text-sm font-medium rounded-lg cursor-pointer ${
                activePage === 'admin'
                  ? 'bg-[#7A1F2B]/10 text-[#7A1F2B] font-semibold'
                  : 'text-[#1C1917] hover:bg-[#F2EDE4]'
              }`}
            >
              Admin
            </button>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
