import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, Sparkles, UtensilsCrossed } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DINING_FEAST_IMAGE, getMenuItemImage } from '../data/defaultCatalog';
import {
  DietaryType,
  DiningTable,
  DiningZone,
  MenuCourse,
  MenuItem,
  PreOrderItem,
  SearchCriteria,
  TIME_SLOTS,
  TableSlotLock,
  buildTableSlotKey,
  formatINR,
} from '../types';
import { ResilientImage } from './ResilientImage';

interface DiningFloorPlanProps {
  tables: DiningTable[];
  menuItems: MenuItem[];
  occupiedLocks: TableSlotLock[];
  criteria: SearchCriteria;
  onChangeCriteria: (next: SearchCriteria) => void;
  selectedTable: DiningTable | null;
  onSelectTable: (table: DiningTable | null) => void;
  preOrderItems: PreOrderItem[];
  onUpdateDishQty: (item: MenuItem, delta: number) => void;
  onOpenCheckout: () => void;
}

const ZONE_TABS: { id: 'all' | DiningZone; label: string }[] = [
  { id: 'all', label: 'Full Dining Hall' },
  { id: 'courtyard', label: 'Brass Courtyard' },
  { id: 'pavilion', label: 'Terrace Pavilion' },
  { id: 'alcove', label: 'Maharaja Alcove' },
];

const COURSE_TABS: { id: 'all' | MenuCourse; label: string }[] = [
  { id: 'all', label: 'All Courses' },
  { id: 'starters', label: 'Starters' },
  { id: 'mains', label: 'Royal Mains' },
  { id: 'breads', label: 'Clay-Oven Breads' },
  { id: 'desserts', label: 'Desserts' },
  { id: 'beverages', label: 'Coolers' },
];

export const DiningFloorPlan: React.FC<DiningFloorPlanProps> = ({
  tables,
  menuItems,
  occupiedLocks,
  criteria,
  onChangeCriteria,
  selectedTable,
  onSelectTable,
  preOrderItems,
  onUpdateDishQty,
  onOpenCheckout,
}) => {
  const [zoneFilter, setZoneFilter] = useState<'all' | DiningZone>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'selected' | 'reserved'>('all');
  const [courseFilter, setCourseFilter] = useState<'all' | MenuCourse>('all');
  const [dietFilter, setDietFilter] = useState<'all' | DietaryType>('all');
  const [hoveredTableId, setHoveredTableId] = useState<string | null>(null);

  const occupiedTableIds = useMemo(() => {
    const set = new Set<string>();
    for (const lock of occupiedLocks) {
      const expectedKey = buildTableSlotKey(criteria.diningDate, criteria.timeSlot, lock.tableId);
      if (
        lock.diningDate === criteria.diningDate &&
        (lock.slotKey === expectedKey || lock.timeSlot === criteria.timeSlot)
      ) {
        set.add(lock.tableId);
      }
    }
    return set;
  }, [occupiedLocks, criteria.diningDate, criteria.timeSlot]);

  const activeTables = useMemo(
    () => tables.filter((t) => t.active && (zoneFilter === 'all' || t.zone === zoneFilter)),
    [tables, zoneFilter],
  );

  const tableCounts = useMemo(() => {
    let available = 0;
    let reserved = 0;
    let selected = 0;
    for (const t of activeTables) {
      if (occupiedTableIds.has(t.id)) {
        reserved += 1;
      } else {
        available += 1;
        if (selectedTable?.id === t.id) {
          selected = 1;
        }
      }
    }
    return { available, reserved, selected };
  }, [activeTables, occupiedTableIds, selectedTable]);

  const visibleMenu = useMemo(
    () =>
      menuItems.filter((item) => {
        if (!item.available) return false;
        if (courseFilter !== 'all' && item.course !== courseFilter) return false;
        if (dietFilter !== 'all' && item.dietary !== dietFilter) return false;
        return true;
      }),
    [menuItems, courseFilter, dietFilter],
  );

  const dishQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of preOrderItems) {
      map.set(item.itemId, item.quantity);
    }
    return map;
  }, [preOrderItems]);

  const preOrderTotal = preOrderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const preOrderCount = preOrderItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <section id="dining-section" className="py-16 lg:py-24 bg-[#F2EDE4]/55 border-t border-[#1C1917]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Dining Editorial Intro Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-12">
          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#1C1917]/10 min-h-[260px]">
            <ResilientImage
              src={DINING_FEAST_IMAGE}
              alt="GD Palace Royal Dining Table Spread in Jatani"
              fallbackTitle="GD Palace Royal Dining"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <p className="text-xs text-white/80 mb-1">
                Odisha Heritage Kitchen · Brass Courtyard &amp; Alcoves
              </p>
              <p className="font-display text-2xl font-semibold">
                Table Reservations &amp; Pre-Ordered Feasts
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#1C1917]/10 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#7A1F2B] tracking-wide mb-2">
                02. Interactive Restaurant Floor Plan
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mb-3"
                style={{ textWrap: 'balance' }}
              >
                Pick Your Exact Table &amp; Pre-Order Optional Dishes
              </h2>
              <p className="text-sm sm:text-base text-[#6B635B] leading-relaxed mb-6">
                Select your preferred dining date and meal slot below, tap any available table on
                the floor plan, and optionally pre-order signature dishes so our chefs prepare your
                course fresh for your arrival.
              </p>
            </div>

            {/* Dining Date / Slot / Party Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#1C1917]/10">
              <div>
                <label className="block text-xs font-medium text-[#6B635B] mb-1">
                  Dining Date
                </label>
                <input
                  type="date"
                  value={criteria.diningDate}
                  onChange={(e) => {
                    onSelectTable(null);
                    onChangeCriteria({ ...criteria, diningDate: e.target.value });
                  }}
                  className="w-full min-w-0 max-w-full min-h-[44px] px-3 py-2 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#7A1F2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6B635B] mb-1">
                  Seating Slot
                </label>
                <select
                  value={criteria.timeSlot}
                  onChange={(e) => {
                    onSelectTable(null);
                    onChangeCriteria({ ...criteria, timeSlot: e.target.value });
                  }}
                  className="w-full min-w-0 max-w-full min-h-[44px] px-3 py-2 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg focus:outline-none focus:border-[#7A1F2B]"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot.id} value={slot.label}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6B635B] mb-1">
                  Party Size
                </label>
                <select
                  value={criteria.partySize}
                  onChange={(e) =>
                    onChangeCriteria({ ...criteria, partySize: Number(e.target.value) })
                  }
                  className="w-full min-w-0 max-w-full min-h-[44px] px-3 py-2 text-base sm:text-sm bg-[#FAF8F4] border border-[#1C1917]/15 rounded-lg tabular-nums focus:outline-none focus:border-[#7A1F2B]"
                >
                  {[2, 3, 4, 5, 6, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} Guests
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Floor Plan Canvas */}
        <div className="bg-white border border-[#1C1917]/10 rounded-2xl p-4 sm:p-6 lg:p-7 mb-12 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#1C1917]/10">
            <div className="grid grid-cols-2 sm:inline-flex sm:flex-wrap items-center gap-1 p-1 bg-[#F2EDE4] rounded-xl w-full sm:w-auto">
              {ZONE_TABS.map((tab) => {
                const active = zoneFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setZoneFilter(tab.id)}
                    className={`relative px-2.5 sm:px-3.5 min-h-[40px] py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? 'text-[#1C1917]' : 'text-[#6B635B] hover:text-[#1C1917]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="zone-tab-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        className="absolute inset-0 bg-white rounded-lg shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Interactive Status Filter & Legend */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === 'available' ? 'all' : 'available'))
                }
                aria-pressed={statusFilter === 'available'}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === 'available'
                    ? 'bg-[#FAF8F4] border-[#1C1917] text-[#1C1917] font-semibold'
                    : 'bg-white border-[#1C1917]/12 text-[#6B635B] hover:text-[#1C1917] hover:border-[#1C1917]/30'
                }`}
              >
                <span className="w-3 h-3 rounded-xs bg-[#FAF8F4] border border-[#1C1917]/50 inline-block shrink-0" />
                <span>Available</span>
                <span className="font-mono tabular-nums text-[11px] opacity-80">
                  {tableCounts.available}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === 'selected' ? 'all' : 'selected'))
                }
                aria-pressed={statusFilter === 'selected'}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === 'selected'
                    ? 'bg-[#7A1F2B]/10 border-[#7A1F2B] text-[#7A1F2B] font-semibold'
                    : 'bg-white border-[#1C1917]/12 text-[#6B635B] hover:text-[#1C1917] hover:border-[#1C1917]/30'
                }`}
              >
                <span className="w-3 h-3 rounded-xs bg-[#7A1F2B] inline-block shrink-0" />
                <span>Your Selection</span>
                <span className="font-mono tabular-nums text-[11px] opacity-80">
                  {tableCounts.selected}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === 'reserved' ? 'all' : 'reserved'))
                }
                aria-pressed={statusFilter === 'reserved'}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === 'reserved'
                    ? 'bg-[#E7E2D8] border-[#6B635B] text-[#1C1917] font-semibold'
                    : 'bg-white border-[#1C1917]/12 text-[#6B635B] hover:text-[#1C1917] hover:border-[#1C1917]/30'
                }`}
              >
                <span className="w-3 h-3 rounded-xs bg-[#E7E2D8] border border-dashed border-[#6B635B]/80 inline-block shrink-0" />
                <span>Reserved</span>
                <span className="font-mono tabular-nums text-[11px] opacity-80">
                  {tableCounts.reserved}
                </span>
              </button>
            </div>
          </div>

          {/* Interactive SVG Architectural Dining Map */}
          {zoneFilter === 'all' && (
            <p className="mt-3 text-[11px] text-[#6B635B] lg:hidden">
              Swipe map sideways to view all zones, pick a zone tab above to zoom in, or tap any
              table button below.
            </p>
          )}
          <div className="mt-3 lg:mt-5 overflow-x-auto overscroll-x-contain rounded-2xl">
            <svg
              viewBox={
                zoneFilter === 'courtyard'
                  ? '12 12 354 366'
                  : zoneFilter === 'pavilion'
                    ? '372 12 330 366'
                    : zoneFilter === 'alcove'
                      ? '708 12 240 366'
                      : '0 0 960 390'
              }
              className={`w-full h-auto select-none block ${
                zoneFilter === 'all'
                  ? 'min-w-[660px] lg:min-w-0'
                  : 'max-w-md mx-auto lg:max-w-lg'
              }`}
              role="img"
              aria-label="GD Palace Interactive Restaurant Floor Plan"
            >
              <defs>
                <pattern
                  id="reserved-hatch"
                  width="8"
                  height="8"
                  patternTransform="rotate(45 0 0)"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="8" height="8" fill="#E7E2D8" />
                  <line x1="0" y1="0" x2="0" y2="8" stroke="#B6AEA3" strokeWidth="2" />
                </pattern>
              </defs>

              {/* Warm Sandstone Floor Base */}
              <rect x="0" y="0" width="960" height="390" rx="16" fill="#FAF8F4" />

              {/* Zone 1: Brass Courtyard */}
              <rect
                x="18"
                y="18"
                width="342"
                height="354"
                rx="12"
                fill="#F7F3EA"
                stroke="#B58938"
                strokeOpacity="0.35"
                strokeWidth="1.2"
              />
              <text
                x="36"
                y="46"
                fill="#7A1F2B"
                fontSize="12"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                BRASS COURTYARD
              </text>
              {/* Lotus Fountain Centerpiece with Subtle Water Ripples */}
              <motion.circle
                cx="210"
                cy="208"
                r="26"
                fill="none"
                stroke="#B58938"
                strokeWidth="1.2"
                initial={{ scale: 1, opacity: 0.45 }}
                animate={{ scale: 1.55, opacity: 0 }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeOut' }}
                style={{ transformOrigin: '210px 208px', pointerEvents: 'none' }}
              />
              <motion.circle
                cx="210"
                cy="208"
                r="26"
                fill="none"
                stroke="#B58938"
                strokeWidth="1"
                initial={{ scale: 1, opacity: 0.35 }}
                animate={{ scale: 1.55, opacity: 0 }}
                transition={{ duration: 3.2, delay: 1.6, repeat: Infinity, ease: 'easeOut' }}
                style={{ transformOrigin: '210px 208px', pointerEvents: 'none' }}
              />
              <circle
                cx="210"
                cy="208"
                r="26"
                fill="#EAE2D3"
                stroke="#B58938"
                strokeOpacity="0.5"
                strokeDasharray="4 3"
              />
              <text
                x="210"
                y="212"
                textAnchor="middle"
                fill="#6B635B"
                fontSize="9.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                Fountain
              </text>

              {/* Zone 2: Terrace Pavilion */}
              <rect
                x="378"
                y="18"
                width="318"
                height="354"
                rx="12"
                fill="#F9F6F0"
                stroke="#1C1917"
                strokeOpacity="0.14"
                strokeWidth="1.2"
              />
              <text
                x="396"
                y="46"
                fill="#1C1917"
                fontSize="12"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                TERRACE PAVILION
              </text>
              <line
                x1="396"
                y1="352"
                x2="678"
                y2="352"
                stroke="#B58938"
                strokeOpacity="0.4"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
              <text
                x="537"
                y="343"
                textAnchor="middle"
                fill="#6B635B"
                fontSize="10"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                Open-Air Veranda Edge
              </text>

              {/* Zone 3: Maharaja Private Alcove */}
              <rect
                x="714"
                y="18"
                width="228"
                height="354"
                rx="12"
                fill="#F5EFE5"
                stroke="#7A1F2B"
                strokeOpacity="0.28"
                strokeWidth="1.2"
              />
              <text
                x="732"
                y="46"
                fill="#7A1F2B"
                fontSize="12"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                MAHARAJA ALCOVE
              </text>

              {/* Interactive Table Nodes */}
              {activeTables.map((table) => {
                const isOccupied = occupiedTableIds.has(table.id);
                const isSelected = !isOccupied && selectedTable?.id === table.id;
                const isHovered = hoveredTableId === table.id;

                const matchesStatus =
                  statusFilter === 'all' ||
                  (statusFilter === 'available' && !isOccupied) ||
                  (statusFilter === 'selected' && isSelected) ||
                  (statusFilter === 'reserved' && isOccupied);

                const fill = isSelected
                  ? '#7A1F2B'
                  : isOccupied
                    ? 'url(#reserved-hatch)'
                    : isHovered
                      ? '#FFFDF9'
                      : '#FFFFFF';
                const stroke = isSelected
                  ? '#B58938'
                  : isOccupied
                    ? '#8C847A'
                    : isHovered
                      ? '#7A1F2B'
                      : '#1C1917';
                const textColor = isSelected
                  ? '#FFFFFF'
                  : isOccupied
                    ? '#57534E'
                    : '#1C1917';
                const subColor = isSelected
                  ? '#FDE8EA'
                  : isOccupied
                    ? '#57534E'
                    : '#6B635B';

                return (
                  <g
                    key={table.id}
                    transform={`translate(${table.posX}, ${table.posY})`}
                    onClick={() => {
                      if (!isOccupied) {
                        onSelectTable(isSelected ? null : table);
                      }
                    }}
                    onMouseEnter={() => setHoveredTableId(table.id)}
                    onMouseLeave={() => setHoveredTableId(null)}
                    style={{
                      cursor: isOccupied ? 'not-allowed' : 'pointer',
                      opacity: matchesStatus ? 1 : 0.22,
                      transition: 'opacity 180ms ease',
                      pointerEvents: 'all',
                    }}
                    role="button"
                    tabIndex={isOccupied ? -1 : 0}
                    aria-disabled={isOccupied}
                    aria-label={`Table ${table.tableNumber}, ${table.zoneLabel}, ${table.seats} seats, ${
                      isOccupied ? 'Reserved' : isSelected ? 'Selected' : 'Available'
                    }`}
                    onKeyDown={(e) => {
                      if (!isOccupied && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        onSelectTable(isSelected ? null : table);
                      }
                    }}
                  >
                    <motion.g
                      animate={{ scale: isSelected ? 1.06 : 1 }}
                      whileHover={!isOccupied ? { scale: 1.07 } : undefined}
                      whileTap={!isOccupied ? { scale: 0.96 } : undefined}
                      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                      style={{ transformOrigin: '0px 0px' }}
                    >
                      {/* Animated Glow Ring on Selection */}
                      {isSelected && (
                        <motion.circle
                          cx="0"
                          cy="0"
                          r={table.shape === 'alcove' ? 58 : 48}
                          fill="none"
                          stroke="#B58938"
                          strokeWidth="2.5"
                          style={{ transformOrigin: '0px 0px', pointerEvents: 'none' }}
                          initial={{ opacity: 0.3, scale: 0.9 }}
                          animate={{ opacity: [0.55, 0.95, 0.55], scale: [0.98, 1.03, 0.98] }}
                          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      )}

                      {/* Chair Dots Around Table */}
                      {Array.from({ length: Math.min(table.seats, 8) }).map((_, idx) => {
                        const angle = (idx / Math.min(table.seats, 8)) * Math.PI * 2;
                        const rx = table.shape === 'round' ? 38 : 48;
                        const ry = table.shape === 'round' ? 38 : 34;
                        return (
                          <circle
                            key={idx}
                            cx={Math.cos(angle) * rx}
                            cy={Math.sin(angle) * ry}
                            r="4.5"
                            style={{ pointerEvents: 'none' }}
                            fill={isSelected ? '#B58938' : isOccupied ? '#D6D0C4' : '#D8CFC0'}
                          />
                        );
                      })}

                      {/* Table Geometry */}
                      {table.shape === 'round' ? (
                        <circle
                          cx="0"
                          cy="0"
                          r="31"
                          fill={fill}
                          stroke={stroke}
                          strokeOpacity={isSelected ? 1 : isOccupied ? 0.8 : 0.35}
                          strokeWidth={isSelected ? 2.2 : 1.5}
                          strokeDasharray={isOccupied ? '4 3' : undefined}
                        />
                      ) : table.shape === 'alcove' ? (
                        <rect
                          x="-52"
                          y="-30"
                          width="104"
                          height="60"
                          rx="14"
                          fill={fill}
                          stroke={stroke}
                          strokeOpacity={isSelected ? 1 : isOccupied ? 0.8 : 0.35}
                          strokeWidth={isSelected ? 2.2 : 1.5}
                          strokeDasharray={isOccupied ? '4 3' : undefined}
                        />
                      ) : (
                        <rect
                          x="-42"
                          y="-26"
                          width="84"
                          height="52"
                          rx="10"
                          fill={fill}
                          stroke={stroke}
                          strokeOpacity={isSelected ? 1 : isOccupied ? 0.8 : 0.35}
                          strokeWidth={isSelected ? 2.2 : 1.5}
                          strokeDasharray={isOccupied ? '4 3' : undefined}
                        />
                      )}

                      {/* Table Code & Status/Seats */}
                      <text
                        x="0"
                        y="-3"
                        textAnchor="middle"
                        fill={textColor}
                        fontSize="13"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                        style={{ pointerEvents: 'none' }}
                      >
                        {table.tableNumber}
                      </text>
                      <text
                        x="0"
                        y="13"
                        textAnchor="middle"
                        fill={subColor}
                        fontSize="10"
                        fontWeight={isSelected || isOccupied ? '600' : '400'}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        style={{ pointerEvents: 'none' }}
                      >
                        {isOccupied
                          ? 'Reserved'
                          : isSelected
                            ? 'Selected'
                            : `${table.seats} Seats`}
                      </text>
                    </motion.g>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Synced Interactive Quick-Select & Status Strip */}
          <div className="mt-4 pt-4 border-t border-[#1C1917]/8">
            {(() => {
              const filteredList = activeTables.filter((t) => {
                const isOccupied = occupiedTableIds.has(t.id);
                const isSelected = !isOccupied && selectedTable?.id === t.id;
                if (statusFilter === 'available') return !isOccupied;
                if (statusFilter === 'selected') return isSelected;
                if (statusFilter === 'reserved') return isOccupied;
                return true;
              });

              if (filteredList.length === 0) {
                return (
                  <div className="flex flex-wrap items-center justify-between gap-3 py-2 text-xs text-[#6B635B]">
                    <span>
                      {statusFilter === 'reserved'
                        ? `No tables are reserved yet for ${criteria.diningDate} (${criteria.timeSlot}).`
                        : statusFilter === 'selected'
                          ? 'No table selected yet—tap any available table above to select it.'
                          : 'No tables match this filter.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setStatusFilter('all')}
                      className="text-[#7A1F2B] font-medium hover:underline cursor-pointer"
                    >
                      Show All Tables
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2">
                  {filteredList.map((table) => {
                    const isOccupied = occupiedTableIds.has(table.id);
                    const isSelected = !isOccupied && selectedTable?.id === table.id;
                    return (
                      <button
                        key={table.id}
                        type="button"
                        disabled={isOccupied}
                        onClick={() => onSelectTable(isSelected ? null : table)}
                        className={`text-left px-2.5 sm:px-3 py-2.5 min-h-[54px] rounded-lg border transition-all duration-150 ${
                          isOccupied
                            ? 'bg-[#E7E2D8]/70 border-dashed border-[#6B635B]/50 text-[#6B635B] cursor-not-allowed'
                            : isSelected
                              ? 'bg-[#7A1F2B] border-[#7A1F2B] text-white shadow-xs cursor-pointer'
                              : 'bg-[#FAF8F4] border-[#1C1917]/15 text-[#1C1917] hover:border-[#7A1F2B] cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-xs font-bold">{table.tableNumber}</span>
                          <span className="text-[10px] font-mono tabular-nums opacity-85">
                            {table.seats}P
                          </span>
                        </div>
                        <div
                          className={`text-[10px] mt-0.5 truncate ${
                            isSelected ? 'text-white/90' : 'text-[#6B635B]'
                          }`}
                        >
                          {isOccupied ? 'Reserved' : isSelected ? 'Selected' : 'Available'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Selected Table Summary Strip */}
          <div className="mt-4 pt-4 border-t border-[#1C1917]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {selectedTable ? (
              <>
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#7A1F2B] text-white flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold text-[#1C1917]">
                      <span>Table {selectedTable.tableNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedTable.zoneLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{selectedTable.seats} Seats</span>
                    </div>
                    <p className="text-xs text-[#6B635B] mt-0.5">
                      {selectedTable.feature} · {criteria.diningDate} · {criteria.timeSlot}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => onSelectTable(null)}
                    className="px-3 min-h-[42px] py-2 text-xs font-medium text-[#6B635B] hover:text-[#1C1917] cursor-pointer"
                  >
                    Clear Table
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCheckout}
                    className="flex-1 sm:flex-none min-h-[42px] px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#7A1F2B] hover:bg-[#621722] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Review Unified Itinerary
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2.5 text-sm text-[#6B635B]">
                <UtensilsCrossed className="w-4 h-4 text-[#7A1F2B] shrink-0" />
                <span>
                  Tap any available table on the floor plan or quick-pick strip above to reserve
                  your spot for <strong className="font-medium text-[#1C1917]">{criteria.timeSlot}</strong>.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Optional Dish Pre-Order Menu */}
        <div className="bg-white border border-[#1C1917]/10 rounded-2xl p-4 sm:p-6 lg:p-8 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#1C1917]/10">
            <div>
              <p className="text-xs font-medium text-[#7A1F2B] tracking-wide mb-1.5">
                Optional Pre-Order Kitchen
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                Signature Odia &amp; Royal Dishes
              </h3>
              <p className="text-sm text-[#6B635B] mt-1">
                Pre-order dishes with your table so your feast is freshly plated upon arrival, or
                skip and order at your table.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Dietary Toggle */}
              <div className="inline-flex items-center gap-1 p-1 bg-[#F2EDE4] rounded-lg">
                {(['all', 'veg', 'non-veg'] as const).map((diet) => {
                  const active = dietFilter === diet;
                  return (
                    <button
                      key={diet}
                      type="button"
                      onClick={() => setDietFilter(diet)}
                      className={`relative px-3 min-h-[36px] py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        active ? 'text-[#1C1917]' : 'text-[#6B635B] hover:text-[#1C1917]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="diet-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 bg-white rounded-md shadow-xs"
                        />
                      )}
                      <span className="relative z-10">
                        {diet === 'all' ? 'All' : diet === 'veg' ? 'Veg Only' : 'Non-Veg'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Course Filter Tabs */}
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-2 py-4 border-b border-[#1C1917]/8">
            {COURSE_TABS.map((c) => {
              const active = courseFilter === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCourseFilter(c.id)}
                  className={`relative px-3.5 min-h-[38px] py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-white' : 'bg-[#FAF8F4] text-[#6B635B] hover:text-[#1C1917]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="course-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 bg-[#1C1917] rounded-lg"
                    />
                  )}
                  <span className="relative z-10">{c.label}</span>
                </button>
              );
            })}
          </div>

          {/* Menu Items Grid */}
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 pt-6">
            <AnimatePresence mode="popLayout">
              {visibleMenu.map((item, idx) => {
                const qty = dishQtyMap.get(item.id) || 0;
                const dishImage = getMenuItemImage(item);
                return (
                  <motion.div
                    layout
                    key={item.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{
                      duration: 0.24,
                      delay: Math.min(idx * 0.03, 0.15),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group flex items-start gap-3 sm:gap-4 pb-5 border-b border-[#1C1917]/8"
                  >
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-[#1C1917]/10 bg-[#F2EDE4] shrink-0 shadow-xs">
                      <ResilientImage
                        src={dishImage}
                        fallbackTitle={item.name}
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[#6B635B] mb-1">
                        <span
                          className={`inline-block w-2.5 h-2.5 border shrink-0 ${
                            item.dietary === 'veg'
                              ? 'border-emerald-700 bg-emerald-600/20'
                              : 'border-[#7A1F2B] bg-[#7A1F2B]/20'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{item.dietary === 'veg' ? 'Veg' : 'Non-Veg'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.prepMinutes}m</span>
                        {item.signature && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#B58938] font-medium inline-flex items-center gap-1">
                              <Sparkles className="w-3 h-3" /> Signature
                            </span>
                          </>
                        )}
                      </div>

                      <h4 className="font-display text-lg sm:text-xl font-semibold text-[#1C1917] leading-snug">
                        {item.name}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#6B635B] leading-relaxed mt-1">
                        {item.description}
                      </p>

                      <div className="flex items-center justify-between gap-3 mt-3">
                        <p className="font-mono tabular-nums text-sm sm:text-base font-medium text-[#1C1917]">
                          {formatINR(item.price)}
                        </p>

                        {/* Quantity Stepper */}
                        <div className="shrink-0">
                          {qty === 0 ? (
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.03 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => onUpdateDishQty(item, 1)}
                              className="inline-flex items-center gap-1 px-3.5 min-h-[38px] py-1.5 text-xs font-medium text-[#7A1F2B] border border-[#7A1F2B]/35 hover:bg-[#7A1F2B] hover:text-white rounded-lg transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </motion.button>
                          ) : (
                            <motion.div
                              initial={{ scale: 0.9, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              className="inline-flex items-center gap-2 bg-[#F2EDE4] rounded-lg p-1"
                            >
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.88 }}
                                aria-label={`Remove one ${item.name}`}
                                onClick={() => onUpdateDishQty(item, -1)}
                                className="w-8 h-8 rounded-md bg-white text-[#1C1917] flex items-center justify-center hover:bg-[#FAF8F4] cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </motion.button>
                              <span className="font-mono tabular-nums text-xs font-semibold w-5 text-center">
                                {qty}
                              </span>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.88 }}
                                aria-label={`Add one more ${item.name}`}
                                onClick={() => onUpdateDishQty(item, 1)}
                                className="w-8 h-8 rounded-md bg-[#7A1F2B] text-white flex items-center justify-center hover:bg-[#621722] cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </motion.button>
                            </motion.div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>

          <AnimatePresence>
            {preOrderCount > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="mt-6 pt-5 border-t border-[#1C1917]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="text-sm text-[#1C1917]">
                  <span className="font-mono tabular-nums font-semibold">{preOrderCount}</span>{' '}
                  pre-ordered {preOrderCount === 1 ? 'dish' : 'dishes'} added ·{' '}
                  <span className="font-mono tabular-nums font-semibold">
                    {formatINR(preOrderTotal)}
                  </span>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onOpenCheckout}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#7A1F2B] hover:bg-[#621722] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Proceed to Unified Checkout
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
