/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { MapPin, Phone, Clock } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring } from 'motion/react';
import { AdminDashboard } from './components/AdminDashboard';
import { DiningFloorPlan } from './components/DiningFloorPlan';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroSection } from './components/HeroSection';
import { MyBookingsView } from './components/MyBookingsView';
import { ActivePage, Navbar } from './components/Navbar';
import { RoomsShowcase } from './components/RoomsShowcase';
import { UnifiedCheckoutDrawer } from './components/UnifiedCheckoutDrawer';
import { FirebaseProvider, useFirebase } from './context/FirebaseContext';
import {
  DiningTable,
  HOTEL_CHECK_IN_TIMES,
  HOTEL_CHECK_OUT_TIMES,
  MenuItem,
  PreOrderItem,
  Room,
  SearchCriteria,
  TIME_SLOTS,
  TableSlotLock,
  calculateNights,
} from './types';

function getTodayIso(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

const PalaceAppShell: React.FC = () => {
  const { rooms, tables, menuItems, fetchOccupiedSlots } = useFirebase();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 280, damping: 32, restDelta: 0.001 });

  const [activePage, setActivePage] = useState<ActivePage>('portal');
  const [itineraryOpen, setItineraryOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [criteria, setCriteria] = useState<SearchCriteria>({
    mode: 'combo',
    checkInDate: getTodayIso(0),
    checkInTime: HOTEL_CHECK_IN_TIMES[0],
    checkOutDate: getTodayIso(1),
    checkOutTime: HOTEL_CHECK_OUT_TIMES[0],
    roomGuests: 2,
    diningDate: getTodayIso(0),
    timeSlot: TIME_SLOTS[2].label,
    partySize: 2,
  });

  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [selectedTable, setSelectedTable] = useState<DiningTable | null>(null);
  const [preOrderItems, setPreOrderItems] = useState<PreOrderItem[]>([]);
  const [occupiedLocks, setOccupiedLocks] = useState<TableSlotLock[]>([]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const loadSlotLocks = useCallback(async () => {
    try {
      const locks = await fetchOccupiedSlots(criteria.diningDate);
      setOccupiedLocks(locks);
    } catch {
      setOccupiedLocks([]);
    }
  }, [criteria.diningDate, fetchOccupiedSlots]);

  useEffect(() => {
    if (activePage === 'portal' || activePage === 'dining') {
      loadSlotLocks();
    }
  }, [activePage, loadSlotLocks]);

  const handleNavigate = (page: ActivePage, sectionId?: string) => {
    setActivePage(page);
    if (page === 'portal' && sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectRoom = (room: Room) => {
    setSelectedRoom((prev) => {
      if (prev?.id === room.id) {
        showToast(`${room.name} removed from itinerary`);
        return null;
      }
      showToast(`${room.name} added to unified itinerary`);
      return room;
    });
  };

  const handleSelectTable = (table: DiningTable | null) => {
    setSelectedTable(table);
    if (table) {
      showToast(`Table ${table.tableNumber} (${table.zoneLabel}) reserved in itinerary`);
    }
  };

  const handleUpdateDishQty = (item: MenuItem, delta: number) => {
    setPreOrderItems((prev) => {
      const existing = prev.find((p) => p.itemId === item.id);
      if (!existing && delta > 0) {
        showToast(`${item.name} added to pre-order`);
        return [
          ...prev,
          {
            itemId: item.id,
            name: item.name,
            price: item.price,
            quantity: 1,
            dietary: item.dietary,
          },
        ];
      }
      if (!existing) return prev;
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((p) => p.itemId !== item.id);
      }
      return prev.map((p) => (p.itemId === item.id ? { ...p, quantity: nextQty } : p));
    });
  };

  const nights = calculateNights(criteria.checkInDate, criteria.checkOutDate);
  const preOrderCount = preOrderItems.reduce((sum, i) => sum + i.quantity, 0);
  const itineraryCount = (selectedRoom ? 1 : 0) + (selectedTable ? 1 : 0) + (preOrderCount > 0 ? 1 : 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1C1917] overflow-x-clip">
      {/* Subtle Brass Scroll Progress Hairline */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#7A1F2B] via-[#B58938] to-[#7A1F2B] origin-left z-50 pointer-events-none"
      />

      <Navbar
        activePage={activePage}
        onNavigate={handleNavigate}
        itineraryCount={itineraryCount}
        onOpenItinerary={() => setItineraryOpen(true)}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activePage === 'portal' && (
            <motion.div
              key="portal-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <HeroSection
                criteria={criteria}
                onChangeCriteria={setCriteria}
                onExploreAction={(target) => handleNavigate('portal', target)}
              />

              {criteria.mode !== 'table' && (
                <RoomsShowcase
                  rooms={rooms}
                  selectedRoomId={selectedRoom?.id || null}
                  roomGuests={criteria.roomGuests}
                  nights={nights}
                  onSelectRoom={handleSelectRoom}
                  onProceedToDining={() => handleNavigate('dining')}
                />
              )}

              {criteria.mode !== 'room' && (
                <DiningFloorPlan
                  tables={tables}
                  menuItems={menuItems}
                  occupiedLocks={occupiedLocks}
                  criteria={criteria}
                  onChangeCriteria={setCriteria}
                  selectedTable={selectedTable}
                  onSelectTable={handleSelectTable}
                  preOrderItems={preOrderItems}
                  onUpdateDishQty={handleUpdateDishQty}
                  onOpenCheckout={() => setItineraryOpen(true)}
                />
              )}
            </motion.div>
          )}

          {activePage === 'rooms' && (
            <motion.div
              key="rooms-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <RoomsShowcase
                rooms={rooms}
                selectedRoomId={selectedRoom?.id || null}
                roomGuests={criteria.roomGuests}
                nights={nights}
                onSelectRoom={handleSelectRoom}
                onProceedToDining={() => handleNavigate('dining')}
              />
            </motion.div>
          )}

          {activePage === 'dining' && (
            <motion.div
              key="dining-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <DiningFloorPlan
                tables={tables}
                menuItems={menuItems}
                occupiedLocks={occupiedLocks}
                criteria={criteria}
                onChangeCriteria={setCriteria}
                selectedTable={selectedTable}
                onSelectTable={handleSelectTable}
                preOrderItems={preOrderItems}
                onUpdateDishQty={handleUpdateDishQty}
                onOpenCheckout={() => setItineraryOpen(true)}
              />
            </motion.div>
          )}

          {activePage === 'bookings' && (
            <motion.div
              key="bookings-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <MyBookingsView
                onExplorePortal={() => handleNavigate('portal')}
                onBookingCancelled={loadSlotLocks}
              />
            </motion.div>
          )}

          {activePage === 'admin' && (
            <motion.div
              key="admin-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <AdminDashboard onSlotsChanged={loadSlotLocks} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Quiet Editorial Footer */}
      {activePage !== 'admin' && (
        <footer className="bg-[#1C1917] text-[#FAF8F4] py-10 sm:py-12 border-t border-[#1C1917]/20 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <p className="font-display text-2xl font-semibold mb-2">GD Palace</p>
              <p className="text-xs text-[#FAF8F4]/70 leading-relaxed max-w-xs">
                Heritage suites and royal Odisha dining under one roof in Jatni Town.
              </p>
            </div>

            <div className="space-y-2 text-xs text-[#FAF8F4]/80">
              <p className="font-semibold text-white">Location &amp; Hours</p>
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 mt-0.5 text-[#B58938] shrink-0" />
                <span>Ramchandrapur Bazar, Jatani, Jatni Town, Odisha 752050</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#B58938] shrink-0" />
                <span>Check-in 12:00 PM · Dining 12:00 PM – 10:30 PM</span>
              </p>
              <p className="flex items-center gap-2 font-mono tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#B58938] shrink-0" />
                <span>+91 674 249 0752</span>
              </p>
            </div>

            <div className="flex flex-col md:items-end justify-between text-xs text-[#FAF8F4]/70 gap-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <button
                  type="button"
                  onClick={() => handleNavigate('rooms')}
                  className="hover:text-white cursor-pointer py-1"
                >
                  Suites
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('dining')}
                  className="hover:text-white cursor-pointer py-1"
                >
                  Dining Floor Plan
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('bookings')}
                  className="hover:text-white cursor-pointer py-1"
                >
                  My Bookings
                </button>
              </div>
              <p>© {new Date().getFullYear()} GD Palace Jatani. All rights reserved.</p>
            </div>
          </div>
        </footer>
      )}

      {/* Subtle Floating Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-2rem)] bg-[#1C1917] text-white text-xs sm:text-sm text-center px-4 py-2.5 rounded-xl shadow-lg border border-white/10 leading-snug"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-Over Unified Checkout Drawer */}
      <UnifiedCheckoutDrawer
        isOpen={itineraryOpen}
        onClose={() => setItineraryOpen(false)}
        criteria={criteria}
        onChangeCheckInTime={(checkInTime) =>
          setCriteria((prev) => ({ ...prev, checkInTime }))
        }
        onChangeCheckOutTime={(checkOutTime) =>
          setCriteria((prev) => ({ ...prev, checkOutTime }))
        }
        selectedRoom={selectedRoom}
        selectedTable={selectedTable}
        preOrderItems={preOrderItems}
        onClearRoom={() => setSelectedRoom(null)}
        onClearTable={() => setSelectedTable(null)}
        onUpdateDishQty={handleUpdateDishQty}
        onBookingComplete={() => {
          setSelectedRoom(null);
          setSelectedTable(null);
          setPreOrderItems([]);
          loadSlotLocks();
        }}
        onViewMyBookings={() => handleNavigate('bookings')}
      />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <FirebaseProvider>
          <PalaceAppShell />
        </FirebaseProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
