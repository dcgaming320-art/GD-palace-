export type RoomCategory = 'suite' | 'deluxe' | 'chamber' | 'family';
export type DiningZone = 'courtyard' | 'pavilion' | 'alcove';
export type TableShape = 'round' | 'rect' | 'alcove';
export type MenuCourse = 'starters' | 'mains' | 'breads' | 'desserts' | 'beverages';
export type DietaryType = 'veg' | 'non-veg';
export type BookingMode = 'combo' | 'room' | 'table';
export type BookingStatus = 'confirmed' | 'checked_in' | 'seated' | 'completed' | 'cancelled';

export interface Room {
  id: string;
  name: string;
  category: RoomCategory;
  tagline: string;
  description: string;
  pricePerNight: number;
  maxGuests: number;
  sizeSqFt: number;
  amenities: string[];
  imageUrl: string;
  available: boolean;
  totalUnits: number;
  updatedAt?: unknown;
}

export interface DiningTable {
  id: string;
  tableNumber: string;
  zone: DiningZone;
  zoneLabel: string;
  seats: number;
  shape: TableShape;
  posX: number;
  posY: number;
  active: boolean;
  feature: string;
}

export interface MenuItem {
  id: string;
  name: string;
  course: MenuCourse;
  dietary: DietaryType;
  description: string;
  price: number;
  prepMinutes: number;
  signature: boolean;
  available: boolean;
  imageUrl?: string;
}

export interface PreOrderItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  dietary: DietaryType;
}

export interface TableSlotLock {
  slotKey: string;
  bookingId: string;
  userId: string;
  tableId: string;
  diningDate: string;
  timeSlot: string;
  createdAt?: unknown;
}

export interface UnifiedBooking {
  id: string;
  bookingRef: string;
  userId: string;
  bookingType: BookingMode;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  specialRequests: string;
  hasRoom: boolean;
  roomId: string;
  roomName: string;
  checkInDate: string;
  checkInTime?: string;
  checkOutDate: string;
  checkOutTime?: string;
  nights: number;
  roomGuests: number;
  roomTotal: number;
  hasTable: boolean;
  tableId: string;
  tableLabel: string;
  tableSlotKey: string;
  diningDate: string;
  timeSlot: string;
  partySize: number;
  preOrderItems: PreOrderItem[];
  preOrderCount: number;
  diningTotal: number;
  taxesTotal: number;
  grandTotal: number;
  status: BookingStatus;
  adminNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SearchCriteria {
  mode: BookingMode;
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  roomGuests: number;
  diningDate: string;
  timeSlot: string;
  partySize: number;
}

export interface ItineraryState {
  selectedRoom: Room | null;
  selectedTable: DiningTable | null;
  preOrderItems: PreOrderItem[];
}

export const VALIDATION_LIMITS = {
  GUEST_NAME_MIN: 2,
  GUEST_NAME_MAX: 80,
  PHONE_REGEX: /^[0-9+\-\s]{8,18}$/,
  SPECIAL_REQUESTS_MAX: 300,
  ADMIN_NOTES_MAX: 300,
  BOOKING_REF_REGEX: /^GDP-[A-Z0-9]{6,10}$/,
};

export const HOTEL_CHECK_IN_TIMES = [
  '12:00 PM (Standard)',
  '02:00 PM (Afternoon)',
  '04:00 PM (Evening)',
  '07:00 PM (Late Evening)',
  '09:00 PM (Night Arrival)',
  '10:00 AM (Early Request)',
] as const;

export const HOTEL_CHECK_OUT_TIMES = [
  '11:00 AM (Standard)',
  '10:00 AM (Early Departure)',
  '12:00 PM (Noon Grace)',
  '02:00 PM (Late Checkout)',
  '04:00 PM (Evening Checkout)',
  '06:00 PM (Extended Day Use)',
] as const;

export const TIME_SLOTS = [
  { id: 'lunch-1230', label: 'Lunch · 12:30 PM' },
  { id: 'lunch-1400', label: 'Lunch · 02:00 PM' },
  { id: 'dinner-1930', label: 'Dinner · 07:30 PM' },
  { id: 'dinner-2100', label: 'Dinner · 09:00 PM' },
] as const;

export function buildTableSlotKey(diningDate: string, timeSlot: string, tableId: string): string {
  const slotSlug = timeSlot
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${diningDate}_${slotSlug}_${tableId}`.slice(0, 100);
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 1;
}
