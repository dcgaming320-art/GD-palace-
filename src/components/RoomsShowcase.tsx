import React, { useEffect, useState } from 'react';
import { Check, Eye, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Room, RoomCategory, formatINR } from '../types';
import { ResilientImage } from './ResilientImage';

interface RoomsShowcaseProps {
  rooms: Room[];
  selectedRoomId: string | null;
  roomGuests: number;
  nights: number;
  onSelectRoom: (room: Room) => void;
  onProceedToDining: () => void;
}

const CATEGORIES: { id: 'all' | RoomCategory; label: string }[] = [
  { id: 'all', label: 'All Accommodations' },
  { id: 'suite', label: 'Royal Suites' },
  { id: 'deluxe', label: 'Heritage Deluxe' },
  { id: 'chamber', label: 'Courtyard Chambers' },
  { id: 'family', label: 'Family Pavilions' },
];

export const RoomsShowcase: React.FC<RoomsShowcaseProps> = ({
  rooms,
  selectedRoomId,
  roomGuests,
  nights,
  onSelectRoom,
  onProceedToDining,
}) => {
  const [filter, setFilter] = useState<'all' | RoomCategory>('all');
  const [inspectedRoom, setInspectedRoom] = useState<Room | null>(null);

  useEffect(() => {
    if (!inspectedRoom) return;
    const scrollY = window.scrollY;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevHtmlScrollBehavior = document.documentElement.style.scrollBehavior;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPosition = document.body.style.position;
    const prevBodyTop = document.body.style.top;
    const prevBodyLeft = document.body.style.left;
    const prevBodyRight = document.body.style.right;
    const prevBodyWidth = document.body.style.width;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectedRoom(null);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.documentElement.style.scrollBehavior = 'auto';
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.position = prevBodyPosition;
      document.body.style.top = prevBodyTop;
      document.body.style.left = prevBodyLeft;
      document.body.style.right = prevBodyRight;
      document.body.style.width = prevBodyWidth;
      window.scrollTo(0, scrollY);
      document.documentElement.style.scrollBehavior = prevHtmlScrollBehavior;
    };
  }, [inspectedRoom]);

  const visibleRooms = rooms.filter((r) => {
    if (!r.available) return false;
    if (filter !== 'all' && r.category !== filter) return false;
    return true;
  });

  return (
    <section id="suites-section" className="py-16 lg:py-24 bg-[#FAF8F4] border-t border-[#1C1917]/8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium text-[#7A1F2B] tracking-wide mb-2">
              01. Heritage Suites &amp; Chambers
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]"
              style={{ textWrap: 'balance' }}
            >
              Sanctuaries Crafted in Sandstone &amp; Teak
            </h2>
          </div>

          {/* Interactive Filter Tabs */}
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-1 p-1 bg-[#F2EDE4] rounded-xl max-w-full self-stretch md:self-start">
            {CATEGORIES.map((cat) => {
              const active = filter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilter(cat.id)}
                  className={`relative px-3.5 min-h-[38px] py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#1C1917]' : 'text-[#6B635B] hover:text-[#1C1917]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="suite-filter-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 bg-white rounded-lg shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Rooms Grid */}
        {visibleRooms.length === 0 ? (
          <div className="bg-white border border-[#1C1917]/10 rounded-xl p-10 text-center">
            <p className="font-display text-2xl text-[#1C1917] mb-2">
              No Suites Match This Filter
            </p>
            <p className="text-sm text-[#6B635B] mb-4">
              Switch back to all accommodations to view available chambers at GD Palace.
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="px-4 py-2 text-xs font-medium text-white bg-[#7A1F2B] rounded-lg cursor-pointer"
            >
              View All Suites
            </button>
          </div>
        ) : (
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            <AnimatePresence mode="popLayout">
              {visibleRooms.map((room, index) => {
                const isSelected = selectedRoomId === room.id;
                const exceedsGuests = roomGuests > room.maxGuests;

                return (
                  <motion.article
                    layout
                    key={room.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{
                      duration: 0.28,
                      delay: Math.min(index * 0.04, 0.16),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    whileHover={{ y: -4 }}
                    className={`group bg-white rounded-2xl overflow-hidden border transition-colors duration-200 flex flex-col ${
                      isSelected
                        ? 'border-[#7A1F2B] ring-1 ring-[#7A1F2B] shadow-md'
                        : 'border-[#1C1917]/10 hover:border-[#1C1917]/25 hover:shadow-sm'
                    }`}
                  >
                    {/* 4:3 Editorial Media */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#F2EDE4]">
                      <ResilientImage
                        src={room.imageUrl}
                        alt={room.name}
                        fallbackTitle={room.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setInspectedRoom(room)}
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/95 text-[#1C1917] rounded-lg hover:bg-white transition-colors shadow-xs cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Suite Details</span>
                      </motion.button>
                    </div>

                    {/* Card Content */}
                    <div className="p-4 sm:p-6 flex flex-col flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B635B] mb-2">
                        <span className="capitalize">{room.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{room.sizeSqFt} sq ft</span>
                        <span aria-hidden="true">·</span>
                        <span>Up to {room.maxGuests} Guests</span>
                      </div>

                      <h3 className="font-display text-2xl font-semibold text-[#1C1917] mb-1.5">
                        {room.name}
                      </h3>

                      <p className="text-sm text-[#6B635B] leading-relaxed mb-5 flex-1">
                        {room.tagline}
                      </p>

                      <div className="border-t border-[#1C1917]/10 pt-4 flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <div className="font-mono tabular-nums text-lg font-medium text-[#1C1917]">
                            {formatINR(room.pricePerNight)}
                            <span className="text-xs font-sans text-[#6B635B]"> / night</span>
                          </div>
                          <div className="text-xs text-[#6B635B] font-mono tabular-nums">
                            {nights} {nights === 1 ? 'night' : 'nights'} ·{' '}
                            {formatINR(room.pricePerNight * nights)}
                          </div>
                        </div>

                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onSelectRoom(room)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-[#1C1917] text-white'
                              : 'bg-[#7A1F2B] text-white hover:bg-[#621722]'
                          }`}
                        >
                          {isSelected && (
                            <motion.span
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </motion.span>
                          )}
                          <span>{isSelected ? 'Selected' : 'Reserve Suite'}</span>
                        </motion.button>
                      </div>

                      {exceedsGuests && (
                        <p className="mt-2.5 text-xs text-[#B58938]">
                          Note: Search specifies {roomGuests} guests; suite accommodates up to{' '}
                          {room.maxGuests}.
                        </p>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Seamless Bridge to Dining */}
        {selectedRoomId && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 bg-[#F2EDE4] border border-[#B58938]/35 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="text-sm font-semibold text-[#1C1917]">
                Suite added to your GD Palace itinerary
              </p>
              <p className="text-xs text-[#6B635B]">
                Pair your stay with a Brass Courtyard or Maharaja Alcove table below, or open your
                itinerary to complete booking.
              </p>
            </div>
            <button
              type="button"
              onClick={onProceedToDining}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-[#7A1F2B] bg-white border border-[#7A1F2B]/30 hover:bg-[#7A1F2B] hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pair Dining Table
            </button>
          </motion.div>
        )}
      </div>

      {/* Room Detail Inspection Modal */}
      <AnimatePresence>
        {inspectedRoom && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${inspectedRoom.name} details`}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overscroll-contain"
            onClick={() => setInspectedRoom(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-[#FAF8F4] border border-[#1C1917]/15 rounded-2xl max-w-2xl w-full overflow-hidden shadow-xl max-h-[90dvh] flex flex-col overscroll-contain"
            >
              <button
                type="button"
                onClick={() => setInspectedRoom(null)}
                aria-label="Close suite details"
                className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-white/95 text-[#1C1917] flex items-center justify-center hover:bg-white cursor-pointer shadow-sm"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
                <div className="relative aspect-[16/9] max-h-[38dvh] sm:max-h-[42dvh] w-full bg-[#F2EDE4]">
                  <ResilientImage
                    src={inspectedRoom.imageUrl}
                    alt={inspectedRoom.name}
                    fallbackTitle={inspectedRoom.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-4 sm:p-6">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B635B] mb-2">
                    <span className="capitalize">{inspectedRoom.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{inspectedRoom.sizeSqFt} sq ft</span>
                    <span aria-hidden="true">·</span>
                    <span>Max {inspectedRoom.maxGuests} Guests</span>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mb-3">
                    {inspectedRoom.name}
                  </h3>
                  <p className="text-sm text-[#6B635B] leading-relaxed mb-6">
                    {inspectedRoom.description}
                  </p>

                  <h4 className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider mb-3">
                    Included In Your Stay
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6">
                    {inspectedRoom.amenities.map((amenity) => (
                      <div
                        key={amenity}
                        className="flex items-center gap-2 text-sm text-[#1C1917]"
                      >
                        <Check className="w-4 h-4 text-[#7A1F2B] shrink-0" />
                        <span>{amenity}</span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-[#1C1917]/10 pt-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="font-mono tabular-nums text-xl font-semibold text-[#1C1917]">
                      {formatINR(inspectedRoom.pricePerNight)}
                      <span className="text-xs font-sans font-normal text-[#6B635B]"> / night</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectRoom(inspectedRoom);
                        setInspectedRoom(null);
                      }}
                      className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-[#7A1F2B] hover:bg-[#621722] rounded-lg cursor-pointer"
                    >
                      {selectedRoomId === inspectedRoom.id ? 'Selected in Itinerary' : 'Add Suite to Itinerary'}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
