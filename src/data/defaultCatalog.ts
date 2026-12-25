import { DiningTable, MenuItem, Room } from '../types';

export const HERO_PALACE_IMAGE = '/src/assets/images/hero_gd_palace_1796996469063.jpg';
export const DINING_FEAST_IMAGE = '/src/assets/images/dining_royal_feast_1796996469834.jpg';

export const DEFAULT_ROOMS: Room[] = [
  {
    id: 'room-kalinga-royal-suite',
    name: 'Kalinga Royal Suite',
    category: 'suite',
    tagline: 'Carved teak four-poster sanctuary overlooking the sandstone courtyard',
    description:
      'Our flagship heritage suite pairs hand-carved Odisha teakwood craftsmanship with serene veranda views, a private sitting parlour, artisanal brass bath fixtures, and complimentary morning breakfast.',
    pricePerNight: 7800,
    maxGuests: 4,
    sizeSqFt: 680,
    amenities: [
      'King Four-Poster Bed',
      'Courtyard Balcony',
      'Complimentary Breakfast',
      'Private Lounge',
      'Rain Shower',
      'High-Speed Wi-Fi',
    ],
    imageUrl: '/src/assets/images/room_kalinga_royal_suite_1796996470555.jpg',
    available: true,
    totalUnits: 3,
  },
  {
    id: 'room-jatani-heritage-deluxe',
    name: 'Jatani Heritage Deluxe',
    category: 'deluxe',
    tagline: 'Sunlit travertine finishes with calm teak accents and garden balcony',
    description:
      'Designed for refined rest near Jatni Town and the Bhubaneswar corridor, offering plush king bedding, warm travertine stone floors, work desk, and effortless direct access to our dining pavilion.',
    pricePerNight: 4900,
    maxGuests: 3,
    sizeSqFt: 440,
    amenities: [
      'Plush King Bed',
      'Travertine Floors',
      'Complimentary Breakfast',
      'Executive Desk',
      'Espresso Kettle',
      'High-Speed Wi-Fi',
    ],
    imageUrl: '/src/assets/images/room_jatani_heritage_deluxe_1796996470748.jpg',
    available: true,
    totalUnits: 6,
  },
  {
    id: 'room-palace-courtyard-chamber',
    name: 'Palace Courtyard Chamber',
    category: 'chamber',
    tagline: 'Sandstone archway chamber opening directly onto lush courtyard palms',
    description:
      'An intimate heritage retreat featuring scalloped sandstone arches, handloom Odisha textiles, twin lounge armchairs, and quiet morning light across the palace fountain.',
    pricePerNight: 5600,
    maxGuests: 3,
    sizeSqFt: 510,
    amenities: [
      'Sandstone Veranda',
      'Odisha Handloom Linens',
      'Complimentary Breakfast',
      'Lounge Seating',
      '24-Hr Room Service',
      'High-Speed Wi-Fi',
    ],
    imageUrl: '/src/assets/images/room_palace_courtyard_chamber_1796996471147.jpg',
    available: true,
    totalUnits: 4,
  },
  {
    id: 'room-maharaja-family-pavilion',
    name: 'Maharaja Family Pavilion',
    category: 'family',
    tagline: 'Interconnected dual-bed royal pavilion crafted for family celebrations',
    description:
      'Spacious two-zone family residence ideal for weddings, NISER/IIT convocation visits, and multi-generational stays in Jatani with dedicated dining priority.',
    pricePerNight: 9400,
    maxGuests: 6,
    sizeSqFt: 890,
    amenities: [
      '2 King Suites',
      'Priority Table Access',
      'Complimentary Breakfast',
      'Private Dining Nook',
      'Dual Baths',
      'Airport Transfer On Request',
    ],
    imageUrl: '/src/assets/images/room_kalinga_royal_suite_1796996470555.jpg',
    available: true,
    totalUnits: 2,
  },
];

export const DEFAULT_TABLES: DiningTable[] = [
  {
    id: 'tbl-c1',
    tableNumber: 'C-01',
    zone: 'courtyard',
    zoneLabel: 'Brass Courtyard',
    seats: 2,
    shape: 'round',
    posX: 140,
    posY: 130,
    active: true,
    feature: 'Beside Lotus Fountain',
  },
  {
    id: 'tbl-c2',
    tableNumber: 'C-02',
    zone: 'courtyard',
    zoneLabel: 'Brass Courtyard',
    seats: 4,
    shape: 'round',
    posX: 280,
    posY: 130,
    active: true,
    feature: 'Lantern Arch View',
  },
  {
    id: 'tbl-c3',
    tableNumber: 'C-03',
    zone: 'courtyard',
    zoneLabel: 'Brass Courtyard',
    seats: 4,
    shape: 'rect',
    posX: 140,
    posY: 285,
    active: true,
    feature: 'Garden Palm Shade',
  },
  {
    id: 'tbl-c4',
    tableNumber: 'C-04',
    zone: 'courtyard',
    zoneLabel: 'Brass Courtyard',
    seats: 6,
    shape: 'rect',
    posX: 280,
    posY: 285,
    active: true,
    feature: 'Center Courtyard',
  },
  {
    id: 'tbl-p1',
    tableNumber: 'P-01',
    zone: 'pavilion',
    zoneLabel: 'Terrace Pavilion',
    seats: 4,
    shape: 'rect',
    posX: 470,
    posY: 120,
    active: true,
    feature: 'Breeze Veranda',
  },
  {
    id: 'tbl-p2',
    tableNumber: 'P-02',
    zone: 'pavilion',
    zoneLabel: 'Terrace Pavilion',
    seats: 2,
    shape: 'round',
    posX: 620,
    posY: 120,
    active: true,
    feature: 'Sunset Corner',
  },
  {
    id: 'tbl-p3',
    tableNumber: 'P-03',
    zone: 'pavilion',
    zoneLabel: 'Terrace Pavilion',
    seats: 6,
    shape: 'rect',
    posX: 545,
    posY: 270,
    active: true,
    feature: 'Brass Chandelier',
  },
  {
    id: 'tbl-a1',
    tableNumber: 'A-01',
    zone: 'alcove',
    zoneLabel: 'Maharaja Alcove',
    seats: 6,
    shape: 'alcove',
    posX: 810,
    posY: 130,
    active: true,
    feature: 'Velvet Curtain Privacy',
  },
  {
    id: 'tbl-a2',
    tableNumber: 'A-02',
    zone: 'alcove',
    zoneLabel: 'Maharaja Alcove',
    seats: 8,
    shape: 'alcove',
    posX: 810,
    posY: 285,
    active: true,
    feature: 'Royal Family Feast Table',
  },
];

export const DEFAULT_MENU_ITEMS: MenuItem[] = [
  {
    id: 'menu-kalinga-dalma-royale',
    name: 'Kalinga Dalma Royale',
    course: 'mains',
    dietary: 'veg',
    description:
      'Slow-simmered split lentils with heritage root vegetables, roasted cumin, grated coconut, and pure desi ghee tempering.',
    price: 420,
    prepMinutes: 20,
    signature: true,
    available: true,
    imageUrl: '/src/assets/images/dish_kalinga_dalma_1796999924499.jpg',
  },
  {
    id: 'menu-jatani-mutton-kassa',
    name: 'Jatani Heritage Mutton Kassa',
    course: 'mains',
    dietary: 'non-veg',
    description:
      'Slow-braised coastal-style lamb simmered with caramelized onions, whole Odisha spices, and mustard oil glaze.',
    price: 740,
    prepMinutes: 25,
    signature: true,
    available: true,
    imageUrl: '/src/assets/images/dish_mutton_kassa_1796999924294.jpg',
  },
  {
    id: 'menu-nizami-saffron-biryani',
    name: 'Royal Saffron Dum Biryani',
    course: 'mains',
    dietary: 'non-veg',
    description:
      'Aged basmati layered over tender spiced chicken, saffron milk, rosewater, and caramelized shallots, sealed in handi.',
    price: 590,
    prepMinutes: 25,
    signature: true,
    available: true,
    imageUrl: '/src/assets/images/dish_saffron_biryani_1796999925709.jpg',
  },
  {
    id: 'menu-paneer-panchphoran',
    name: 'Panchphoran Malai Paneer Tikka',
    course: 'starters',
    dietary: 'veg',
    description:
      'Char-grilled cottage cheese marinated in five-spice tempering, hung curd, and cardamom mist.',
    price: 440,
    prepMinutes: 15,
    signature: false,
    available: true,
    imageUrl: '/src/assets/images/dish_paneer_tikka_1796999927838.jpg',
  },
  {
    id: 'menu-chilika-prawn-roast',
    name: 'Chilika Tiger Prawn Roast',
    course: 'starters',
    dietary: 'non-veg',
    description:
      'Jumbo Chilika prawns seared with crushed black pepper, curry leaf butter, and coastal kokum.',
    price: 680,
    prepMinutes: 18,
    signature: true,
    available: true,
    imageUrl: '/src/assets/images/dish_chilika_prawns_1796999956656.jpg',
  },
  {
    id: 'menu-truffle-garlic-naan',
    name: 'Clay-Oven Butter Garlic Naan Basket',
    course: 'breads',
    dietary: 'veg',
    description:
      'Assortment of blistered tandoori naan, flaky lachha paratha, and crisp missi roti brushed with cultured butter.',
    price: 260,
    prepMinutes: 10,
    signature: false,
    available: true,
    imageUrl: '/src/assets/images/dish_garlic_naan_1796999958250.jpg',
  },
  {
    id: 'menu-chhena-poda-flambe',
    name: 'Warm Caramelized Chhena Poda',
    course: 'desserts',
    dietary: 'veg',
    description:
      'Odisha’s iconic slow-baked cottage cheese cake served warm with pistachio rabri and cardamom syrup.',
    price: 310,
    prepMinutes: 12,
    signature: true,
    available: true,
    imageUrl: '/src/assets/images/dish_chhena_poda_1796999958629.jpg',
  },
  {
    id: 'menu-saffron-rose-lassi',
    name: 'Kesar Badam Palace Cooler',
    course: 'beverages',
    dietary: 'veg',
    description:
      'Chilled churned yogurt infused with Kashmiri saffron strands, crushed almonds, and rose petals.',
    price: 210,
    prepMinutes: 8,
    signature: false,
    available: true,
    imageUrl: '/src/assets/images/dish_kesar_cooler_1796999959056.jpg',
  },
];

const DEFAULT_MENU_IMAGE_BY_ID: Record<string, string> = Object.fromEntries(
  DEFAULT_MENU_ITEMS.filter((item) => Boolean(item.imageUrl)).map((item) => [
    item.id,
    item.imageUrl as string,
  ])
);

const COURSE_FALLBACK_IMAGE: Record<MenuItem['course'], string> = {
  starters: '/src/assets/images/dish_paneer_tikka_1796999927838.jpg',
  mains: '/src/assets/images/dish_saffron_biryani_1796999925709.jpg',
  breads: '/src/assets/images/dish_garlic_naan_1796999958250.jpg',
  desserts: '/src/assets/images/dish_chhena_poda_1796999958629.jpg',
  beverages: '/src/assets/images/dish_kesar_cooler_1796999959056.jpg',
};

export function getMenuItemImage(item: Pick<MenuItem, 'id' | 'course' | 'imageUrl'>): string {
  return (
    item.imageUrl ||
    DEFAULT_MENU_IMAGE_BY_ID[item.id] ||
    COURSE_FALLBACK_IMAGE[item.course] ||
    DINING_FEAST_IMAGE
  );
}
