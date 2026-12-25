import React, { useEffect, useState } from 'react';
import {
  BedDouble,
  CheckCircle2,
  Clock,
  LogIn,
  Minus,
  Plus,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { AnimatePresence, motion } from 'motion/react';
import { useFirebase } from '../context/FirebaseContext';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  DiningTable,
  HOTEL_CHECK_IN_TIMES,
  HOTEL_CHECK_OUT_TIMES,
  MenuItem,
  PreOrderItem,
  Room,
  SearchCriteria,
  UnifiedBooking,
  VALIDATION_LIMITS,
  buildTableSlotKey,
  calculateNights,
  formatINR,
} from '../types';

interface UnifiedCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  criteria: SearchCriteria;
  onChangeCheckInTime: (checkInTime: string) => void;
  onChangeCheckOutTime: (checkOutTime: string) => void;
  selectedRoom: Room | null;
  selectedTable: DiningTable | null;
  preOrderItems: PreOrderItem[];
  onClearRoom: () => void;
  onClearTable: () => void;
  onUpdateDishQty: (item: MenuItem, delta: number) => void;
  onBookingComplete: (booking: UnifiedBooking) => void;
  onViewMyBookings: () => void;
}

function generateBookingRef(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GDP-${suffix}`;
}

export const UnifiedCheckoutDrawer: React.FC<UnifiedCheckoutDrawerProps> = ({
  isOpen,
  onClose,
  criteria,
  onChangeCheckInTime,
  onChangeCheckOutTime,
  selectedRoom,
  selectedTable,
  preOrderItems,
  onClearRoom,
  onClearTable,
  onUpdateDishQty,
  onBookingComplete,
  onViewMyBookings,
}) => {
  const {
    user,
    isAdmin,
    cloudCatalogSeeded,
    signInWithGoogle,
    seedDefaultCatalog,
    authError,
  } = useFirebase();

  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<UnifiedBooking | null>(null);

  useEffect(() => {
    if (user?.displayName && !guestName) {
      setGuestName(user.displayName.slice(0, VALIDATION_LIMITS.GUEST_NAME_MAX));
    }
  }, [user, guestName]);

  useEffect(() => {
    if (!isOpen) return;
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

    return () => {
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
  }, [isOpen]);

  const nights = selectedRoom ? calculateNights(criteria.checkInDate, criteria.checkOutDate) : 0;
  const roomTotal = selectedRoom ? selectedRoom.pricePerNight * nights : 0;
  const diningTotal = preOrderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const preOrderCount = preOrderItems.reduce((sum, item) => sum + item.quantity, 0);
  const roomGst = Math.round(roomTotal * 0.12);
  const diningGst = Math.round(diningTotal * 0.05);
  const taxesTotal = roomGst + diningGst;
  const grandTotal = roomTotal + diningTotal + taxesTotal;

  const hasAnySelection = Boolean(selectedRoom || selectedTable);

  const handleClose = () => {
    setConfirmedBooking(null);
    setFormError(null);
    onClose();
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!hasAnySelection) {
      setFormError('Please select at least a hotel suite or a restaurant table.');
      return;
    }

    const trimmedName = guestName.trim();
    const trimmedPhone = guestPhone.trim();
    const trimmedNotes = specialRequests.trim().slice(0, VALIDATION_LIMITS.SPECIAL_REQUESTS_MAX);

    if (
      trimmedName.length < VALIDATION_LIMITS.GUEST_NAME_MIN ||
      trimmedName.length > VALIDATION_LIMITS.GUEST_NAME_MAX
    ) {
      setFormError('Please enter your full name (2 to 80 characters).');
      return;
    }

    if (!VALIDATION_LIMITS.PHONE_REGEX.test(trimmedPhone)) {
      setFormError('Please enter a valid 8 to 18 digit contact number.');
      return;
    }

    let currentUser = user;
    if (!currentUser) {
      currentUser = await signInWithGoogle();
      if (!currentUser) {
        setFormError('Google sign-in is required to issue your verified GD Palace reservation.');
        return;
      }
    }

    if (!currentUser.emailVerified) {
      setFormError('Your account email must be verified before placing a reservation.');
      return;
    }

    setSubmitting(true);
    try {
      // Ensure catalog documents exist in Firestore if admin is placing first booking
      if (!cloudCatalogSeeded) {
        if (isAdmin || currentUser.email?.toLowerCase() === 'dcgaming320@gmail.com') {
          await seedDefaultCatalog();
        } else {
          setFormError(
            'Cloud catalog is not published yet. Please ask the GD Palace administrator to initialize rooms and tables in the Admin tab.',
          );
          setSubmitting(false);
          return;
        }
      }

      const bookingId = `bk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const bookingRef = generateBookingRef();
      const hasRoom = Boolean(selectedRoom);
      const hasTable = Boolean(selectedTable);
      const bookingType = hasRoom && hasTable ? 'combo' : hasRoom ? 'room' : 'table';
      const tableSlotKey =
        hasTable && selectedTable
          ? buildTableSlotKey(criteria.diningDate, criteria.timeSlot, selectedTable.id)
          : '';

      const payload: UnifiedBooking = {
        id: bookingId,
        bookingRef,
        userId: currentUser.uid,
        bookingType,
        guestName: trimmedName,
        guestPhone: trimmedPhone,
        guestEmail: (currentUser.email || '').slice(0, 120),
        specialRequests: trimmedNotes,
        hasRoom,
        roomId: selectedRoom ? selectedRoom.id : '',
        roomName: selectedRoom ? selectedRoom.name : '',
        checkInDate: hasRoom ? criteria.checkInDate : '',
        checkInTime: hasRoom ? criteria.checkInTime : '',
        checkOutDate: hasRoom ? criteria.checkOutDate : '',
        checkOutTime: hasRoom ? criteria.checkOutTime : '',
        nights,
        roomGuests: hasRoom ? criteria.roomGuests : 0,
        roomTotal,
        hasTable,
        tableId: selectedTable ? selectedTable.id : '',
        tableLabel: selectedTable
          ? `${selectedTable.tableNumber} (${selectedTable.zoneLabel})`
          : '',
        tableSlotKey,
        diningDate: hasTable ? criteria.diningDate : '',
        timeSlot: hasTable ? criteria.timeSlot : '',
        partySize: hasTable ? criteria.partySize : 0,
        preOrderItems: hasTable ? preOrderItems : [],
        preOrderCount: hasTable ? preOrderCount : 0,
        diningTotal: hasTable ? diningTotal : 0,
        taxesTotal,
        grandTotal: hasTable ? grandTotal : roomTotal + roomGst,
        status: 'confirmed',
        adminNotes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(db);
      batch.set(doc(db, 'bookings', bookingId), payload);

      if (hasTable && selectedTable) {
        batch.set(doc(db, 'tableSlots', tableSlotKey), {
          slotKey: tableSlotKey,
          bookingId,
          userId: currentUser.uid,
          tableId: selectedTable.id,
          diningDate: criteria.diningDate,
          timeSlot: criteria.timeSlot,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setConfirmedBooking(payload);
      onBookingComplete(payload);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
        handleFirestoreError(error, OperationType.WRITE, 'bookings/tableSlots');
      }
      setFormError(
        'Could not complete reservation—that table slot may have just been taken. Please review and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end"
          onClick={handleClose}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 360 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[#FAF8F4] h-[100dvh] flex flex-col border-l border-[#1C1917]/15 shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="px-4 sm:px-6 py-4 sm:py-5 bg-white border-b border-[#1C1917]/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1C1917] leading-tight">
                  {confirmedBooking ? 'GD Palace Pass Confirmed' : 'Unified Itinerary & Checkout'}
                </h2>
                <p className="text-xs text-[#6B635B] mt-0.5 truncate">
                  Ramchandrapur Bazar, Jatani, Odisha 752050
                </p>
              </div>
              <button
                type="button"
                aria-label="Close itinerary drawer"
                onClick={handleClose}
                className="w-10 h-10 shrink-0 rounded-lg hover:bg-[#F2EDE4] flex items-center justify-center text-[#1C1917] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-6">
              {confirmedBooking ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 340, damping: 26 }}
                  className="bg-white border border-[#B58938]/50 rounded-2xl p-6 shadow-md"
                >
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.12 }}
                    className="flex items-center gap-3 text-emerald-700 mb-4"
                  >
                    <motion.div
                      initial={{ scale: 0, rotate: -25 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 20, delay: 0.14 }}
                    >
                      <CheckCircle2 className="w-6 h-6 shrink-0" />
                    </motion.div>
                    <div>
                      <p className="text-xs uppercase tracking-wider font-semibold">
                        Reservation Confirmed
                      </p>
                      <p className="font-mono text-lg font-bold text-[#1C1917]">
                        {confirmedBooking.bookingRef}
                      </p>
                    </div>
                  </motion.div>

                  <p className="text-sm text-[#6B635B] leading-relaxed mb-6">
                    Thank you, <strong className="text-[#1C1917]">{confirmedBooking.guestName}</strong>.
                    Your unified reservation is saved to GD Palace front-desk &amp; kitchen dispatch.
                  </p>

                  <div className="space-y-4 border-t border-[#1C1917]/10 pt-4 text-sm">
                    {confirmedBooking.hasRoom && (
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-semibold text-[#1C1917]">{confirmedBooking.roomName}</p>
                          <p className="text-xs text-[#6B635B] font-mono tabular-nums">
                            {confirmedBooking.checkInDate} → {confirmedBooking.checkOutDate} ·{' '}
                            {confirmedBooking.nights} nights
                          </p>
                          <p className="text-xs text-[#7A1F2B] mt-0.5">
                            Check-In: {confirmedBooking.checkInTime || '12:00 PM (Standard)'} ·
                            Check-Out: {confirmedBooking.checkOutTime || '11:00 AM (Standard)'}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums font-medium">
                          {formatINR(confirmedBooking.roomTotal)}
                        </span>
                      </div>
                    )}

                    {confirmedBooking.hasTable && (
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-semibold text-[#1C1917]">
                            Table {confirmedBooking.tableLabel}
                          </p>
                          <p className="text-xs text-[#6B635B]">
                            {confirmedBooking.diningDate} · {confirmedBooking.timeSlot} ·{' '}
                            {confirmedBooking.partySize} Diners
                          </p>
                          {confirmedBooking.preOrderCount > 0 && (
                            <p className="text-xs text-[#7A1F2B] mt-1">
                              {confirmedBooking.preOrderCount} pre-ordered dishes queued for arrival
                            </p>
                          )}
                        </div>
                        <span className="font-mono tabular-nums font-medium">
                          {confirmedBooking.diningTotal > 0
                            ? formatINR(confirmedBooking.diningTotal)
                            : 'Table Hold'}
                        </span>
                      </div>
                    )}

                    <div className="border-t border-[#1C1917]/10 pt-3 flex items-center justify-between font-semibold text-base">
                      <span>Consolidated Total (incl. GST)</span>
                      <span className="font-mono tabular-nums text-[#7A1F2B]">
                        {formatINR(confirmedBooking.grandTotal)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        onViewMyBookings();
                      }}
                      className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-[#7A1F2B] hover:bg-[#621722] rounded-lg cursor-pointer"
                    >
                      View in My Bookings
                    </button>
                    <button
                      type="button"
                      onClick={handleClose}
                      className="px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-[#F2EDE4] hover:bg-[#E7E0D3] rounded-lg cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </motion.div>
              ) : !hasAnySelection ? (
                <div className="bg-white border border-[#1C1917]/10 rounded-2xl p-8 text-center my-8">
                  <p className="font-display text-2xl font-semibold text-[#1C1917] mb-2">
                    Your Itinerary is Empty
                  </p>
                  <p className="text-sm text-[#6B635B] leading-relaxed mb-5">
                    Select a heritage suite, pick a courtyard or alcove table on the floor plan, or
                    combine both into a single unified stay &amp; dining pass.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-[#7A1F2B] rounded-lg cursor-pointer"
                  >
                    Explore Suites &amp; Tables
                  </button>
                </div>
              ) : (
                <form id="unified-checkout-form" onSubmit={handleConfirmBooking} className="space-y-6">
                  {/* 1. Hotel Stay Block */}
                  {selectedRoom && (
                    <div className="bg-white border border-[#1C1917]/10 rounded-xl p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <BedDouble className="w-5 h-5 text-[#7A1F2B] mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#6B635B]">Hotel Accommodation</p>
                            <h3 className="font-display text-xl font-semibold text-[#1C1917] leading-snug">
                              {selectedRoom.name}
                            </h3>
                            <p className="text-xs text-[#6B635B] font-mono tabular-nums mt-1">
                              {criteria.checkInDate} → {criteria.checkOutDate} · {nights}{' '}
                              {nights === 1 ? 'night' : 'nights'} · {criteria.roomGuests} guests
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label="Remove suite"
                          onClick={onClearRoom}
                          className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#6B635B] hover:text-[#7A1F2B] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="mt-3.5 pt-3.5 border-t border-[#1C1917]/8">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="min-w-0">
                            <label
                              htmlFor="hotel-checkin-time"
                              className="block text-xs font-medium text-[#6B635B] mb-1.5"
                            >
                              Hotel Check-In Time
                            </label>
                            <div className="relative">
                              <Clock className="w-4 h-4 text-[#7A1F2B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <select
                                id="hotel-checkin-time"
                                value={criteria.checkInTime}
                                onChange={(e) => onChangeCheckInTime(e.target.value)}
                                className="w-full min-w-0 min-h-[44px] pl-9 pr-3 py-2 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg text-[#1C1917] focus:outline-none focus:border-[#7A1F2B] cursor-pointer"
                              >
                                {HOTEL_CHECK_IN_TIMES.map((slot) => (
                                  <option key={slot} value={slot}>
                                    {slot}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="min-w-0">
                            <label
                              htmlFor="hotel-checkout-time"
                              className="block text-xs font-medium text-[#6B635B] mb-1.5"
                            >
                              Hotel Check-Out Time
                            </label>
                            <div className="relative">
                              <Clock className="w-4 h-4 text-[#7A1F2B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <select
                                id="hotel-checkout-time"
                                value={criteria.checkOutTime}
                                onChange={(e) => onChangeCheckOutTime(e.target.value)}
                                className="w-full min-w-0 min-h-[44px] pl-9 pr-3 py-2 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg text-[#1C1917] focus:outline-none focus:border-[#7A1F2B] cursor-pointer"
                              >
                                {HOTEL_CHECK_OUT_TIMES.map((slot) => (
                                  <option key={slot} value={slot}>
                                    {slot}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                        <p className="text-[11px] text-[#6B635B] mt-2">
                          Standard check-in is 12:00 PM and check-out is 11:00 AM; early or late
                          timings are subject to suite readiness.
                        </p>
                      </div>
                      <div className="mt-3 pt-3 border-t border-[#1C1917]/8 flex items-center justify-between text-sm">
                        <span className="text-[#6B635B]">
                          {formatINR(selectedRoom.pricePerNight)} × {nights} nights
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-[#1C1917]">
                          {formatINR(roomTotal)}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* 2. Restaurant Table & Pre-Order Block */}
                  {selectedTable ? (
                    <div className="bg-white border border-[#1C1917]/10 rounded-xl p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <UtensilsCrossed className="w-5 h-5 text-[#7A1F2B] mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#6B635B]">
                              Restaurant Table Reservation
                            </p>
                            <h3 className="font-display text-xl font-semibold text-[#1C1917] leading-snug">
                              Table {selectedTable.tableNumber} · {selectedTable.zoneLabel}
                            </h3>
                            <p className="text-xs text-[#6B635B] mt-1">
                              {criteria.diningDate} · {criteria.timeSlot} · {criteria.partySize}{' '}
                              diners
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label="Remove table"
                          onClick={onClearTable}
                          className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#6B635B] hover:text-[#7A1F2B] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {preOrderItems.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-[#1C1917]/8 space-y-3">
                          <p className="text-xs font-semibold text-[#1C1917]">
                            Pre-Ordered Cuisine ({preOrderCount})
                          </p>
                          {preOrderItems.map((item) => (
                            <div
                              key={item.itemId}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                            >
                              <span className="text-[#1C1917] sm:truncate flex-1 leading-snug">
                                {item.name}
                              </span>
                              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    aria-label={`Remove one ${item.name}`}
                                    onClick={() =>
                                      onUpdateDishQty(
                                        {
                                          id: item.itemId,
                                          name: item.name,
                                          price: item.price,
                                          dietary: item.dietary,
                                          course: 'mains',
                                          description: '',
                                          prepMinutes: 15,
                                          signature: false,
                                          available: true,
                                        },
                                        -1,
                                      )
                                    }
                                    className="w-8 h-8 sm:w-7 sm:h-7 rounded bg-[#F2EDE4] flex items-center justify-center cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="font-mono tabular-nums text-xs w-5 text-center">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Add one more ${item.name}`}
                                    onClick={() =>
                                      onUpdateDishQty(
                                        {
                                          id: item.itemId,
                                          name: item.name,
                                          price: item.price,
                                          dietary: item.dietary,
                                          course: 'mains',
                                          description: '',
                                          prepMinutes: 15,
                                          signature: false,
                                          available: true,
                                        },
                                        1,
                                      )
                                    }
                                    className="w-8 h-8 sm:w-7 sm:h-7 rounded bg-[#F2EDE4] flex items-center justify-center cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <span className="font-mono tabular-nums text-xs font-medium w-16 text-right">
                                  {formatINR(item.price * item.quantity)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    preOrderItems.length > 0 && (
                      <div className="bg-[#F2EDE4] border border-[#B58938]/40 rounded-xl p-4 text-xs text-[#1C1917]">
                        You have {preOrderCount} dishes selected. Pick a dining table on the floor
                        plan to include pre-ordered dishes in this checkout.
                      </div>
                    )
                  )}

                  {/* 3. Unified Totals */}
                  <div className="bg-white border border-[#1C1917]/10 rounded-xl p-5 space-y-2 text-sm">
                    {selectedRoom && (
                      <div className="flex justify-between text-[#6B635B]">
                        <span>Accommodation Subtotal</span>
                        <span className="font-mono tabular-nums text-[#1C1917]">
                          {formatINR(roomTotal)}
                        </span>
                      </div>
                    )}
                    {selectedTable && (
                      <div className="flex justify-between text-[#6B635B]">
                        <span>Dining Pre-Order ({preOrderCount} items)</span>
                        <span className="font-mono tabular-nums text-[#1C1917]">
                          {formatINR(diningTotal)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#6B635B]">
                      <span>Hospitality GST &amp; Service Taxes</span>
                      <span className="font-mono tabular-nums text-[#1C1917]">
                        {formatINR(selectedTable ? taxesTotal : roomGst)}
                      </span>
                    </div>
                    <div className="border-t border-[#1C1917]/10 pt-2.5 flex justify-between font-semibold text-base text-[#1C1917]">
                      <span>Payable at GD Palace Check-In</span>
                      <span className="font-mono tabular-nums text-[#7A1F2B]">
                        {formatINR(selectedTable ? grandTotal : roomTotal + roomGst)}
                      </span>
                    </div>
                  </div>

                  {/* 4. Guest Details & Auth */}
                  <div className="bg-white border border-[#1C1917]/10 rounded-xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#1C1917]">Guest Verification</h3>
                      {user ? (
                        <span className="text-xs text-emerald-700 font-medium break-all">
                          Signed in as {user.email}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={signInWithGoogle}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A1F2B] hover:underline cursor-pointer"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          Sign in with Google
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#6B635B] mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={VALIDATION_LIMITS.GUEST_NAME_MAX}
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="e.g. Subham Mohanty"
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg focus:outline-none focus:border-[#7A1F2B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#6B635B] mb-1">
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={18}
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        placeholder="+91 98610 12345"
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg font-mono focus:outline-none focus:border-[#7A1F2B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#6B635B] mb-1">
                        Arrival Timing or Dietary Notes (Optional)
                      </label>
                      <textarea
                        rows={2}
                        maxLength={VALIDATION_LIMITS.SPECIAL_REQUESTS_MAX}
                        value={specialRequests}
                        onChange={(e) => setSpecialRequests(e.target.value)}
                        placeholder="Early check-in request, spice preference, anniversary note..."
                        className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg focus:outline-none focus:border-[#7A1F2B]"
                      />
                    </div>
                  </div>

                  {(formError || authError) && (
                    <div className="bg-red-50 border border-red-200 text-red-800 text-xs rounded-xl p-3.5">
                      {formError || authError}
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* Sticky Footer Submit */}
            {hasAnySelection && !confirmedBooking && (
              <div className="px-4 sm:px-6 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white border-t border-[#1C1917]/10 shrink-0">
                <button
                  type="submit"
                  form="unified-checkout-form"
                  disabled={submitting}
                  className="w-full min-h-[48px] py-3 px-5 text-sm font-medium text-white bg-[#7A1F2B] hover:bg-[#621722] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Confirming Reservation...'
                    : user
                      ? `Confirm Unified Booking · ${formatINR(
                          selectedTable ? grandTotal : roomTotal + roomGst,
                        )}`
                      : 'Sign In with Google & Confirm Booking'}
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
