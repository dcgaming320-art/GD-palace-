import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BedDouble,
  Check,
  ClipboardList,
  Database,
  LogIn,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  UtensilsCrossed,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { useFirebase } from '../context/FirebaseContext';
import { getMenuItemImage } from '../data/defaultCatalog';
import { BOOTSTRAP_ADMIN_EMAIL, OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  BookingStatus,
  DietaryType,
  DiningTable,
  MenuCourse,
  MenuItem,
  Room,
  RoomCategory,
  TIME_SLOTS,
  TableSlotLock,
  UnifiedBooking,
  formatINR,
} from '../types';

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

interface AdminDashboardProps {
  onSlotsChanged?: () => void;
}

type AdminTab = 'bookings' | 'rooms' | 'dining';

const BOOKING_FILTERS: { id: 'all' | BookingStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'checked_in', label: 'Checked In' },
  { id: 'seated', label: 'Seated' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onSlotsChanged }) => {
  const {
    user,
    authReady,
    isAdmin,
    rooms,
    tables,
    menuItems,
    cloudCatalogSeeded,
    signInWithGoogle,
    signOutUser,
    refreshCatalog,
    seedDefaultCatalog,
    fetchOccupiedSlots,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [bookings, setBookings] = useState<UnifiedBooking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<UnifiedBooking | null>(null);
  const [staffNotesDraft, setStaffNotesDraft] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Live Dining Floor Plan Slot View State
  const [adminDiningDate, setAdminDiningDate] = useState<string>(getTodayIso);
  const [adminTimeSlot, setAdminTimeSlot] = useState<string>('all');
  const [adminSlotLocks, setAdminSlotLocks] = useState<TableSlotLock[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Add Room Form State
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomCategory, setNewRoomCategory] = useState<RoomCategory>('deluxe');
  const [newRoomPrice, setNewRoomPrice] = useState('5200');
  const [newRoomGuests, setNewRoomGuests] = useState('3');
  const [newRoomSqFt, setNewRoomSqFt] = useState('460');
  const [newRoomTagline, setNewRoomTagline] = useState('');

  // Add Menu Dish Form State
  const [showAddDish, setShowAddDish] = useState(false);
  const [newDishName, setNewDishName] = useState('');
  const [newDishCourse, setNewDishCourse] = useState<MenuCourse>('mains');
  const [newDishDietary, setNewDishDietary] = useState<DietaryType>('veg');
  const [newDishPrice, setNewDishPrice] = useState('380');
  const [newDishDesc, setNewDishDesc] = useState('');

  const loadAdminSlotLocks = useCallback(async () => {
    if (!authReady || !user || !isAdmin || !adminDiningDate) return;
    setLoadingSlots(true);
    try {
      const locks = await fetchOccupiedSlots(adminDiningDate);
      setAdminSlotLocks(locks);
    } finally {
      setLoadingSlots(false);
    }
  }, [authReady, user, isAdmin, adminDiningDate, fetchOccupiedSlots]);

  const loadAllBookings = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setLoadingBookings(true);
    const path = 'bookings';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
      const snap = await getDocs(q);
      setBookings(snap.docs.map((d) => d.data() as UnifiedBooking));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    } finally {
      setLoadingBookings(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    loadAllBookings();
  }, [loadAllBookings]);

  useEffect(() => {
    loadAdminSlotLocks();
  }, [loadAdminSlotLocks]);

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedDefaultCatalog();
    } finally {
      setSeeding(false);
    }
  };

  const handleTransitionStatus = async (booking: UnifiedBooking, nextStatus: BookingStatus) => {
    setActionBusyId(booking.id);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', booking.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      if (
        (nextStatus === 'cancelled' || nextStatus === 'completed') &&
        booking.hasTable &&
        booking.tableSlotKey
      ) {
        batch.delete(doc(db, 'tableSlots', booking.tableSlotKey));
      }
      await batch.commit();
      await Promise.all([loadAllBookings(), loadAdminSlotLocks()]);
      onSlotsChanged?.();
      if (selectedBooking?.id === booking.id) {
        setSelectedBooking({ ...booking, status: nextStatus });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleReleaseTableSlot = async (
    slotLock?: TableSlotLock,
    linkedBooking?: UnifiedBooking,
  ) => {
    const busyKey = slotLock?.slotKey || linkedBooking?.id || 'release';
    setActionBusyId(busyKey);
    try {
      if (
        linkedBooking &&
        linkedBooking.status !== 'cancelled' &&
        linkedBooking.status !== 'completed'
      ) {
        const batch = writeBatch(db);
        batch.update(doc(db, 'bookings', linkedBooking.id), {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        });
        const keyToDelete = slotLock?.slotKey || linkedBooking.tableSlotKey;
        if (keyToDelete) {
          batch.delete(doc(db, 'tableSlots', keyToDelete));
        }
        await batch.commit();
      } else if (slotLock?.slotKey) {
        await deleteDoc(doc(db, 'tableSlots', slotLock.slotKey));
      }
      await Promise.all([loadAllBookings(), loadAdminSlotLocks()]);
      onSlotsChanged?.();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tableSlots/${busyKey}`);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedBooking) return;
    setActionBusyId(selectedBooking.id);
    try {
      const cleanNotes = staffNotesDraft.trim().slice(0, 300);
      await updateDoc(doc(db, 'bookings', selectedBooking.id), {
        adminNotes: cleanNotes,
        updatedAt: serverTimestamp(),
      });
      await loadAllBookings();
      setSelectedBooking({ ...selectedBooking, adminNotes: cleanNotes });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${selectedBooking.id}`);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleToggleRoomAvailability = async (room: Room) => {
    try {
      if (!cloudCatalogSeeded) await seedDefaultCatalog();
      await updateDoc(doc(db, 'rooms', room.id), {
        available: !room.available,
        updatedAt: serverTimestamp(),
      });
      await refreshCatalog();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `rooms/${room.id}`);
    }
  };

  const handleUpdateRoomPrice = async (room: Room, nextPrice: number) => {
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) return;
    try {
      if (!cloudCatalogSeeded) await seedDefaultCatalog();
      await updateDoc(doc(db, 'rooms', room.id), {
        pricePerNight: nextPrice,
        updatedAt: serverTimestamp(),
      });
      await refreshCatalog();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `rooms/${room.id}`);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    const roomId = `room-${Date.now().toString(36)}`;
    const payload: Room = {
      id: roomId,
      name: newRoomName.trim().slice(0, 100),
      category: newRoomCategory,
      tagline:
        newRoomTagline.trim().slice(0, 160) || 'Heritage accommodation at GD Palace, Jatani',
      description:
        newRoomTagline.trim().slice(0, 600) ||
        'Thoughtfully appointed heritage guest room with breakfast and courtyard access.',
      pricePerNight: Math.max(500, Number(newRoomPrice) || 4900),
      maxGuests: Math.min(10, Math.max(1, Number(newRoomGuests) || 2)),
      sizeSqFt: Math.max(150, Number(newRoomSqFt) || 420),
      amenities: ['King Bed', 'Complimentary Breakfast', 'High-Speed Wi-Fi'],
      imageUrl: '/src/assets/images/room_jatani_heritage_deluxe_1796996470748.jpg',
      available: true,
      totalUnits: 2,
    };
    try {
      if (!cloudCatalogSeeded) await seedDefaultCatalog();
      await setDoc(doc(db, 'rooms', roomId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      setNewRoomName('');
      setNewRoomTagline('');
      setShowAddRoom(false);
      await refreshCatalog();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `rooms/${roomId}`);
    }
  };

  const handleToggleDishAvailability = async (item: MenuItem) => {
    try {
      if (!cloudCatalogSeeded) await seedDefaultCatalog();
      await updateDoc(doc(db, 'menuItems', item.id), {
        available: !item.available,
      });
      await refreshCatalog();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `menuItems/${item.id}`);
    }
  };

  const handleToggleTableActive = async (table: DiningTable) => {
    try {
      if (!cloudCatalogSeeded) await seedDefaultCatalog();
      await updateDoc(doc(db, 'tables', table.id), {
        active: !table.active,
      });
      await refreshCatalog();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tables/${table.id}`);
    }
  };

  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDishName.trim()) return;
    const itemId = `menu-${Date.now().toString(36)}`;
    const payload: MenuItem = {
      id: itemId,
      name: newDishName.trim().slice(0, 100),
      course: newDishCourse,
      dietary: newDishDietary,
      description:
        newDishDesc.trim().slice(0, 240) || 'Freshly prepared signature recipe from GD Palace kitchen.',
      price: Math.max(50, Number(newDishPrice) || 350),
      prepMinutes: 20,
      signature: false,
      available: true,
      imageUrl: getMenuItemImage({ id: itemId, course: newDishCourse }),
    };
    try {
      if (!cloudCatalogSeeded) await seedDefaultCatalog();
      await setDoc(doc(db, 'menuItems', itemId), payload);
      setNewDishName('');
      setNewDishDesc('');
      setShowAddDish(false);
      await refreshCatalog();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `menuItems/${itemId}`);
    }
  };

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          b.bookingRef.toLowerCase().includes(q) ||
          b.guestName.toLowerCase().includes(q) ||
          b.guestPhone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bookings, statusFilter, searchTerm]);

  const kpis = useMemo(() => {
    const active = bookings.filter((b) => b.status !== 'cancelled');
    const revenue = active.reduce((s, b) => s + b.grandTotal, 0);
    const checkedIn = bookings.filter((b) => b.status === 'checked_in').length;
    const seatedOrPendingTables = bookings.filter(
      (b) =>
        b.hasTable &&
        (b.status === 'confirmed' || b.status === 'checked_in' || b.status === 'seated'),
    ).length;
    return {
      totalActive: active.length,
      checkedIn,
      tableReservations: seatedOrPendingTables,
      revenue,
    };
  }, [bookings]);

  const tableReservationsByTableId = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        timeSlot: string;
        slotLock?: TableSlotLock;
        booking?: UnifiedBooking;
      }[]
    >();

    const activeTableBookings = bookings.filter(
      (b) =>
        b.hasTable &&
        b.diningDate === adminDiningDate &&
        (b.status === 'confirmed' || b.status === 'checked_in' || b.status === 'seated'),
    );

    const addEntry = (
      tableId: string,
      entry: {
        key: string;
        timeSlot: string;
        slotLock?: TableSlotLock;
        booking?: UnifiedBooking;
      },
    ) => {
      if (adminTimeSlot !== 'all' && entry.timeSlot !== adminTimeSlot) return;
      const list = map.get(tableId) || [];
      const existing = list.find(
        (item) =>
          (entry.slotLock && item.slotLock?.slotKey === entry.slotLock.slotKey) ||
          (entry.booking && item.booking?.id === entry.booking.id) ||
          item.timeSlot === entry.timeSlot,
      );
      if (existing) {
        if (entry.slotLock && !existing.slotLock) existing.slotLock = entry.slotLock;
        if (entry.booking && !existing.booking) existing.booking = entry.booking;
      } else {
        list.push(entry);
      }
      map.set(tableId, list);
    };

    for (const lock of adminSlotLocks) {
      if (lock.diningDate !== adminDiningDate) continue;
      const linked = activeTableBookings.find(
        (b) => b.id === lock.bookingId || b.tableSlotKey === lock.slotKey,
      );
      addEntry(lock.tableId, {
        key: lock.slotKey,
        timeSlot: lock.timeSlot,
        slotLock: lock,
        booking: linked,
      });
    }

    for (const bk of activeTableBookings) {
      const matchingLock = adminSlotLocks.find(
        (l) => l.bookingId === bk.id || l.slotKey === bk.tableSlotKey,
      );
      addEntry(bk.tableId, {
        key: bk.tableSlotKey || bk.id,
        timeSlot: bk.timeSlot,
        slotLock: matchingLock,
        booking: bk,
      });
    }

    return map;
  }, [adminDiningDate, adminTimeSlot, adminSlotLocks, bookings]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-sm text-[#6B635B]">
        Initializing admin workspace...
      </div>
    );
  }

  if (!user) {
    return (
      <section className="max-w-xl mx-auto px-4 py-20">
        <div className="bg-white border border-neutral-200 rounded-2xl p-8 sm:p-10 text-center">
          <ClipboardList className="w-9 h-9 text-[#7A1F2B] mx-auto mb-4" />
          <h1 className="font-display text-3xl font-semibold text-[#1C1917] mb-2">
            GD Palace Admin Operations
          </h1>
          <p className="text-sm text-[#6B635B] mb-6 leading-relaxed">
            Sign in with your authorized palace administrator Google account (
            <span className="font-mono text-xs text-[#1C1917]">{BOOTSTRAP_ADMIN_EMAIL}</span>) to
            manage check-ins, seating, rooms, and menus.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#7A1F2B] hover:bg-[#621722] rounded-xl cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Admin Google Sign-In
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-xl mx-auto px-4 py-20">
        <div className="bg-white border border-red-200 rounded-2xl p-8 text-center">
          <ShieldAlert className="w-9 h-9 text-red-700 mx-auto mb-3" />
          <h1 className="font-display text-2xl font-semibold text-[#1C1917] mb-2">
            Admin Access Restricted
          </h1>
          <p className="text-sm text-[#6B635B] mb-6">
            Signed in as <strong className="text-[#1C1917]">{user.email}</strong>. This account
            does not have GD Palace staff permissions.
          </p>
          <button
            type="button"
            onClick={signOutUser}
            className="px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-[#F2EDE4] hover:bg-[#E7E0D3] rounded-lg cursor-pointer"
          >
            Switch Account
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] text-[#0F172A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-200">
          <div>
            <p className="text-xs text-neutral-500">
              GD Palace Jatani / Operations Console
            </p>
            <h1 className="text-2xl font-display font-semibold text-neutral-900">
              Front Desk, Suites &amp; Kitchen Control
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                loadAllBookings();
                loadAdminSlotLocks();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-neutral-200 rounded-lg hover:bg-neutral-50 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingBookings || loadingSlots ? 'animate-spin' : ''}`}
              />
              Sync
            </button>
            <button
              type="button"
              onClick={signOutUser}
              className="px-3.5 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Cloud Catalog Init Banner */}
        {!cloudCatalogSeeded && (
          <div className="mt-5 bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-amber-950">
                  Initialize Cloud Palace Catalog
                </p>
                <p className="text-xs text-amber-800">
                  Publish default GD Palace rooms, 9 floor-plan tables, and Odisha menu dishes to
                  Firestore so guests can place live bookings.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedCatalog}
              className="px-4 py-2 text-xs font-medium text-white bg-[#7A1F2B] hover:bg-[#621722] rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {seeding ? 'Publishing...' : 'Publish Default Catalog'}
            </button>
          </div>
        )}

        {/* Workspace Layout: Sidebar + Main Viewport */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
          {/* Sidebar */}
          <aside className="lg:col-span-3 space-y-3">
            <div className="bg-white border border-neutral-200 rounded-xl p-1.5 sm:p-2 grid grid-cols-3 lg:grid-cols-1 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('bookings')}
                className={`w-full flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-1.5 sm:gap-2.5 px-2 sm:px-3.5 min-h-[44px] py-2 text-[11px] sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'bookings'
                    ? 'bg-[#7A1F2B] text-white'
                    : 'text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span className="truncate">Bookings</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('rooms')}
                className={`w-full flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-1.5 sm:gap-2.5 px-2 sm:px-3.5 min-h-[44px] py-2 text-[11px] sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'rooms'
                    ? 'bg-[#7A1F2B] text-white'
                    : 'text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                <BedDouble className="w-4 h-4 shrink-0" />
                <span className="truncate">Rooms</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('dining')}
                className={`w-full flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-1.5 sm:gap-2.5 px-2 sm:px-3.5 min-h-[44px] py-2 text-[11px] sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'dining'
                    ? 'bg-[#7A1F2B] text-white'
                    : 'text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                <UtensilsCrossed className="w-4 h-4 shrink-0" />
                <span className="truncate">Menu &amp; Tables</span>
              </button>
            </div>

            {/* Compact KPI Strip */}
            <div className="bg-white border border-neutral-200 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-3 lg:gap-4">
              <div className="col-span-2 sm:col-span-1">
                <p className="text-xs text-neutral-500">Confirmed Revenue</p>
                <p className="font-mono tabular-nums text-xl font-semibold text-neutral-900">
                  {formatINR(kpis.revenue)}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-3 lg:col-span-1 grid grid-cols-3 gap-2 pt-2 sm:pt-0 lg:pt-3 border-t sm:border-t-0 lg:border-t border-neutral-100">
                <div>
                  <p className="text-[11px] text-neutral-500">Active</p>
                  <p className="font-mono tabular-nums text-base font-semibold">{kpis.totalActive}</p>
                </div>
                <div>
                  <p className="text-[11px] text-neutral-500">Checked In</p>
                  <p className="font-mono tabular-nums text-base font-semibold">{kpis.checkedIn}</p>
                </div>
                <div>
                  <p className="text-[11px] text-neutral-500">Tables</p>
                  <p className="font-mono tabular-nums text-base font-semibold">
                    {kpis.tableReservations}
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content Viewport */}
          <div className="lg:col-span-9 min-w-0">
            {activeTab === 'bookings' && (
              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                {/* Filter & Search Toolbar */}
                <div className="p-3 sm:p-4 border-b border-neutral-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-lg max-w-full">
                    {BOOKING_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setStatusFilter(f.id)}
                        className={`px-2.5 min-h-[34px] py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          statusFilter === f.id
                            ? 'bg-white text-neutral-900 shadow-xs'
                            : 'text-neutral-600 hover:text-neutral-900'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full md:w-64">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search ref, guest, phone..."
                      className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-base sm:text-sm bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:border-[#7A1F2B]"
                    />
                  </div>
                </div>

                {/* High-Density Bookings Table (Tablet/Desktop) & Cards (Phone) */}
                {loadingBookings ? (
                  <div className="p-8 text-center text-sm text-neutral-500">
                    Loading unified reservations...
                  </div>
                ) : filteredBookings.length === 0 ? (
                  <div className="p-10 text-center">
                    <p className="text-sm font-medium text-neutral-800 mb-1">
                      No matching reservations found
                    </p>
                    <p className="text-xs text-neutral-500">
                      New guest room and dining bookings appear here immediately.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Mobile Card List */}
                    <div className="md:hidden divide-y divide-neutral-100">
                      {filteredBookings.map((bk) => (
                        <div
                          key={bk.id}
                          onClick={() => {
                            setSelectedBooking(bk);
                            setStaffNotesDraft(bk.adminNotes || '');
                          }}
                          className="p-4 space-y-2.5 hover:bg-neutral-50 active:bg-neutral-100 transition-colors cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-mono text-xs font-bold text-neutral-900">
                                {bk.bookingRef}
                              </p>
                              <p className="font-medium text-sm text-neutral-900 truncate">
                                {bk.guestName}
                              </p>
                              <p className="text-xs text-neutral-500 font-mono tabular-nums">
                                {bk.guestPhone}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-mono tabular-nums text-sm font-semibold text-neutral-900">
                                {formatINR(bk.grandTotal)}
                              </p>
                              <p className="text-[11px] capitalize font-medium text-[#7A1F2B] mt-0.5">
                                {bk.status.replace('_', ' ')}
                              </p>
                            </div>
                          </div>

                          <div className="text-xs text-neutral-600 space-y-0.5">
                            {bk.hasRoom && (
                              <p>
                                {bk.roomName} · In {bk.checkInTime || '12:00 PM (Standard)'} / Out{' '}
                                {bk.checkOutTime || '11:00 AM (Standard)'}
                              </p>
                            )}
                            {bk.hasTable && (
                              <p>
                                Table {bk.tableLabel} · {bk.diningDate} · {bk.timeSlot}
                              </p>
                            )}
                          </div>

                          <div
                            className="flex flex-wrap gap-2 pt-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {bk.status === 'confirmed' && bk.hasRoom && (
                              <button
                                type="button"
                                disabled={actionBusyId === bk.id}
                                onClick={() => handleTransitionStatus(bk, 'checked_in')}
                                className="px-3 min-h-[36px] text-xs font-medium bg-amber-600 text-white rounded-lg cursor-pointer"
                              >
                                Check In
                              </button>
                            )}
                            {(bk.status === 'confirmed' || bk.status === 'checked_in') &&
                              bk.hasTable && (
                                <button
                                  type="button"
                                  disabled={actionBusyId === bk.id}
                                  onClick={() => handleTransitionStatus(bk, 'seated')}
                                  className="px-3 min-h-[36px] text-xs font-medium bg-sky-700 text-white rounded-lg cursor-pointer"
                                >
                                  Seat
                                </button>
                              )}
                            {(bk.status === 'checked_in' || bk.status === 'seated') && (
                              <button
                                type="button"
                                disabled={actionBusyId === bk.id}
                                onClick={() => handleTransitionStatus(bk, 'completed')}
                                className="px-3 min-h-[36px] text-xs font-medium bg-emerald-700 text-white rounded-lg cursor-pointer"
                              >
                                Complete
                              </button>
                            )}
                            {bk.status !== 'cancelled' && bk.status !== 'completed' && (
                              <button
                                type="button"
                                disabled={actionBusyId === bk.id}
                                onClick={() => handleTransitionStatus(bk, 'cancelled')}
                                className="px-3 min-h-[36px] text-xs font-medium text-red-700 bg-red-50 rounded-lg cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop / Landscape Tablet Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-neutral-200 bg-neutral-50 text-xs text-neutral-500">
                          <th className="py-2.5 px-4 font-medium">Reference</th>
                          <th className="py-2.5 px-4 font-medium">Guest</th>
                          <th className="py-2.5 px-4 font-medium">Stay / Table</th>
                          <th className="py-2.5 px-4 font-medium">Status</th>
                          <th className="py-2.5 px-4 font-medium text-right">Total</th>
                          <th className="py-2.5 px-4 font-medium text-right">Workflow</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {filteredBookings.map((bk) => (
                          <tr
                            key={bk.id}
                            onClick={() => {
                              setSelectedBooking(bk);
                              setStaffNotesDraft(bk.adminNotes || '');
                            }}
                            className="hover:bg-neutral-50 cursor-pointer transition-colors"
                          >
                            <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold">
                              {bk.bookingRef}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-neutral-900">{bk.guestName}</div>
                              <div className="text-xs text-neutral-500 font-mono tabular-nums">
                                {bk.guestPhone}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs text-neutral-700">
                              {bk.hasRoom && (
                                <div>
                                  {bk.roomName}{' '}
                                  <span className="text-neutral-500">
                                    · In {bk.checkInTime || '12:00 PM (Standard)'} / Out{' '}
                                    {bk.checkOutTime || '11:00 AM (Standard)'}
                                  </span>
                                </div>
                              )}
                              {bk.hasTable && (
                                <div className="text-neutral-500">
                                  Table {bk.tableLabel} · {bk.diningDate} · {bk.timeSlot}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-xs capitalize font-medium">
                              {bk.status.replace('_', ' ')}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-right font-medium">
                              {formatINR(bk.grandTotal)}
                            </td>
                            <td
                              className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {bk.status === 'confirmed' && bk.hasRoom && (
                                <button
                                  type="button"
                                  disabled={actionBusyId === bk.id}
                                  onClick={() => handleTransitionStatus(bk, 'checked_in')}
                                  className="px-2.5 py-1 text-xs font-medium bg-amber-600 text-white rounded hover:bg-amber-700 cursor-pointer"
                                >
                                  Check In
                                </button>
                              )}
                              {(bk.status === 'confirmed' || bk.status === 'checked_in') &&
                                bk.hasTable && (
                                  <button
                                    type="button"
                                    disabled={actionBusyId === bk.id}
                                    onClick={() => handleTransitionStatus(bk, 'seated')}
                                    className="px-2.5 py-1 text-xs font-medium bg-sky-700 text-white rounded hover:bg-sky-800 cursor-pointer"
                                  >
                                    Seat
                                  </button>
                                )}
                              {(bk.status === 'checked_in' || bk.status === 'seated') && (
                                <button
                                  type="button"
                                  disabled={actionBusyId === bk.id}
                                  onClick={() => handleTransitionStatus(bk, 'completed')}
                                  className="px-2.5 py-1 text-xs font-medium bg-emerald-700 text-white rounded hover:bg-emerald-800 cursor-pointer"
                                >
                                  Complete
                                </button>
                              )}
                              {bk.status !== 'cancelled' && bk.status !== 'completed' && (
                                <button
                                  type="button"
                                  disabled={actionBusyId === bk.id}
                                  onClick={() => handleTransitionStatus(bk, 'cancelled')}
                                  className="px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 rounded cursor-pointer"
                                >
                                  Cancel
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  </>
                )}

                {/* Booking Inspection Panel */}
                {selectedBooking && (
                  <div className="border-t border-neutral-200 bg-neutral-50 p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <h3 className="font-mono text-sm font-bold text-neutral-900">
                        Details · {selectedBooking.bookingRef} ({selectedBooking.guestName})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(null)}
                        className="text-xs text-neutral-500 hover:text-neutral-900 cursor-pointer self-start"
                      >
                        Close Details
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-neutral-700 mb-4">
                      <div>
                        <p>
                          <strong>Email:</strong> {selectedBooking.guestEmail || 'N/A'}
                        </p>
                        {selectedBooking.hasRoom && (
                          <p className="mt-1">
                            <strong>Hotel Stay Timing:</strong> {selectedBooking.checkInDate} (
                            {selectedBooking.checkInTime || '12:00 PM (Standard)'}) →{' '}
                            {selectedBooking.checkOutDate} (
                            {selectedBooking.checkOutTime || '11:00 AM (Standard)'})
                          </p>
                        )}
                        <p className="mt-1">
                          <strong>Guest Requests:</strong>{' '}
                          {selectedBooking.specialRequests || 'None'}
                        </p>
                      </div>
                      <div>
                        <p>
                          <strong>Pre-Ordered Dishes:</strong>{' '}
                          {selectedBooking.preOrderItems.length > 0
                            ? selectedBooking.preOrderItems
                                .map((i) => `${i.quantity}× ${i.name}`)
                                .join(', ')
                            : 'None'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        maxLength={300}
                        value={staffNotesDraft}
                        onChange={(e) => setStaffNotesDraft(e.target.value)}
                        placeholder="Add front-desk or kitchen note (e.g. Room 204 assigned)..."
                        className="flex-1 min-h-[40px] px-3 py-2 text-base sm:text-xs bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-[#7A1F2B]"
                      />
                      <button
                        type="button"
                        onClick={handleSaveNotes}
                        className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[40px] py-2 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Save Note
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'rooms' && (
              <div className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-neutral-900">
                    Suites &amp; Nightly Tariffs ({rooms.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowAddRoom((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] py-2 text-xs font-medium text-white bg-[#7A1F2B] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Room Category
                  </button>
                </div>

                {showAddRoom && (
                  <form
                    onSubmit={handleCreateRoom}
                    className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
                  >
                    <input
                      type="text"
                      required
                      placeholder="Suite Name"
                      value={newRoomName}
                      onChange={(e) => setNewRoomName(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
                    />
                    <select
                      value={newRoomCategory}
                      onChange={(e) => setNewRoomCategory(e.target.value as RoomCategory)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
                    >
                      <option value="suite">Suite</option>
                      <option value="deluxe">Deluxe</option>
                      <option value="chamber">Chamber</option>
                      <option value="family">Family</option>
                    </select>
                    <input
                      type="number"
                      required
                      placeholder="Tariff INR"
                      value={newRoomPrice}
                      onChange={(e) => setNewRoomPrice(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg font-mono"
                    />
                    <input
                      type="number"
                      placeholder="Max Guests"
                      value={newRoomGuests}
                      onChange={(e) => setNewRoomGuests(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg font-mono"
                    />
                    <input
                      type="number"
                      placeholder="Area (sq ft)"
                      value={newRoomSqFt}
                      onChange={(e) => setNewRoomSqFt(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Short tagline"
                      value={newRoomTagline}
                      onChange={(e) => setNewRoomTagline(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
                    />
                    <div className="sm:col-span-3 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddRoom(false)}
                        className="px-3 py-1.5 text-xs text-neutral-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 text-xs font-medium text-white bg-neutral-900 rounded-lg cursor-pointer"
                      >
                        Save Room
                      </button>
                    </div>
                  </form>
                )}

                <div className="divide-y divide-neutral-100">
                  {rooms.map((room) => (
                    <div
                      key={room.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-medium text-neutral-900">{room.name}</p>
                        <p className="text-xs text-neutral-500 capitalize">
                          {room.category} · {room.sizeSqFt} sq ft · Max {room.maxGuests} guests
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          defaultValue={room.pricePerNight}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== room.pricePerNight) handleUpdateRoomPrice(room, val);
                          }}
                          aria-label={`Price per night for ${room.name}`}
                          className="w-24 px-2.5 py-1.5 text-xs font-mono tabular-nums border border-neutral-200 rounded-lg text-right"
                        />
                        <button
                          type="button"
                          onClick={() => handleToggleRoomAvailability(room)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                            room.available
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-neutral-100 text-neutral-600 border border-neutral-200'
                          }`}
                        >
                          {room.available ? 'Available' : 'Maintenance'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'dining' && (
              <div className="space-y-6">
                {/* Menu Management */}
                <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-neutral-900">
                      Restaurant Menu Items ({menuItems.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowAddDish((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#7A1F2B] rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Dish
                    </button>
                  </div>

                  {showAddDish && (
                    <form
                      onSubmit={handleCreateDish}
                      className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Dish Name"
                        value={newDishName}
                        onChange={(e) => setNewDishName(e.target.value)}
                        className="px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
                      />
                      <select
                        value={newDishCourse}
                        onChange={(e) => setNewDishCourse(e.target.value as MenuCourse)}
                        className="px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
                      >
                        <option value="starters">Starters</option>
                        <option value="mains">Mains</option>
                        <option value="breads">Breads</option>
                        <option value="desserts">Desserts</option>
                        <option value="beverages">Beverages</option>
                      </select>
                      <select
                        value={newDishDietary}
                        onChange={(e) => setNewDishDietary(e.target.value as DietaryType)}
                        className="px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
                      >
                        <option value="veg">Veg</option>
                        <option value="non-veg">Non-Veg</option>
                      </select>
                      <input
                        type="number"
                        required
                        placeholder="Price INR"
                        value={newDishPrice}
                        onChange={(e) => setNewDishPrice(e.target.value)}
                        className="px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg font-mono"
                      />
                      <input
                        type="text"
                        placeholder="Description"
                        value={newDishDesc}
                        onChange={(e) => setNewDishDesc(e.target.value)}
                        className="sm:col-span-2 px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
                      />
                      <div className="sm:col-span-3 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAddDish(false)}
                          className="px-3 py-1.5 text-xs text-neutral-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 text-xs font-medium text-white bg-neutral-900 rounded-lg cursor-pointer"
                        >
                          Add to Menu
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="divide-y divide-neutral-100">
                    {menuItems.map((item) => (
                      <div
                        key={item.id}
                        className="py-3 flex items-center justify-between gap-4 text-sm"
                      >
                        <div>
                          <p className="font-medium text-neutral-900">{item.name}</p>
                          <p className="text-xs text-neutral-500 capitalize">
                            {item.course} · {item.dietary} ·{' '}
                            <span className="font-mono tabular-nums">{formatINR(item.price)}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleDishAvailability(item)}
                          className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                            item.available
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-neutral-100 text-neutral-600 border border-neutral-200'
                          }`}
                        >
                          {item.available ? 'In Stock' : 'Sold Out'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Floor Plan Table Statuses */}
                <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
                    <div>
                      <h2 className="text-lg font-semibold text-neutral-900">
                        Floor Plan Tables ({tables.length})
                      </h2>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Live reservation locks &amp; table availability for{' '}
                        <span className="font-mono">{adminDiningDate}</span>
                        {adminTimeSlot === 'all' ? ' (All Seating Slots)' : ` · ${adminTimeSlot}`}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto">
                      <input
                        type="date"
                        value={adminDiningDate}
                        onChange={(e) => setAdminDiningDate(e.target.value)}
                        aria-label="Filter table reservations by dining date"
                        className="w-full sm:w-auto min-h-[40px] px-2.5 py-1.5 text-base sm:text-xs bg-neutral-50 border border-neutral-200 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#7A1F2B]"
                      />
                      <select
                        value={adminTimeSlot}
                        onChange={(e) => setAdminTimeSlot(e.target.value)}
                        aria-label="Filter table reservations by seating slot"
                        className="w-full sm:w-auto min-h-[40px] px-2.5 py-1.5 text-base sm:text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:border-[#7A1F2B]"
                      >
                        <option value="all">All Seating Slots</option>
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot.id} value={slot.label}>
                            {slot.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {tables.map((t) => {
                      const reservations = tableReservationsByTableId.get(t.id) || [];
                      const isReserved = reservations.length > 0;
                      return (
                        <div
                          key={t.id}
                          className={`border rounded-xl p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                            isReserved
                              ? 'border-[#7A1F2B]/30 bg-[#FAF6F4]'
                              : 'border-neutral-200 bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-mono text-sm font-semibold text-neutral-900">
                                  {t.tableNumber}
                                </p>
                                {isReserved ? (
                                  <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-[#7A1F2B] text-white">
                                    Reserved{reservations.length > 1 ? ` (${reservations.length})` : ''}
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                    Not Reserved
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-neutral-500 mt-1">
                                {t.zoneLabel} · {t.seats} seats
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleTableActive(t)}
                              title={t.active ? 'Hold table off floor plan' : 'Open table on floor plan'}
                              className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer shrink-0 ${
                                t.active
                                  ? 'bg-white text-neutral-700 border border-neutral-200 hover:bg-neutral-50'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {t.active ? 'Active' : 'Held'}
                            </button>
                          </div>

                          {isReserved && (
                            <div className="pt-2 border-t border-[#7A1F2B]/15 space-y-1.5">
                              {reservations.map((res) => {
                                const busyKey = res.slotLock?.slotKey || res.booking?.id || res.key;
                                return (
                                  <div
                                    key={res.key}
                                    className="flex items-center justify-between gap-2 text-xs bg-white border border-neutral-200/80 rounded-lg px-2.5 py-1.5"
                                  >
                                    <div className="min-w-0">
                                      <p className="font-medium text-neutral-900 truncate">
                                        {res.timeSlot}
                                      </p>
                                      <p className="text-[11px] text-neutral-500 truncate">
                                        {res.booking
                                          ? `${res.booking.guestName} · ${res.booking.bookingRef}`
                                          : 'Slot lock active'}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={actionBusyId === busyKey}
                                      onClick={() =>
                                        handleReleaseTableSlot(res.slotLock, res.booking)
                                      }
                                      className="px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50 rounded cursor-pointer shrink-0 disabled:opacity-50"
                                    >
                                      Release
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
