import { NextResponse } from "next/server";
import { bookings, db, desc, eq, owners, properties, reports, users } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

export async function GET(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const [kycQueue, pendingListings, openReports, recentBookings] = await Promise.all([
    db
      .select({
        userId: owners.userId,
        businessName: owners.businessName,
        ownerType: owners.ownerType,
        kycStatus: owners.kycStatus,
        kycDocRef: owners.kycDocRef,
        propertyProofRef: owners.propertyProofRef,
        rejectionReason: owners.rejectionReason,
        createdAt: owners.createdAt,
        ownerName: users.name,
        ownerEmail: users.email,
      })
      .from(owners)
      .leftJoin(users, eq(owners.userId, users.id))
      .orderBy(desc(owners.createdAt))
      .limit(50),
    db
      .select({
        id: properties.id,
        title: properties.title,
        city: properties.city,
        area: properties.area,
        rent: properties.rent,
        status: properties.status,
        verified: properties.verified,
        createdAt: properties.createdAt,
      })
      .from(properties)
      .where(eq(properties.isDeleted, false))
      .orderBy(desc(properties.createdAt))
      .limit(50),
    db
      .select({
        id: reports.id,
        propertyId: reports.propertyId,
        reason: reports.reason,
        details: reports.details,
        status: reports.status,
        createdAt: reports.createdAt,
      })
      .from(reports)
      .orderBy(desc(reports.createdAt))
      .limit(50),
    db
      .select({
        id: bookings.id,
        propertyId: bookings.propertyId,
        seekerName: bookings.seekerName,
        paymentMethod: bookings.paymentMethod,
        paymentRef: bookings.paymentRef,
        totalAmount: bookings.totalAmount,
        status: bookings.status,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .orderBy(desc(bookings.createdAt))
      .limit(30),
  ]);

  return NextResponse.json({
    kycQueue,
    listings: pendingListings,
    reports: openReports,
    bookings: recentBookings,
  });
}
