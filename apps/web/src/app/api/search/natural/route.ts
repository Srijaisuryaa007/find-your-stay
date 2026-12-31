import { NextResponse } from "next/server";
import { z } from "zod";
import { searchListings } from "@/server/listings-service";

const NaturalQuerySchema = z.object({
  query: z.string().trim().min(2).max(240),
  lang: z.enum(["en", "ta", "hi", "auto"]).default("auto"),
});

function parseNaturalQuery(raw: string) {
  const q = raw.toLowerCase();
  const filters: Record<string, unknown> = {};

  // City detection (English, Tamil, Hindi)
  if (/chennai|சென்னை|चेन्नई/.test(q)) filters.city = "Chennai";
  else if (/bengaluru|bangalore|பெங்களூர்|बेंगलुरु|बंगलोर/.test(q)) filters.city = "Bengaluru";
  else if (/pune|புனே|पुणे/.test(q)) filters.city = "Pune";
  else if (/hyderabad|ஹைதராபாத்|हैदराबाद/.test(q)) filters.city = "Hyderabad";
  else if (/coimbatore|கோவை|கோயம்புத்தூர்|कोयंबटूर/.test(q)) filters.city = "Coimbatore";

  // Gender preference detection (English, Tamil, Hindi)
  if (/boys|men|male|gents|ஆண்கள்|பையன்கள்|लड़कों|लड़के|बॉयज/.test(q)) {
    filters.genderPref = "boys";
  } else if (/girls|women|female|ladies|பெண்கள்|மகளிர்|लड़कियों|लड़कियां|गर्ल्स/.test(q)) {
    filters.genderPref = "girls";
  }

  // Property type
  if (/hostel|விடுதி|हॉस्टल/.test(q)) filters.type = "hostel";
  else if (/1\s*bhk|one bhk/.test(q)) filters.type = "one_bhk";
  else if (/1\s*rk|one rk|studio/.test(q)) filters.type = "one_rk";
  else if (/single room|தனி அறை|सिंगल रूम/.test(q)) filters.type = "single_room";
  else if (/\bpg\b|பிஜி|पीजी/.test(q)) filters.type = "pg";

  // Amenities (English, Tamil, Hindi)
  if (/food|meal|mess|உணவு|சாப்பாடு|खाना|भोजन|मेस/.test(q)) filters.foodIncluded = true;
  if (/\bac\b|air condition|ஏசி|एसी/.test(q)) filters.ac = true;
  if (/wifi|wi-fi|internet|வைஃபை|இணையம்|वाईफाई|वाई-फाई/.test(q)) filters.wifi = true;
  if (/parking|பார்க்கிங்|पार्किंग/.test(q)) filters.parking = true;
  if (/attached bath|bath|குளியலறை|बाथरूम/.test(q)) filters.attachedBathroom = true;

  // Budget parsing: e.g. "under 10000", "below 12k", "10k", "₹8000"
  const budgetMatch = q.match(/(?:under|below|max|upto|₹|rs\.?|கீழ்|कम)?\s*(\d{1,2})\s*k\b|\b(\d{4,6})\b/);
  if (budgetMatch) {
    const num = budgetMatch[1] ? Number(budgetMatch[1]) * 1000 : Number(budgetMatch[2]);
    if (Number.isFinite(num) && num >= 1500 && num <= 200000) {
      filters.maxRent = num;
    }
  }

  return filters;
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = NaturalQuerySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a search phrase" }, { status: 400 });
  }

  const extractedFilters = parseNaturalQuery(parsed.data.query);
  const result = await searchListings({
    ...extractedFilters,
    limit: 20,
  });

  return NextResponse.json({
    query: parsed.data.query,
    extractedFilters,
    total: result.total,
    items: result.items,
  });
}
