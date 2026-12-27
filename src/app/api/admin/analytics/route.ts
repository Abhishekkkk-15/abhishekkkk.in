import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, AUTH_COOKIE_NAME } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Visitor } from "@/models/Visitor";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await verifySessionToken(token);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const totalUnique = await Visitor.countDocuments();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const activeToday = await Visitor.countDocuments({
      lastVisitedAt: { $gte: startOfDay },
    });

    const recent = await Visitor.find()
      .sort({ lastVisitedAt: -1 })
      .limit(50)
      .select("city country lastPath source visitCount lastVisitedAt -_id")
      .lean();

    const topCities = await Visitor.aggregate([
      { $group: { _id: { city: "$city", country: "$country" }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]);

    const topSources = await Visitor.aggregate([
      { $group: { _id: { $ifNull: ["$source", "Direct"] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]);

    return NextResponse.json({
      totalUnique,
      activeToday,
      recent,
      topCities: topCities.map((c) => ({
        city: c._id.city || "Unknown",
        country: c._id.country || "",
        count: c.count,
      })),
      topSources: topSources.map((s) => ({
        source: s._id || "Direct",
        count: s.count,
      })),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load analytics" },
      { status: 500 }
    );
  }
}
