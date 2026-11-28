import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CATEGORIES = [
  { name: "Restaurants & Cafes", slug: "restaurants-and-cafes", icon: "Utensils", sortOrder: 1 },
  { name: "Grocery & Convenience", slug: "grocery-and-convenience", icon: "ShoppingBasket", sortOrder: 2 },
  { name: "Clothing & Fashion", slug: "clothing-and-fashion", icon: "Shirt", sortOrder: 3 },
  { name: "Healthcare", slug: "healthcare", icon: "Stethoscope", sortOrder: 4 },
  { name: "Education", slug: "education", icon: "GraduationCap", sortOrder: 5 },
  { name: "Hotels & Guest Houses", slug: "hotels-and-guest-houses", icon: "Hotel", sortOrder: 6 },
  { name: "Automobile Services", slug: "automobile-services", icon: "Car", sortOrder: 7 },
  { name: "Home & Repair Services", slug: "home-and-repair-services", icon: "Wrench", sortOrder: 8 },
  { name: "Professional Offices", slug: "professional-offices", icon: "Briefcase", sortOrder: 9 },
  { name: "Shopping & Retail", slug: "shopping-and-retail", icon: "Store", sortOrder: 10 },
  { name: "Beauty & Fitness", slug: "beauty-and-fitness", icon: "Sparkles", sortOrder: 11 },
  { name: "Travel & Tourism", slug: "travel-and-tourism", icon: "Plane", sortOrder: 12 },
  { name: "Real Estate & Property", slug: "real-estate-and-property", icon: "Building2", sortOrder: 13 },
  { name: "IT & Digital Marketing", slug: "it-and-digital-marketing", icon: "Laptop", sortOrder: 14 },
  { name: "Construction & Interiors", slug: "construction-and-interiors", icon: "Hammer", sortOrder: 15 },
  { name: "Other Local Businesses", slug: "other-local-businesses", icon: "MapPin", sortOrder: 99 },
];

const OSM_VALUE_TO_CATEGORY_SLUG = {
  restaurant: "restaurants-and-cafes",
  cafe: "restaurants-and-cafes",
  fast_food: "restaurants-and-cafes",
  food_court: "restaurants-and-cafes",
  ice_cream: "restaurants-and-cafes",
  supermarket: "grocery-and-convenience",
  convenience: "grocery-and-convenience",
  greengrocer: "grocery-and-convenience",
  butcher: "grocery-and-convenience",
  bakery: "grocery-and-convenience",
  beverages: "grocery-and-convenience",
  clothes: "clothing-and-fashion",
  fashion: "clothing-and-fashion",
  shoes: "clothing-and-fashion",
  jewelry: "clothing-and-fashion",
  tailor: "clothing-and-fashion",
  fabric: "clothing-and-fashion",
  hospital: "healthcare",
  clinic: "healthcare",
  doctors: "healthcare",
  doctor: "healthcare",
  dentist: "healthcare",
  pharmacy: "healthcare",
  school: "education",
  college: "education",
  university: "education",
  kindergarten: "education",
  language_school: "education",
  music_school: "education",
  hotel: "hotels-and-guest-houses",
  guest_house: "hotels-and-guest-houses",
  hostel: "hotels-and-guest-houses",
  motel: "hotels-and-guest-houses",
  apartment: "hotels-and-guest-houses",
  car: "automobile-services",
  car_repair: "automobile-services",
  car_parts: "automobile-services",
  motorcycle: "automobile-services",
  tyres: "automobile-services",
  fuel: "automobile-services",
  electrician: "home-and-repair-services",
  plumber: "home-and-repair-services",
  carpenter: "home-and-repair-services",
  painter: "home-and-repair-services",
  roofer: "home-and-repair-services",
  glaziery: "home-and-repair-services",
  hardware: "home-and-repair-services",
  doityourself: "home-and-repair-services",
  locksmith: "home-and-repair-services",
  company: "professional-offices",
  lawyer: "professional-offices",
  accountant: "professional-offices",
  architect: "construction-and-interiors",
  consulting: "professional-offices",
  estate_agent: "real-estate-and-property",
  insurance: "professional-offices",
  electronics: "shopping-and-retail",
  mobile_phone: "shopping-and-retail",
  department_store: "shopping-and-retail",
  variety_store: "shopping-and-retail",
  furniture: "shopping-and-retail",
  computer: "it-and-digital-marketing",
  optician: "shopping-and-retail",
  beauty: "beauty-and-fitness",
  hairdresser: "beauty-and-fitness",
  cosmetics: "beauty-and-fitness",
  fitness_centre: "beauty-and-fitness",
  sports_centre: "beauty-and-fitness",
  travel_agency: "travel-and-tourism",
  travel_agent: "travel-and-tourism",
  information: "travel-and-tourism",
  attraction: "travel-and-tourism",
};

function slugify(text, fallback = "item") {
  const normalized = String(text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || fallback;
}

function parseOsmCategory(rawCategory) {
  const str = String(rawCategory || "").trim();
  const match = str.match(/^([a-z_]+)\s*:\s*(.+)$/i);
  if (!match) {
    return { osmKey: null, osmValue: null, subName: null, catSlug: "other-local-businesses" };
  }
  const osmKey = match[1].toLowerCase();
  const subName = match[2].trim();
  const osmValue = subName.toLowerCase().replace(/\s+/g, "_");
  const catSlug = OSM_VALUE_TO_CATEGORY_SLUG[osmValue] || "other-local-businesses";
  return { osmKey, osmValue, subName, catSlug };
}

function normalizePhone(phone) {
  if (!phone) return null;
  const cleaned = String(phone).split(/[;,]/)[0].trim();
  return cleaned || null;
}

async function main() {
  console.log("Seeding users, cities, and categories...");
  const [adminHash, ownerHash, customerHash] = await Promise.all([
    bcrypt.hash("Admin@12345", 10),
    bcrypt.hash("Owner@12345", 10),
    bcrypt.hash("User@12345", 10),
  ]);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@siliguribiz.in" },
    update: {},
    create: {
      name: "Platform Admin",
      email: "admin@siliguribiz.in",
      phone: "+91 98000 00000",
      passwordHash: adminHash,
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "owner@siliguribiz.in" },
    update: {},
    create: {
      name: "Demo Business Owner",
      email: "owner@siliguribiz.in",
      phone: "+91 98000 00001",
      passwordHash: ownerHash,
      role: "OWNER",
    },
  });

  await prisma.user.upsert({
    where: { email: "customer@siliguribiz.in" },
    update: {},
    create: {
      name: "Demo Customer",
      email: "customer@siliguribiz.in",
      phone: "+91 98000 00002",
      passwordHash: customerHash,
      role: "CUSTOMER",
    },
  });

  const citiesData = [
    { name: "Siliguri", slug: "siliguri", state: "West Bengal", launchStage: 1, isActive: true },
    { name: "Matigara", slug: "matigara", state: "West Bengal", launchStage: 2, isActive: true },
    { name: "Bagdogra", slug: "bagdogra", state: "West Bengal", launchStage: 2, isActive: true },
    { name: "Salugara", slug: "salugara", state: "West Bengal", launchStage: 2, isActive: true },
    { name: "Naxalbari", slug: "naxalbari", state: "West Bengal", launchStage: 2, isActive: true },
  ];

  const cityBySlug = new Map();
  for (const c of citiesData) {
    const city = await prisma.city.upsert({
      where: { slug: c.slug },
      update: { name: c.name, launchStage: c.launchStage, isActive: c.isActive },
      create: c,
    });
    cityBySlug.set(c.slug, city);
  }
  const siliguriCity = cityBySlug.get("siliguri");

  const categoryBySlug = new Map();
  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, icon: cat.icon, sortOrder: cat.sortOrder },
      create: cat,
    });
    categoryBySlug.set(cat.slug, record);
  }

  const jsonPath = path.join(__dirname, "data", "siliguri_v1_osm.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No V1 JSON export found at", jsonPath);
    return;
  }

  const rawRows = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  console.log(`Found ${rawRows.length} V1 OSM records. Importing...`);

  const existingSources = await prisma.dataSource.findMany({
    where: { osmType: { not: null }, osmId: { not: null } },
    select: { osmType: true, osmId: true },
  });
  const seenOsm = new Set(existingSources.map((s) => `${s.osmType}:${s.osmId}`));

  const existingSlugs = new Set(
    (await prisma.business.findMany({ select: { slug: true } })).map((b) => b.slug)
  );
  const localityCache = new Map();
  for (const loc of await prisma.locality.findMany({ where: { cityId: siliguriCity.id } })) {
    localityCache.set(loc.slug, loc);
  }
  const subcategoryCache = new Map();
  for (const sub of await prisma.subcategory.findMany()) {
    subcategoryCache.set(`${sub.categoryId}:${sub.slug}`, sub);
  }

  let inserted = 0;
  let skipped = 0;

  for (const row of rawRows) {
    const name = String(row.business_name || "").trim();
    const osmType = String(row.osm_type || "").trim();
    const osmId = String(row.osm_id || "").trim();
    if (!name || !osmType || !osmId) {
      skipped += 1;
      continue;
    }
    const osmKeyPair = `${osmType}:${osmId}`;
    if (seenOsm.has(osmKeyPair)) {
      skipped += 1;
      continue;
    }
    seenOsm.add(osmKeyPair);

    const parsedCat = parseOsmCategory(row.category);
    const category = categoryBySlug.get(parsedCat.catSlug) || categoryBySlug.get("other-local-businesses");

    let subcategoryId = null;
    if (parsedCat.subName) {
      const subSlug = slugify(parsedCat.subName);
      const cacheKey = `${category.id}:${subSlug}`;
      let sub = subcategoryCache.get(cacheKey);
      if (!sub) {
        sub = await prisma.subcategory.upsert({
          where: { categoryId_slug: { categoryId: category.id, slug: subSlug } },
          update: {},
          create: {
            categoryId: category.id,
            name: parsedCat.subName,
            slug: subSlug,
            osmTagKey: parsedCat.osmKey,
            osmTagValue: parsedCat.osmValue,
          },
        });
        subcategoryCache.set(cacheKey, sub);
      }
      subcategoryId = sub.id;
    }

    let localityId = null;
    const rawLocality = String(row.locality || "").trim();
    if (rawLocality) {
      const locSlug = slugify(rawLocality);
      let loc = localityCache.get(locSlug);
      if (!loc) {
        loc = await prisma.locality.upsert({
          where: { cityId_slug: { cityId: siliguriCity.id, slug: locSlug } },
          update: {},
          create: {
            cityId: siliguriCity.id,
            name: rawLocality,
            slug: locSlug,
            pincode: row.postcode ? String(row.postcode).trim() : null,
          },
        });
        localityCache.set(locSlug, loc);
      }
      localityId = loc.id;
    }

    const baseSlug = slugify(`${name}-siliguri`, `biz-${osmId}`);
    let uniqueSlug = baseSlug;
    let counter = 2;
    while (existingSlugs.has(uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter += 1;
    }
    existingSlugs.add(uniqueSlug);

    const phone = normalizePhone(row.phone);
    const website = row.website ? String(row.website).trim() : null;
    const email = row.email ? String(row.email).trim() : null;
    const openingHours = row.opening_hours ? String(row.opening_hours).trim() : null;

    await prisma.business.create({
      data: {
        name,
        slug: uniqueSlug,
        description: parsedCat.subName
          ? `${name} is listed under ${parsedCat.subName} in Siliguri.`
          : `${name} is a local business in Siliguri.`,
        listingStatus: "APPROVED",
        verificationStatus: "IMPORTED",
        planTier: "FREE",
        isFeatured: false,
        sourceAttribution: "© OpenStreetMap contributors (ODbL)",
        publishedAt: new Date(),
        categories: {
          create: {
            categoryId: category.id,
            subcategoryId,
            isPrimary: true,
          },
        },
        locations: {
          create: {
            cityId: siliguriCity.id,
            localityId,
            addressLine: row.address ? String(row.address).trim() : null,
            postcode: row.postcode ? String(row.postcode).trim() : null,
            latitude: typeof row.latitude === "number" ? row.latitude : null,
            longitude: typeof row.longitude === "number" ? row.longitude : null,
            isPrimary: true,
          },
        },
        contacts:
          phone || email || website
            ? {
                create: {
                  phone,
                  whatsapp: phone,
                  email,
                  website,
                  isPrimary: true,
                },
              }
            : undefined,
        hours: openingHours
          ? {
              create: {
                dayOfWeek: "ALL",
                rawText: openingHours,
              },
            }
          : undefined,
        dataSources: {
          create: {
            sourceName: "OpenStreetMap",
            osmType,
            osmId,
            sourceUrl: row.source_url || `https://www.openstreetmap.org/${osmType}/${osmId}`,
            rawTagsJson: row.raw_tags || null,
            collectedAt: row.collected_at_utc ? new Date(row.collected_at_utc) : new Date(),
            usagePermission: "ODbL",
          },
        },
      },
    });
    inserted += 1;
  }

  if (inserted > 0) {
    await prisma.importJob.create({
      data: {
        sourceName: "OpenStreetMap V1 SQLite",
        fileName: "businesses.db",
        totalRows: rawRows.length,
        insertedRows: inserted,
        updatedRows: 0,
        skippedRows: skipped,
        duplicateFlags: 0,
        status: "COMPLETED",
        createdById: adminUser.id,
      },
    });
  }

  console.log(`Seed complete: inserted=${inserted}, skipped=${skipped}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
