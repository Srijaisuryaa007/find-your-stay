export type PropertyType =
  | "pg"
  | "single_room"
  | "one_rk"
  | "one_bhk"
  | "two_bhk_shared"
  | "hostel";
export type GenderPref = "boys" | "girls" | "any";
export type SharingType = "single" | "double" | "triple" | "private";
export type Furnishing = "unfurnished" | "semi_furnished" | "fully_furnished";
export type PropertyStatus =
  | "vacant"
  | "occupied"
  | "draft"
  | "blocked"
  | "pending_review"
  | "live"
  | "paused"
  | "full"
  | "rejected";

export interface SeedHub {
  slug: string;
  name: string;
  kind: "college" | "company" | "tech_park";
  city: string;
  area: string;
  lat: number;
  lng: number;
}

export interface SeedListingRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerType: "owner" | "broker" | "pg_manager";
  ownerPhone: string;
  ownerVerified: boolean;
  type: PropertyType;
  title: string;
  description: string;
  rent: number;
  deposit: number;
  genderPref: GenderPref;
  sharing: SharingType;
  furnishing: Furnishing;
  foodIncluded: boolean;
  ac: boolean;
  wifi: boolean;
  attachedBathroom: boolean;
  parking: boolean;
  studentFriendly: boolean;
  professionalFriendly: boolean;
  availableFrom: string;
  status: PropertyStatus;
  lat: number;
  lng: number;
  city: string;
  area: string;
  address: string;
  houseRules: string[];
  verified: boolean;
  viewsCount: number;
  images: string[];
  nearbyHubs: string[];
  createdAt: string;
}

export const HUBS: SeedHub[] = [
  {
    slug: "iit-madras",
    name: "IIT Madras",
    kind: "college",
    city: "Chennai",
    area: "Adyar",
    lat: 12.9915,
    lng: 80.2337,
  },
  {
    slug: "anna-university",
    name: "Anna University",
    kind: "college",
    city: "Chennai",
    area: "Guindy",
    lat: 13.0109,
    lng: 80.2354,
  },
  {
    slug: "tidel-park-chennai",
    name: "TIDEL Park",
    kind: "tech_park",
    city: "Chennai",
    area: "Taramani",
    lat: 12.9896,
    lng: 80.2485,
  },
  {
    slug: "srm-kattankulathur",
    name: "SRM University",
    kind: "college",
    city: "Chennai",
    area: "Velachery",
    lat: 12.9788,
    lng: 80.2209,
  },
  {
    slug: "manyata-tech-park",
    name: "Manyata Tech Park",
    kind: "tech_park",
    city: "Bengaluru",
    area: "Nagawara",
    lat: 13.0458,
    lng: 77.6203,
  },
  {
    slug: "iisc-bengaluru",
    name: "IISc Bengaluru",
    kind: "college",
    city: "Bengaluru",
    area: "Malleshwaram",
    lat: 13.0219,
    lng: 77.5671,
  },
  {
    slug: "ecospace-bellandur",
    name: "RMZ Ecospace",
    kind: "tech_park",
    city: "Bengaluru",
    area: "Bellandur",
    lat: 12.9279,
    lng: 77.6808,
  },
  {
    slug: "rajiv-gandhi-infotech-park",
    name: "Hinjewadi IT Park",
    kind: "tech_park",
    city: "Pune",
    area: "Hinjewadi",
    lat: 18.5913,
    lng: 73.7389,
  },
  {
    slug: "coep-pune",
    name: "COEP Technological University",
    kind: "college",
    city: "Pune",
    area: "Shivajinagar",
    lat: 18.5293,
    lng: 73.8565,
  },
  {
    slug: "eon-it-park-kharadi",
    name: "EON IT Park",
    kind: "tech_park",
    city: "Pune",
    area: "Kharadi",
    lat: 18.5515,
    lng: 73.9511,
  },
  {
    slug: "hitec-city-hyderabad",
    name: "HITEC City",
    kind: "tech_park",
    city: "Hyderabad",
    area: "Madhapur",
    lat: 17.4435,
    lng: 78.3772,
  },
  {
    slug: "gachibowli-dlf",
    name: "Gachibowli IT Hub",
    kind: "tech_park",
    city: "Hyderabad",
    area: "Gachibowli",
    lat: 17.4401,
    lng: 78.3489,
  },
  {
    slug: "iiit-hyderabad",
    name: "IIIT Hyderabad",
    kind: "college",
    city: "Hyderabad",
    area: "Gachibowli",
    lat: 17.4449,
    lng: 78.3498,
  },
  {
    slug: "ameerpet-hyderabad",
    name: "Ameerpet",
    kind: "college",
    city: "Hyderabad",
    area: "Ameerpet",
    lat: 17.4375,
    lng: 78.4483,
  },
  {
    slug: "tidel-park-coimbatore",
    name: "TIDEL Park Coimbatore",
    kind: "tech_park",
    city: "Coimbatore",
    area: "Peelamedu",
    lat: 11.0283,
    lng: 77.0268,
  },
  {
    slug: "psg-tech-coimbatore",
    name: "PSG Tech",
    kind: "college",
    city: "Coimbatore",
    area: "Peelamedu",
    lat: 11.0247,
    lng: 77.0028,
  },
  {
    slug: "saravanampatti-it-park",
    name: "KCT Tech Park",
    kind: "tech_park",
    city: "Coimbatore",
    area: "Saravanampatti",
    lat: 11.0777,
    lng: 76.9897,
  },
  {
    slug: "rs-puram-coimbatore",
    name: "RS Puram",
    kind: "company",
    city: "Coimbatore",
    area: "RS Puram",
    lat: 11.0081,
    lng: 76.9498,
  },
];

const CITY_AREAS: Record<
  string,
  Array<{ area: string; lat: number; lng: number; hub: string }>
> = {
  Chennai: [
    { area: "Velachery", lat: 12.9756, lng: 80.2207, hub: "IIT Madras" },
    { area: "Adyar", lat: 13.0012, lng: 80.2565, hub: "IIT Madras" },
    { area: "Taramani", lat: 12.9862, lng: 80.2433, hub: "TIDEL Park" },
    { area: "Guindy", lat: 13.0067, lng: 80.2206, hub: "Anna University" },
    { area: "OMR Thoraipakkam", lat: 12.9416, lng: 80.2362, hub: "TIDEL Park" },
    { area: "Anna Nagar", lat: 13.085, lng: 80.2101, hub: "Anna University" },
  ],
  Bengaluru: [
    { area: "Koramangala", lat: 12.9352, lng: 77.6245, hub: "RMZ Ecospace" },
    { area: "HSR Layout", lat: 12.9121, lng: 77.6446, hub: "RMZ Ecospace" },
    { area: "Indiranagar", lat: 12.9784, lng: 77.6408, hub: "Manyata Tech Park" },
    { area: "BTM Layout", lat: 12.9166, lng: 77.6101, hub: "RMZ Ecospace" },
    { area: "Nagawara", lat: 13.0449, lng: 77.6143, hub: "Manyata Tech Park" },
    { area: "Malleshwaram", lat: 13.0031, lng: 77.5643, hub: "IISc Bengaluru" },
  ],
  Pune: [
    { area: "Hinjewadi", lat: 18.5913, lng: 73.7389, hub: "Hinjewadi IT Park" },
    { area: "Wakad", lat: 18.5987, lng: 73.7604, hub: "Hinjewadi IT Park" },
    { area: "Kharadi", lat: 18.5515, lng: 73.9511, hub: "EON IT Park" },
    { area: "Viman Nagar", lat: 18.5679, lng: 73.9143, hub: "EON IT Park" },
    { area: "Shivajinagar", lat: 18.5308, lng: 73.8475, hub: "COEP Technological University" },
    { area: "Kothrud", lat: 18.5074, lng: 73.8077, hub: "COEP Technological University" },
  ],
};

const ROOM_IMAGES = [
  "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=900&q=80",
];

const OWNERS = [
  { id: "00000000-0000-4000-8000-000000000101", name: "Ramesh Kumar", type: "pg_manager" as const, phone: "+919840123451", verified: true },
  { id: "00000000-0000-4000-8000-000000000102", name: "Lakshmi Narayanan", type: "owner" as const, phone: "+919840123452", verified: true },
  { id: "00000000-0000-4000-8000-000000000103", name: "Prakash Gowda", type: "pg_manager" as const, phone: "+919880123453", verified: true },
  { id: "00000000-0000-4000-8000-000000000104", name: "Sneha Kulkarni", type: "owner" as const, phone: "+919822123454", verified: true },
  { id: "00000000-0000-4000-8000-000000000105", name: "Arjun Properties", type: "broker" as const, phone: "+919845123455", verified: false },
];

const TYPES: PropertyType[] = [
  "pg",
  "single_room",
  "one_rk",
  "one_bhk",
  "two_bhk_shared",
  "hostel",
];
const GENDERS: GenderPref[] = ["boys", "girls", "any"];
const SHARINGS: SharingType[] = ["single", "double", "triple", "private"];
const FURNISHINGS: Furnishing[] = ["fully_furnished", "semi_furnished", "unfurnished"];

const TYPE_TITLES: Record<PropertyType, string[]> = {
  pg: ["GreenNest Coliving PG", "Sri Sai Executive PG", "UrbanStay PG", "MetroView PG"],
  single_room: ["Private Furnished Single Room", "Sunny Studio Single Room", "Independent Single Room"],
  one_rk: ["Compact 1RK with Kitchenette", "Modern 1RK Studio", "Ventilated 1RK Flat"],
  one_bhk: ["Spacious 1BHK for Bachelors", "Quiet 1BHK with Balcony", "Bright 1BHK Apartment"],
  two_bhk_shared: ["Single Room in 2BHK Shared Flat", "Master Bedroom in 2BHK Flat"],
  hostel: ["Campus Edge Student Hostel", "TechPark Backpackers & Hostel"],
};

export function generateSeedListings(count = 200): SeedListingRecord[] {
  const cities = ["Chennai", "Bengaluru", "Pune"] as const;
  const listings: SeedListingRecord[] = [];

  for (let i = 0; i < count; i += 1) {
    const city = cities[i % cities.length]!;
    const areaPool = CITY_AREAS[city]!;
    const areaObj = areaPool[i % areaPool.length]!;
    const type = TYPES[i % TYPES.length]!;
    const owner = OWNERS[i % OWNERS.length]!;
    const genderPref = type === "one_bhk" || type === "one_rk" ? "any" : GENDERS[i % GENDERS.length]!;
    const sharing =
      type === "one_bhk" || type === "one_rk" || type === "single_room"
        ? "private"
        : SHARINGS[i % 3]!;
    const furnishing = FURNISHINGS[i % FURNISHINGS.length]!;

    const baseRent =
      type === "hostel"
        ? 5500
        : type === "pg"
          ? 7500
          : type === "single_room"
            ? 8500
            : type === "two_bhk_shared"
              ? 10500
              : type === "one_rk"
                ? 11000
                : 15500;
    const rent = baseRent + ((i * 750) % 7500);
    const deposit = rent * (type === "pg" || type === "hostel" ? 1 : 2);

    const titlePool = TYPE_TITLES[type] ?? ["Furnished Room"];
    const baseTitle = titlePool[i % titlePool.length] ?? "Furnished Room";
    const title = `${baseTitle} in ${areaObj.area}`;

    const latOffset = ((i % 13) - 6) * 0.0022;
    const lngOffset = (((i * 7) % 13) - 6) * 0.0022;

    const idHex = (i + 1).toString(16).padStart(4, "0");
    const id = `10000000-0000-4000-8000-00000000${idHex}`;

    listings.push({
      id,
      ownerId: owner.id,
      ownerName: owner.name,
      ownerType: owner.type,
      ownerPhone: owner.phone,
      ownerVerified: owner.verified,
      type,
      title,
      description: `Clean, well-maintained ${type.replace("_", " ")} located in ${areaObj.area}, ${city}, just minutes from ${areaObj.hub}. Ideal for college students and working professionals with high-speed WiFi, 24/7 water supply, and easy metro/bus access.`,
      rent,
      deposit,
      genderPref,
      sharing,
      furnishing,
      foodIncluded: type === "pg" || type === "hostel" ? i % 2 === 0 : false,
      ac: i % 3 !== 0,
      wifi: true,
      attachedBathroom: i % 2 === 0,
      parking: i % 2 === 1,
      studentFriendly: true,
      professionalFriendly: true,
      availableFrom: new Date(Date.now() + (i % 14) * 86400000).toISOString().slice(0, 10),
      status: i % 18 === 0 ? "occupied" : "vacant",
      lat: Number((areaObj.lat + latOffset).toFixed(6)),
      lng: Number((areaObj.lng + lngOffset).toFixed(6)),
      city,
      area: areaObj.area,
      address: `${12 + (i % 80)}, ${areaObj.area} Main Road, near ${areaObj.hub}, ${city}`,
      houseRules: [
        "No loud music after 10:30 PM",
        "ID proof mandatory at move-in",
        genderPref === "any" ? "Visitors allowed in common area" : "Restricted visitor hours",
      ],
      verified: owner.verified,
      viewsCount: 40 + ((i * 19) % 450),
      images: [
        ROOM_IMAGES[i % ROOM_IMAGES.length]!,
        ROOM_IMAGES[(i + 1) % ROOM_IMAGES.length]!,
        ROOM_IMAGES[(i + 2) % ROOM_IMAGES.length]!,
      ],
      nearbyHubs: [areaObj.hub, `${areaObj.area} Bus Stop (400m)`],
      createdAt: new Date(Date.now() - i * 3600 * 1000).toISOString(),
    });
  }

  return listings;
}
