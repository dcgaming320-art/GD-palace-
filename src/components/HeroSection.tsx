import React from 'react';
import { Calendar, Clock, MapPin, Users, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { HERO_PALACE_IMAGE } from '../data/defaultCatalog';
import { BookingMode, SearchCriteria, TIME_SLOTS } from '../types';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  criteria: SearchCriteria;
  onChangeCriteria: (next: SearchCriteria) => void;
  onExploreAction: (target: 'suites-section' | 'dining-section') => void;
}

const MODES: { id: BookingMode; label: string; hint: string }[] = [
  { id: 'combo', label: 'Stay + Dine Combo', hint: 'Room & table together' },
  { id: 'room', label: 'Hotel Stay', hint: 'Luxury rooms & suites' },
  { id: 'table', label: 'Table Only', hint: 'Courtyard & alcove dining' },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  criteria,
  onChangeCriteria,
  onExploreAction,
}) => {
  const handleModeChange = (mode: BookingMode) => {
    onChangeCriteria({ ...criteria, mode });
  };

  return (
    <section className="relative bg-[#FAF8F4] pt-6 pb-14 lg:pt-10 lg:pb-20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Split Heritage Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center py-4 lg:py-8"
          >
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-2 text-xs font-medium text-[#7A1F2B] tracking-wide mb-4"
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Ramchandrapur Bazar, Jatani, Jatni Town, Odisha 752050</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#1C1917] leading-[1.08] tracking-tight mb-5"
              style={{ textWrap: 'balance' }}
            >
              Royal Odisha Hospitality, Room &amp; Table in One Pass
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="text-base sm:text-lg text-[#6B635B] leading-relaxed max-w-xl mb-8"
            >
              Reserve your carved teak heritage suite alongside an evening table in our Brass
              Courtyard or Maharaja Alcove—complete with optional dish pre-ordering and a single
              unified checkout.
            </motion.p>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.24 }}
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#6B635B] border-t border-[#1C1917]/10 pt-5"
            >
              <span>24-Hr Front Desk Concierge</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span>Odisha Heritage &amp; Royal Mughlai Kitchen</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span>15 Mins from NISER &amp; IIT Bhubaneswar</span>
            </motion.div>
          </motion.div>

          {/* Right Photographic Frame */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-[#1C1917]/10 aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[440px]"
          >
            <motion.div
              initial={{ scale: 1.04 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="w-full h-full"
            >
              <ResilientImage
                src={HERO_PALACE_IMAGE}
                alt="GD Palace Heritage Sandstone Facade and Courtyard in Jatani, Odisha"
                fallbackTitle="GD Palace Courtyard"
                className="w-full h-full object-cover"
              />
            </motion.div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="absolute bottom-5 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white"
            >
              <div>
                <p className="font-display text-2xl font-semibold leading-tight">
                  The Courtyard &amp; Suites at GD Palace
                </p>
                <p className="text-xs text-white/80 mt-1">
                  Simultaneous Stay &amp; Dining Reservations · Jatni Town, Khordha
                </p>
              </div>
              <span className="font-mono tabular-nums text-xs text-white/90 shrink-0">
                Rooms from ₹4,900 / night
              </span>
            </motion.div>
          </motion.div>
        </div>

        {/* Full-Width Unified Booking Dock Below Hero Split */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8 bg-white border border-[#1C1917]/10 rounded-2xl p-4 sm:p-6 shadow-sm"
        >
          {/* Mode Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-5 border-b border-[#1C1917]/10">
            <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-[#F2EDE4] rounded-xl w-full sm:w-auto">
              {MODES.map((m) => {
                const active = criteria.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleModeChange(m.id)}
                    className={`relative px-2 sm:px-4 min-h-[42px] py-2 text-[11px] sm:text-sm font-medium rounded-lg transition-colors text-center leading-tight cursor-pointer ${
                      active ? 'text-white' : 'text-[#6B635B] hover:text-[#1C1917]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="booking-mode-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        className="absolute inset-0 bg-[#7A1F2B] rounded-lg"
                      />
                    )}
                    <span className="relative z-10">{m.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="text-xs text-[#6B635B]">
              {MODES.find((m) => m.id === criteria.mode)?.hint} · Instant digital pass confirmation
            </span>
          </div>

          {/* Dynamic Booking Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 pt-5 items-end">
            {(criteria.mode === 'combo' || criteria.mode === 'room') && (
              <>
                <div className="lg:col-span-2">
                  <label className="block text-xs font-medium text-[#6B635B] mb-1.5">
                    Check-In Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#6B635B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={criteria.checkInDate}
                      onChange={(e) => {
                        const nextIn = e.target.value;
                        const nextOut =
                          nextIn >= criteria.checkOutDate
                            ? new Date(new Date(nextIn).getTime() + 86400000)
                                .toISOString()
                                .slice(0, 10)
                            : criteria.checkOutDate;
                        onChangeCriteria({
                          ...criteria,
                          checkInDate: nextIn,
                          checkOutDate: nextOut,
                          diningDate: criteria.mode === 'combo' ? nextIn : criteria.diningDate,
                        });
                      }}
                      className="w-full min-w-0 max-w-full min-h-[44px] pl-9 pr-3 py-2.5 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg focus:outline-none focus:border-[#7A1F2B] font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="lg:col-span-2 min-w-0">
                  <label className="block text-xs font-medium text-[#6B635B] mb-1.5">
                    Check-Out Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#6B635B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      min={criteria.checkInDate}
                      value={criteria.checkOutDate}
                      onChange={(e) =>
                        onChangeCriteria({ ...criteria, checkOutDate: e.target.value })
                      }
                      className="w-full min-w-0 max-w-full min-h-[44px] pl-9 pr-3 py-2.5 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg focus:outline-none focus:border-[#7A1F2B] font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="lg:col-span-2 min-w-0">
                  <label className="block text-xs font-medium text-[#6B635B] mb-1.5">
                    Stay Guests
                  </label>
                  <div className="relative">
                    <Users className="w-4 h-4 text-[#6B635B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={criteria.roomGuests}
                      onChange={(e) =>
                        onChangeCriteria({ ...criteria, roomGuests: Number(e.target.value) })
                      }
                      className="w-full min-w-0 max-w-full min-h-[44px] pl-9 pr-3 py-2.5 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg focus:outline-none focus:border-[#7A1F2B] tabular-nums"
                    >
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            {(criteria.mode === 'combo' || criteria.mode === 'table') && (
              <>
                <div className={criteria.mode === 'table' ? 'lg:col-span-3 min-w-0' : 'lg:col-span-2 min-w-0'}>
                  <label className="block text-xs font-medium text-[#6B635B] mb-1.5">
                    Dining Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#6B635B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={criteria.diningDate}
                      onChange={(e) =>
                        onChangeCriteria({ ...criteria, diningDate: e.target.value })
                      }
                      className="w-full min-w-0 max-w-full min-h-[44px] pl-9 pr-3 py-2.5 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg focus:outline-none focus:border-[#7A1F2B] font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className={criteria.mode === 'table' ? 'lg:col-span-4 min-w-0' : 'lg:col-span-2 min-w-0'}>
                  <label className="block text-xs font-medium text-[#6B635B] mb-1.5">
                    Meal Slot
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-[#6B635B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={criteria.timeSlot}
                      onChange={(e) =>
                        onChangeCriteria({ ...criteria, timeSlot: e.target.value })
                      }
                      className="w-full min-w-0 max-w-full min-h-[44px] pl-9 pr-3 py-2.5 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg focus:outline-none focus:border-[#7A1F2B]"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot.id} value={slot.label}>
                          {slot.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {criteria.mode === 'table' && (
                  <div className="lg:col-span-2 min-w-0">
                    <label className="block text-xs font-medium text-[#6B635B] mb-1.5">
                      Table Party
                    </label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-[#6B635B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={criteria.partySize}
                        onChange={(e) =>
                          onChangeCriteria({ ...criteria, partySize: Number(e.target.value) })
                        }
                        className="w-full min-w-0 max-w-full min-h-[44px] pl-9 pr-3 py-2.5 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg focus:outline-none focus:border-[#7A1F2B] tabular-nums"
                      >
                        {[2, 3, 4, 5, 6, 8].map((n) => (
                          <option key={n} value={n}>
                            {n} Diners
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </>
            )}

            <div
              className={
                criteria.mode === 'room'
                  ? 'lg:col-span-6 flex justify-end'
                  : criteria.mode === 'table'
                    ? 'lg:col-span-3'
                    : 'lg:col-span-2'
              }
            >
              <button
                type="button"
                onClick={() =>
                  onExploreAction(criteria.mode === 'table' ? 'dining-section' : 'suites-section')
                }
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#7A1F2B] hover:bg-[#621722] rounded-lg transition-all duration-150 whitespace-nowrap cursor-pointer active:scale-[0.98]"
              >
                <span>
                  {criteria.mode === 'table'
                    ? 'Choose Table'
                    : criteria.mode === 'room'
                      ? 'Browse Suites'
                      : 'Build Stay + Table'}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
