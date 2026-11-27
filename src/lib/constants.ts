export const APP_CONFIG = {
  name: "SiliguriBiz",
  tagline: "Discover verified local businesses & services across Siliguri and North Bengal",
  defaultCitySlug: "siliguri",
  defaultCityName: "Siliguri",
};

export const LISTING_STATUSES = [
  "DRAFT",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
] as const;

export const VERIFICATION_STATUSES = [
  "IMPORTED",
  "VERIFIED",
  "CLAIMED",
] as const;

export const PLAN_TIERS = {
  FREE: {
    key: "FREE",
    name: "Free Listing",
    priceInr: 0,
    period: "Forever free",
    features: [
      "Business name, address & phone number",
      "Category & locality listing",
      "Basic business description",
      "Appear in Siliguri directory search",
    ],
  },
  PREMIUM: {
    key: "PREMIUM",
    name: "Premium",
    priceInr: 999,
    period: "per year (proposed)",
    features: [
      "Everything in Free Listing",
      "Logo, cover & gallery photos",
      "Services & products showcase",
      "Website & WhatsApp click-to-chat",
      "Verified badge after admin check",
      "Enquiry & lead management",
    ],
  },
  FEATURED: {
    key: "FEATURED",
    name: "Featured",
    priceInr: 2499,
    period: "per year (proposed)",
    features: [
      "Everything in Premium",
      "Homepage featured placement",
      "Priority category search visibility",
      "Promotional offers & highlight badge",
      "Advanced profile view & click analytics",
    ],
  },
} as const;

export const EXPANSION_CITIES = [
  { name: "Siliguri", slug: "siliguri", state: "West Bengal", launchStage: 1, isActive: true },
  { name: "Matigara", slug: "matigara", state: "West Bengal", launchStage: 2, isActive: true },
  { name: "Bagdogra", slug: "bagdogra", state: "West Bengal", launchStage: 2, isActive: true },
  { name: "Salugara", slug: "salugara", state: "West Bengal", launchStage: 2, isActive: true },
  { name: "Naxalbari", slug: "naxalbari", state: "West Bengal", launchStage: 2, isActive: true },
  { name: "Darjeeling", slug: "darjeeling", state: "West Bengal", launchStage: 3, isActive: false },
  { name: "Kurseong", slug: "kurseong", state: "West Bengal", launchStage: 3, isActive: false },
  { name: "Kalimpong", slug: "kalimpong", state: "West Bengal", launchStage: 3, isActive: false },
  { name: "Jalpaiguri", slug: "jalpaiguri", state: "West Bengal", launchStage: 4, isActive: false },
];

export interface CategorySeed {
  name: string;
  slug: string;
  icon: string;
  description: string;
  sortOrder: number;
  osmValues: string[];
}

export const DIRECTORY_CATEGORIES: CategorySeed[] = [
  {
    name: "Restaurants & Cafes",
    slug: "restaurants-cafes",
    icon: "utensils",
    description: "Restaurants, cafes, bakeries, fast food, and sweet shops",
    sortOrder: 1,
    osmValues: ["restaurant", "cafe", "fast_food", "food_court", "ice_cream", "bakery"],
  },
  {
    name: "Healthcare & Clinics",
    slug: "healthcare",
    icon: "heart-pulse",
    description: "Doctors, dentists, clinics, pharmacies, and hospitals",
    sortOrder: 2,
    osmValues: ["hospital", "clinic", "doctors", "doctor", "dentist", "pharmacy"],
  },
  {
    name: "Education & Coaching",
    slug: "education",
    icon: "graduation-cap",
    description: "Schools, colleges, coaching centres, and training institutes",
    sortOrder: 3,
    osmValues: ["school", "college", "university", "kindergarten", "language_school", "music_school"],
  },
  {
    name: "Hotels & Guest Houses",
    slug: "hotels-guest-houses",
    icon: "bed",
    description: "Hotels, resorts, guest houses, and homestays",
    sortOrder: 4,
    osmValues: ["hotel", "guest_house", "hostel", "motel", "apartment"],
  },
  {
    name: "Grocery & Convenience",
    slug: "grocery-convenience",
    icon: "shopping-basket",
    description: "Supermarkets, kirana stores, fresh produce, and daily needs",
    sortOrder: 5,
    osmValues: ["supermarket", "convenience", "greengrocer", "butcher", "beverages"],
  },
  {
    name: "Clothing & Fashion",
    slug: "clothing-fashion",
    icon: "shirt",
    description: "Clothing stores, boutiques, footwear, jewellery, and tailors",
    sortOrder: 6,
    osmValues: ["clothes", "fashion", "shoes", "jewelry", "tailor", "fabric"],
  },
  {
    name: "Shopping & Showrooms",
    slug: "shopping-retail",
    icon: "store",
    description: "Electronics, mobile stores, furniture, optics, and department stores",
    sortOrder: 7,
    osmValues: ["electronics", "mobile_phone", "department_store", "variety_store", "furniture", "computer", "optician"],
  },
  {
    name: "Automobile & Garages",
    slug: "automobile-services",
    icon: "car",
    description: "Car & bike dealers, repair garages, spare parts, and fuel stations",
    sortOrder: 8,
    osmValues: ["car", "car_repair", "car_parts", "motorcycle", "tyres", "fuel"],
  },
  {
    name: "Home & Repair Services",
    slug: "home-repair-services",
    icon: "wrench",
    description: "Electricians, plumbers, carpenters, hardware, and home repair",
    sortOrder: 9,
    osmValues: ["electrician", "plumber", "carpenter", "painter", "roofer", "glaziery", "hardware", "doityourself", "locksmith"],
  },
  {
    name: "Interior & Construction",
    slug: "interior-construction",
    icon: "building-2",
    description: "Interior designers, architects, contractors, and builders",
    sortOrder: 10,
    osmValues: ["architect"],
  },
  {
    name: "IT & Digital Agencies",
    slug: "it-digital-agencies",
    icon: "laptop",
    description: "Software firms, web developers, and digital marketing agencies",
    sortOrder: 11,
    osmValues: ["it"],
  },
  {
    name: "Real Estate & Property",
    slug: "real-estate-property",
    icon: "home",
    description: "Property dealers, real estate agents, and housing consultants",
    sortOrder: 12,
    osmValues: ["estate_agent"],
  },
  {
    name: "Travel & Tourism",
    slug: "travel-tourism",
    icon: "plane",
    description: "Travel agencies, tour operators, and sightseeing services",
    sortOrder: 13,
    osmValues: ["travel_agency", "travel_agent", "information", "attraction"],
  },
  {
    name: "Beauty, Spa & Fitness",
    slug: "beauty-fitness",
    icon: "sparkles",
    description: "Salons, spas, gyms, yoga, and wellness centres",
    sortOrder: 14,
    osmValues: ["beauty", "hairdresser", "cosmetics", "fitness_centre", "sports_centre"],
  },
  {
    name: "Lawyers, CA & Consultants",
    slug: "professional-offices",
    icon: "briefcase",
    description: "Lawyers, chartered accountants, insurance, and business offices",
    sortOrder: 15,
    osmValues: ["company", "lawyer", "accountant", "consulting", "insurance"],
  },
];

export function mapOsmCategoryToDirectory(rawCategory: string): {
  categorySlug: string;
  subcategoryName: string;
} {
  const parts = String(rawCategory || "").split(":");
  const osmVal = (parts[1] || parts[0] || "other").trim().toLowerCase().replace(/\s+/g, "_");
  for (const cat of DIRECTORY_CATEGORIES) {
    if (cat.osmValues.includes(osmVal)) {
      return {
        categorySlug: cat.slug,
        subcategoryName: (parts[1] || "General").trim(),
      };
    }
  }
  return {
    categorySlug: "professional-offices",
    subcategoryName: (parts[1] || "General").trim(),
  };
}
