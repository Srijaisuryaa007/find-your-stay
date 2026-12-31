import { db, pgClient } from "./index";
import {
  amenities,
  collegesAndCompanies,
  owners,
  properties,
  propertyImages,
  users,
} from "./schema";
import { generateSeedListings, HUBS } from "./seed-catalog";

async function main() {
  console.log("Seeding StayFinder database (200 listings across Chennai, Bengaluru, Pune)...");

  const amenityList = [
    { slug: "wifi", label: "High-Speed WiFi", icon: "wifi" },
    { slug: "ac", label: "Air Conditioning", icon: "wind" },
    { slug: "food", label: "Home-style Food", icon: "utensils" },
    { slug: "attached_bath", label: "Attached Bathroom", icon: "bath" },
    { slug: "parking", label: "Two-Wheeler Parking", icon: "bike" },
    { slug: "power_backup", label: "Power Backup", icon: "zap" },
    { slug: "washing_machine", label: "Washing Machine", icon: "shirt" },
  ];

  for (const a of amenityList) {
    await db
      .insert(amenities)
      .values(a)
      .onConflictDoNothing({ target: amenities.slug });
  }

  for (const hub of HUBS) {
    await db
      .insert(collegesAndCompanies)
      .values({
        slug: hub.slug,
        name: hub.name,
        kind: hub.kind,
        city: hub.city,
        area: hub.area,
        lat: hub.lat,
        lng: hub.lng,
        geo: { lat: hub.lat, lng: hub.lng },
      })
      .onConflictDoNothing({ target: collegesAndCompanies.slug });
  }

  const listings = generateSeedListings(200);
  const seenOwners = new Set<string>();

  for (const item of listings) {
    if (!seenOwners.has(item.ownerId)) {
      seenOwners.add(item.ownerId);
      await db
        .insert(users)
        .values({
          id: item.ownerId,
          name: item.ownerName,
          phone: item.ownerPhone,
          role: "owner",
          isDeleted: false,
        })
        .onConflictDoNothing({ target: users.id });

      await db
        .insert(owners)
        .values({
          userId: item.ownerId,
          businessName: item.ownerName,
          ownerType: item.ownerType,
          whatsappNumber: item.ownerPhone,
          kycStatus: item.ownerVerified ? "verified" : "pending",
        })
        .onConflictDoNothing({ target: owners.userId });
    }

    await db
      .insert(properties)
      .values({
        id: item.id,
        ownerId: item.ownerId,
        type: item.type,
        title: item.title,
        description: item.description,
        rent: item.rent,
        deposit: item.deposit,
        genderPref: item.genderPref,
        sharing: item.sharing,
        furnishing: item.furnishing,
        foodIncluded: item.foodIncluded,
        ac: item.ac,
        wifi: item.wifi,
        attachedBathroom: item.attachedBathroom,
        parking: item.parking,
        studentFriendly: item.studentFriendly,
        professionalFriendly: item.professionalFriendly,
        availableFrom: item.availableFrom,
        status: item.status,
        lat: item.lat,
        lng: item.lng,
        geo: { lat: item.lat, lng: item.lng },
        city: item.city,
        area: item.area,
        address: item.address,
        houseRules: item.houseRules,
        verified: item.verified,
        viewsCount: item.viewsCount,
      })
      .onConflictDoNothing({ target: properties.id });

    for (let idx = 0; idx < item.images.length; idx += 1) {
      await db.insert(propertyImages).values({
        propertyId: item.id,
        url: item.images[idx]!,
        position: idx,
      });
    }
  }

  console.log(`Seeded ${listings.length} properties and ${HUBS.length} hubs.`);
  await pgClient.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
