import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const EXPANSION_CITIES = [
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

const SILIGURI_LOCALITIES = [
  { name: "Sevoke Road", pincode: "734001" },
  { name: "Hill Cart Road", pincode: "734001" },
  { name: "Pradhan Nagar", pincode: "734003" },
  { name: "Hakimpara", pincode: "734001" },
  { name: "Deshbandhu Para", pincode: "734004" },
  { name: "Bidhan Road", pincode: "734001" },
  { name: "Ashrampara", pincode: "734001" },
  { name: "Khalpara", pincode: "734005" },
  { name: "Station Feeder Road", pincode: "734005" },
  { name: "Milan Pally", pincode: "734005" },
  { name: "Shivmandir", pincode: "734011" },
  { name: "Matigara", pincode: "734010" },
  { name: "Salugara", pincode: "734008" },
  { name: "Bagdogra", pincode: "734014" },
  { name: "Siliguri Central", pincode: "734001" },
];

const CATEGORIES = [
  { name: "Restaurants & Cafes", slug: "restaurants-cafes", icon: "utensils", description: "Restaurants, cafes, bakeries, fast food, and sweet shops", sortOrder: 1, osmValues: ["restaurant", "cafe", "fast_food", "food_court", "ice_cream", "bakery"] },
  { name: "Healthcare & Clinics", slug: "healthcare", icon: "heart-pulse", description: "Doctors, dentists, clinics, pharmacies, and hospitals", sortOrder: 2, osmValues: ["hospital", "clinic", "doctors", "doctor", "dentist", "pharmacy"] },
  { name: "Education & Coaching", slug: "education", icon: "graduation-cap", description: "Schools, colleges, coaching centres, and training institutes", sortOrder: 3, osmValues: ["school", "college", "university", "kindergarten", "language_school", "music_school"] },
  { name: "Hotels & Guest Houses", slug: "hotels-guest-houses", icon: "bed", description: "Hotels, resorts, guest houses, and homestays", sortOrder: 4, osmValues: ["hotel", "guest_house", "hostel", "motel", "apartment"] },
  { name: "Grocery & Convenience", slug: "grocery-convenience", icon: "shopping-basket", description: "Supermarkets, kirana stores, fresh produce, and daily needs", sortOrder: 5, osmValues: ["supermarket", "convenience", "greengrocer", "butcher", "beverages"] },
  { name: "Clothing & Fashion", slug: "clothing-fashion", icon: "shirt", description: "Clothing stores, boutiques, footwear, jewellery, and tailors", sortOrder: 6, osmValues: ["clothes", "fashion", "shoes", "jewelry", "tailor", "fabric"] },
  { name: "Shopping & Showrooms", slug: "shopping-retail", icon: "store", description: "Electronics, mobile stores, furniture, optics, and department stores", sortOrder: 7, osmValues: ["electronics", "mobile_phone", "department_store", "variety_store", "furniture", "computer", "optician"] },
  { name: "Automobile & Garages", slug: "automobile-services", icon: "car", description: "Car & bike dealers, repair garages, spare parts, and fuel stations", sortOrder: 8, osmValues: ["car", "car_repair", "car_parts", "motorcycle", "tyres", "fuel"] },
  { name: "Home & Repair Services", slug: "home-repair-services", icon: "wrench", description: "Electricians, plumbers, carpenters, hardware, and home repair", sortOrder: 9, osmValues: ["electrician", "plumber", "carpenter", "painter", "roofer", "glaziery", "hardware", "doityourself", "locksmith"] },
  { name: "Interior & Construction", slug: "interior-construction", icon: "building-2", description: "Interior designers, architects, contractors, and builders", sortOrder: 10, osmValues: ["architect"] },
  { name: "IT & Digital Agencies", slug: "it-digital-agencies", icon: "laptop", description: "Software firms, web developers, and digital marketing agencies", sortOrder: 11, osmValues: ["it"] },
  { name: "Real Estate & Property", slug: "real-estate-property", icon: "home", description: "Property dealers, real estate agents, and housing consultants", sortOrder: 12, osmValues: ["estate_agent"] },
  { name: "Travel & Tourism", slug: "travel-tourism", icon: "plane", description: "Travel agencies, tour operators, and sightseeing services", sortOrder: 13, osmValues: ["travel_agency", "travel_agent", "information", "attraction"] },
  { name: "Beauty, Spa & Fitness", slug: "beauty-fitness", icon: "sparkles", description: "Salons, spas, gyms, yoga, and wellness centres", sortOrder: 14, osmValues: ["beauty", "hairdresser", "cosmetics", "fitness_centre", "sports_centre"] },
  { name: "Lawyers, CA & Consultants", slug: "professional-offices", icon: "briefcase", description: "Lawyers, chartered accountants, insurance, and business offices", sortOrder: 15, osmValues: ["company", "lawyer", "accountant", "consulting", "insurance"] },
];

function slugify(value, fallback = "item") {
  const normalized = String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || fallback;
}

function mapOsmCategory(rawCategory) {
  const parts = String(rawCategory || "").split(":");
  const key = parts.length > 1 ? parts[0].trim().toLowerCase() : "amenity";
  const label = (parts[1] || parts[0] || "General").trim();
  const osmVal = label.toLowerCase().replace(/\s+/g, "_");
  for (const cat of CATEGORIES) {
    if (cat.osmValues.includes(osmVal)) {
      return { categorySlug: cat.slug, subName: label, osmKey: key, osmVal };
    }
  }
  return { categorySlug: "professional-offices", subName: label, osmKey: key, osmVal };
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

async function main() {
  console.log("Seeding cities, localities, categories, and demo users...");

  const cityBySlug = new Map();
  for (const city of EXPANSION_CITIES) {
    const saved = await prisma.city.upsert({
      where: { slug: city.slug },
      update: { name: city.name, state: city.state, launchStage: city.launchStage, isActive: city.isActive },
      create: city,
    });
    cityBySlug.set(saved.slug, saved);
  }
  const siliguri = cityBySlug.get("siliguri");

  const localityBySlug = new Map();
  for (const loc of SILIGURI_LOCALITIES) {
    const locSlug = slugify(loc.name);
    const saved = await prisma.locality.upsert({
      where: { cityId_slug: { cityId: siliguri.id, slug: locSlug } },
      update: { name: loc.name, pincode: loc.pincode },
      create: { cityId: siliguri.id, name: loc.name, slug: locSlug, pincode: loc.pincode },
    });
    localityBySlug.set(locSlug, saved);
  }

  const categoryBySlug = new Map();
  for (const cat of CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, icon: cat.icon, description: cat.description, sortOrder: cat.sortOrder },
      create: { name: cat.name, slug: cat.slug, icon: cat.icon, description: cat.description, sortOrder: cat.sortOrder },
    });
    categoryBySlug.set(saved.slug, saved);
  }

  const adminPass = await bcrypt.hash("Admin@123", 10);
  const ownerPass = await bcrypt.hash("Owner@123", 10);
  const customerPass = await bcrypt.hash("Customer@123", 10);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@siliguribiz.local" },
    update: {},
    create: { name: "Platform Admin", email: "admin@siliguribiz.local", phone: "+91 98000 00000", passwordHash: adminPass, role: "ADMIN" },
  });
  const ownerUser = await prisma.user.upsert({
    where: { email: "owner@siliguribiz.local" },
    update: {},
    create: { name: "Rajesh Sharma", email: "owner@siliguribiz.local", phone: "+91 98320 11223", passwordHash: ownerPass, role: "OWNER" },
  });
  const customerUser = await prisma.user.upsert({
    where: { email: "customer@siliguribiz.local" },
    update: {},
    create: { name: "Ananya Roy", email: "customer@siliguribiz.local", phone: "+91 97330 44556", passwordHash: customerPass, role: "CUSTOMER" },
  });

  // Bulk import V1 OSM JSON if present (idempotent per (osmType, osmId))
  const jsonPath = path.join(process.cwd(), "prisma", "data", "siliguri_v1_osm.json");
  if (fs.existsSync(jsonPath)) {
    const rows = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
    const existingSources = await prisma.dataSource.findMany({
      where: { sourceName: "OpenStreetMap" },
      select: { osmType: true, osmId: true },
    });
    const existingOsmKeys = new Set(
      existingSources.map((s) => `${s.osmType || ""}:${s.osmId || ""}`)
    );

    const usedSlugs = new Set(
      (await prisma.business.findMany({ select: { slug: true } })).map((b) => b.slug)
    );
    const existingSubcats = await prisma.subcategory.findMany();
    const subcatCache = new Map(
      existingSubcats.map((s) => [`${s.categoryId}:${s.slug}`, s])
    );

    const bizRows = [];
    const bizCatRows = [];
    const bizLocRows = [];
    const bizContactRows = [];
    const bizHourRows = [];
    const dataSourceRows = [];
    let skipped = 0;

    for (const row of rows) {
      const name = String(row.business_name || "").trim();
      if (!name) {
        skipped += 1;
        continue;
      }
      const osmType = String(row.osm_type || "").trim();
      const osmId = String(row.osm_id || "").trim();
      const osmKey = `${osmType}:${osmId}`;
      if (osmType && osmId && existingOsmKeys.has(osmKey)) {
        continue;
      }
      if (osmType && osmId) {
        existingOsmKeys.add(osmKey);
      }

      const baseSlug = slugify(name, "business");
      let slug = `${baseSlug}-siliguri`;
      if (usedSlugs.has(slug)) {
        slug = `${baseSlug}-${osmType || "osm"}-${osmId || bizRows.length}`;
      }
      let counter = 2;
      while (usedSlugs.has(slug)) {
        slug = `${baseSlug}-${osmId}-${counter++}`;
      }
      usedSlugs.add(slug);

      const mapped = mapOsmCategory(row.category);
      const category = categoryBySlug.get(mapped.categorySlug);
      const subSlug = slugify(mapped.subName, "general");
      const subCacheKey = `${category.id}:${subSlug}`;
      let subcat = subcatCache.get(subCacheKey);
      if (!subcat) {
        subcat = await prisma.subcategory.upsert({
          where: { categoryId_slug: { categoryId: category.id, slug: subSlug } },
          update: {},
          create: {
            categoryId: category.id,
            name: mapped.subName || "General",
            slug: subSlug,
            osmTagKey: mapped.osmKey,
            osmTagValue: mapped.osmVal,
          },
        });
        subcatCache.set(subCacheKey, subcat);
      }

      let locality = null;
      const rawLocality = String(row.locality || "").trim();
      const rawAddr = String(row.address || "").toLowerCase();
      if (rawLocality) {
        const locSlug = slugify(rawLocality);
        locality = localityBySlug.get(locSlug);
        if (!locality) {
          locality = await prisma.locality.upsert({
            where: { cityId_slug: { cityId: siliguri.id, slug: locSlug } },
            update: {},
            create: { cityId: siliguri.id, name: rawLocality, slug: locSlug, pincode: row.postcode || null },
          });
          localityBySlug.set(locSlug, locality);
        }
      } else {
        for (const locObj of localityBySlug.values()) {
          if (rawAddr.includes(locObj.name.toLowerCase())) {
            locality = locObj;
            break;
          }
        }
      }

      const businessId = crypto.randomUUID();
      const now = new Date();
      bizRows.push({
        id: businessId,
        name,
        slug,
        description: `${mapped.subName} in ${locality ? locality.name + ", " : ""}Siliguri. Imported from OpenStreetMap public records.`,
        listingStatus: "APPROVED",
        verificationStatus: "IMPORTED",
        planTier: "FREE",
        isFeatured: false,
        sourceAttribution: "© OpenStreetMap contributors (ODbL)",
        publishedAt: now,
        createdAt: now,
        updatedAt: now,
      });

      bizCatRows.push({
        id: crypto.randomUUID(),
        businessId,
        categoryId: category.id,
        subcategoryId: subcat.id,
        isPrimary: true,
      });

      bizLocRows.push({
        id: crypto.randomUUID(),
        businessId,
        cityId: siliguri.id,
        localityId: locality ? locality.id : null,
        addressLine: row.address || null,
        postcode: row.postcode || null,
        latitude: typeof row.latitude === "number" ? row.latitude : null,
        longitude: typeof row.longitude === "number" ? row.longitude : null,
        isPrimary: true,
      });

      if (row.phone || row.email || row.website) {
        bizContactRows.push({
          id: crypto.randomUUID(),
          businessId,
          phone: row.phone || null,
          whatsapp: row.phone || null,
          email: row.email || null,
          website: row.website || null,
          isPrimary: true,
        });
      }

      if (row.opening_hours) {
        bizHourRows.push({
          id: crypto.randomUUID(),
          businessId,
          dayOfWeek: "ALL",
          rawText: row.opening_hours,
        });
      }

      dataSourceRows.push({
        id: crypto.randomUUID(),
        businessId,
        sourceName: "OpenStreetMap",
        osmType: osmType || null,
        osmId: osmId || null,
        sourceUrl: row.source_url || null,
        rawTagsJson: row.raw_tags || null,
        collectedAt: row.collected_at_utc ? new Date(row.collected_at_utc) : now,
        lastSyncedAt: now,
        usagePermission: "ODbL",
      });
    }

    if (bizRows.length > 0) {
      console.log(`Bulk inserting ${bizRows.length} Siliguri OSM records...`);
      for (const batch of chunk(bizRows, 250)) {
        await prisma.business.createMany({ data: batch });
      }
      for (const batch of chunk(bizCatRows, 250)) {
        await prisma.businessCategory.createMany({ data: batch });
      }
      for (const batch of chunk(bizLocRows, 250)) {
        await prisma.businessLocation.createMany({ data: batch });
      }
      for (const batch of chunk(bizContactRows, 250)) {
        await prisma.businessContact.createMany({ data: batch });
      }
      for (const batch of chunk(bizHourRows, 250)) {
        await prisma.businessHour.createMany({ data: batch });
      }
      for (const batch of chunk(dataSourceRows, 250)) {
        await prisma.dataSource.createMany({ data: batch });
      }

      await prisma.importJob.create({
        data: {
          sourceName: "OpenStreetMap V1 SQLite",
          fileName: "businesses.db",
          totalRows: rows.length,
          insertedRows: bizRows.length,
          skippedRows: skipped,
          status: "COMPLETED",
          createdById: adminUser.id,
        },
      });
      console.log(`Completed V1 OSM import: ${bizRows.length} inserted, ${skipped} skipped.`);
    } else {
      console.log(`Skipping V1 OSM import (all ${existingOsmKeys.size} OSM records already present).`);
    }
  }

  // Seed 4 curated showcase listings if not yet present
  const showcaseSamples = [
    {
      name: "Sevoke Spice Kitchen",
      slug: "sevoke-spice-kitchen-siliguri",
      categorySlug: "restaurants-cafes",
      localitySlug: "sevoke-road",
      addressLine: "2nd Mile, Sevoke Road, Near Cosmos Mall, Siliguri",
      postcode: "734001",
      phone: "+91 98320 11223",
      whatsapp: "+91 98320 11223",
      email: "hello@sevokespice.example",
      website: "https://sevokespice.example",
      description: "Family dining restaurant & artisan bakery serving North Indian, Bengali, and Tibetan cuisine on Sevoke Road.",
      listingStatus: "APPROVED",
      verificationStatus: "CLAIMED",
      planTier: "FEATURED",
      isFeatured: true,
      hours: "11:00 AM - 10:30 PM (Daily)",
      services: [
        { name: "Family Thali & Dining", priceLabel: "From ₹240" },
        { name: "Corporate Catering", priceLabel: "Custom quote" },
      ],
    },
    {
      name: "North Bengal Dental & Implant Centre",
      slug: "north-bengal-dental-siliguri",
      categorySlug: "healthcare",
      localitySlug: "pradhan-nagar",
      addressLine: "Nivedita Road, Pradhan Nagar, Siliguri",
      postcode: "734003",
      phone: "+91 98321 55667",
      whatsapp: "+91 98321 55667",
      email: "care@nbdental.example",
      description: "Multi-specialty dental clinic offering painless root canal, orthodontics, and digital X-ray diagnostics.",
      listingStatus: "APPROVED",
      verificationStatus: "VERIFIED",
      planTier: "PREMIUM",
      isFeatured: true,
      hours: "10:00 AM - 8:00 PM (Mon-Sat)",
      services: [
        { name: "Dental Consultation", priceLabel: "₹300" },
        { name: "Scaling & Polishing", priceLabel: "₹1,200" },
      ],
    },
    {
      name: "Terai HomeCraft Interiors",
      slug: "terai-homecraft-interiors-siliguri",
      categorySlug: "interior-construction",
      localitySlug: "hakimpara",
      addressLine: "Subhas Pally, Hakimpara, Siliguri",
      postcode: "734001",
      phone: "+91 98324 77889",
      whatsapp: "+91 98324 77889",
      description: "Turnkey modular kitchen, residential interior design, and renovation studio serving Siliguri & Matigara.",
      listingStatus: "APPROVED",
      verificationStatus: "CLAIMED",
      planTier: "FEATURED",
      isFeatured: true,
      hours: "10:00 AM - 7:00 PM (Mon-Sat)",
      services: [
        { name: "Modular Kitchen Design", priceLabel: "From ₹1.2L" },
        { name: "3D Home Interior Consultation", priceLabel: "₹1,500" },
      ],
    },
    {
      name: "Bagdogra Quick Fix Electricians",
      slug: "bagdogra-quick-fix-electricians",
      categorySlug: "home-repair-services",
      localitySlug: "bagdogra",
      addressLine: "Bihar More, Bagdogra, Siliguri",
      postcode: "734014",
      phone: "+91 98329 90011",
      whatsapp: "+91 98329 90011",
      description: "24/7 residential wiring, inverter installation, AC servicing, and appliance repair across Bagdogra and Matigara.",
      listingStatus: "PENDING",
      verificationStatus: "CLAIMED",
      planTier: "FREE",
      isFeatured: false,
      hours: "8:00 AM - 9:00 PM",
      services: [
        { name: "Home Inspection & Fault Check", priceLabel: "₹250" },
      ],
    },
  ];

  for (const sample of showcaseSamples) {
    const exists = await prisma.business.findUnique({ where: { slug: sample.slug } });
    if (exists) continue;

    const cat = categoryBySlug.get(sample.categorySlug);
    const loc = localityBySlug.get(sample.localitySlug);
    const created = await prisma.business.create({
      data: {
        name: sample.name,
        slug: sample.slug,
        description: sample.description,
        listingStatus: sample.listingStatus,
        verificationStatus: sample.verificationStatus,
        planTier: sample.planTier,
        isFeatured: sample.isFeatured,
        ratingAvg: sample.listingStatus === "APPROVED" ? 4.8 : 0,
        reviewCount: sample.listingStatus === "APPROVED" ? 1 : 0,
        viewCount: sample.listingStatus === "APPROVED" ? 142 : 0,
        sourceAttribution: "Direct Owner Submission",
        publishedAt: sample.listingStatus === "APPROVED" ? new Date() : null,
        categories: { create: [{ categoryId: cat.id, isPrimary: true }] },
        locations: {
          create: [{
            cityId: siliguri.id,
            localityId: loc ? loc.id : null,
            addressLine: sample.addressLine,
            postcode: sample.postcode,
            isPrimary: true,
          }],
        },
        contacts: {
          create: [{
            phone: sample.phone,
            whatsapp: sample.whatsapp,
            email: sample.email || null,
            website: sample.website || null,
            isPrimary: true,
          }],
        },
        hours: { create: [{ dayOfWeek: "ALL", rawText: sample.hours }] },
        services: { create: sample.services },
        owners: {
          create: [{
            userId: ownerUser.id,
            role: "OWNER",
            claimStatus: "APPROVED",
            proofContact: sample.phone,
            reviewedAt: new Date(),
            reviewedById: adminUser.id,
          }],
        },
        dataSources: {
          create: [{
            sourceName: "OwnerSubmission",
            usagePermission: "OwnerSubmitted",
          }],
        },
      },
    });

    if (sample.listingStatus === "APPROVED") {
      await prisma.review.create({
        data: {
          businessId: created.id,
          userId: customerUser.id,
          reviewerName: customerUser.name,
          rating: 5,
          title: "Prompt & reliable service",
          comment: "Great experience in Siliguri — easy to reach and very helpful staff.",
          status: "PUBLISHED",
        },
      });
    }
  }

  console.log("Seed finished successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
