import React, { useCallback, useEffect, useState } from 'react';
import { BedDouble, CalendarCheck, LogIn, RefreshCw, UtensilsCrossed } from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { motion } from 'motion/react';
import { useFirebase } from '../context/FirebaseContext';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { BookingStatus, UnifiedBooking, formatINR } from '../types';

interface MyBookingsViewProps {
  onExplorePortal: () => void;
  onBookingCancelled: () => void;
}

const STATUS_LABELS: Record<BookingStatus, { label: string; style: string }> = {
  confirmed: { label: 'Confirmed', style: 'text-emerald-800 bg-emerald-50 border-emerald-200' },
  checked_in: { label: 'Checked In', style: 'text-amber-800 bg-amber-50 border-amber-200' },
  seated: { label: 'Seated at Table', style: 'text-sky-800 bg-sky-50 border-sky-200' },
  completed: { label: 'Completed', style: 'text-[#6B635B] bg-[#F2EDE4] border-[#1C1917]/15' },
  cancelled: { label: 'Cancelled', style: 'text-red-800 bg-red-50 border-red-200' },
};

export const MyBookingsView: React.FC<MyBookingsViewProps> = ({
  onExplorePortal,
  onBookingCancelled,
}) => {
  const { user, authReady, signInWithGoogle, signOutUser } = useFirebase();
  const [bookings, setBookings] = useState<UnifiedBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!authReady || !user) {
      setBookings([]);
      return;
    }
    setLoading(true);
    const path = 'bookings';
    try {
      const q = query(
        collection(db, path),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(30),
      );
      const snap = await getDocs(q);
      setBookings(snap.docs.map((d) => d.data() as UnifiedBooking));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    } finally {
      setLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancelBooking = async (booking: UnifiedBooking) => {
    if (!user || booking.status !== 'confirmed') return;
    setCancellingId(booking.id);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', booking.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      if (booking.hasTable && booking.tableSlotKey) {
        batch.delete(doc(db, 'tableSlots', booking.tableSlotKey));
      }
      await batch.commit();
      await loadBookings();
      onBookingCancelled();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
    } finally {
      setCancellingId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center text-sm text-[#6B635B]">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-20">
        <div className="bg-white border border-[#1C1917]/10 rounded-2xl p-8 sm:p-12 text-center shadow-xs">
          <CalendarCheck className="w-10 h-10 text-[#7A1F2B] mx-auto mb-4" />
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mb-3">
            Your GD Palace Reservations
          </h1>
          <p className="text-sm text-[#6B635B] max-w-md mx-auto mb-7 leading-relaxed">
            Sign in with Google to access your unified stay and restaurant table passes, view
            pre-ordered dishes, or manage upcoming arrivals in Jatani.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#7A1F2B] hover:bg-[#621722] rounded-xl transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Sign In with Google
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-5 border-b border-[#1C1917]/10">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            My Reservations
          </h1>
          <p className="text-xs text-[#6B635B] mt-1">
            Signed in as {user.email} · GD Palace Unified Passes
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadBookings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#1C1917]/15 rounded-lg hover:bg-[#F2EDE4] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={signOutUser}
            className="px-3.5 py-2 text-xs font-medium text-[#6B635B] hover:text-[#1C1917] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((skeleton) => (
            <div
              key={skeleton}
              className="h-36 bg-white border border-[#1C1917]/10 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white border border-[#1C1917]/10 rounded-2xl p-10 text-center">
          <p className="font-display text-2xl font-semibold text-[#1C1917] mb-2">
            No Reservations Yet
          </p>
          <p className="text-sm text-[#6B635B] mb-6">
            Book a heritage suite, reserve a courtyard table, or combine both in one unified
            checkout.
          </p>
          <button
            type="button"
            onClick={onExplorePortal}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#7A1F2B] hover:bg-[#621722] rounded-lg cursor-pointer"
          >
            Book Stay or Table
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((bk) => {
            const statusMeta = STATUS_LABELS[bk.status];
            return (
              <motion.article
                key={bk.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-[#1C1917]/10 rounded-2xl p-4 sm:p-6 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1C1917]/8">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-base font-bold text-[#1C1917]">
                      {bk.bookingRef}
                    </span>
                    <span className="text-xs text-[#6B635B]">
                      {bk.bookingType === 'combo'
                        ? 'Combined Stay + Dining'
                        : bk.bookingType === 'room'
                          ? 'Hotel Stay'
                          : 'Dining Reservation'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
                    <span
                      className={`text-xs font-medium px-2.5 py-1 rounded border ${statusMeta.style}`}
                    >
                      {statusMeta.label}
                    </span>
                    <span className="font-mono tabular-nums text-base font-semibold text-[#7A1F2B]">
                      {formatINR(bk.grandTotal)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 text-sm">
                  {bk.hasRoom && (
                    <div className="flex items-start gap-3">
                      <BedDouble className="w-4 h-4 text-[#7A1F2B] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-[#1C1917]">{bk.roomName}</p>
                        <p className="text-xs text-[#6B635B] font-mono tabular-nums mt-0.5">
                          {bk.checkInDate} → {bk.checkOutDate} · {bk.nights} nights ·{' '}
                          {bk.roomGuests} guests
                        </p>
                        <p className="text-xs text-[#7A1F2B] mt-0.5">
                          Check-In: {bk.checkInTime || '12:00 PM (Standard)'} · Check-Out:{' '}
                          {bk.checkOutTime || '11:00 AM (Standard)'}
                        </p>
                      </div>
                    </div>
                  )}

                  {bk.hasTable && (
                    <div className="flex items-start gap-3">
                      <UtensilsCrossed className="w-4 h-4 text-[#7A1F2B] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-[#1C1917]">Table {bk.tableLabel}</p>
                        <p className="text-xs text-[#6B635B] mt-0.5">
                          {bk.diningDate} · {bk.timeSlot} · {bk.partySize} diners
                        </p>
                        {bk.preOrderItems.length > 0 && (
                          <p className="text-xs text-[#6B635B] mt-1">
                            Pre-order:{' '}
                            {bk.preOrderItems.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {bk.status === 'confirmed' && (
                  <div className="mt-4 pt-3 border-t border-[#1C1917]/8 flex justify-end">
                    <button
                      type="button"
                      disabled={cancellingId === bk.id}
                      onClick={() => handleCancelBooking(bk)}
                      className="px-3 py-2 min-h-[40px] text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg hover:text-red-900 disabled:opacity-50 cursor-pointer"
                    >
                      {cancellingId === bk.id ? 'Cancelling...' : 'Cancel Reservation'}
                    </button>
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
};
