import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { connectToDatabase } from "@/lib/mongodb";
import { Visitor } from "@/models/Visitor";

export const dynamic = "force-dynamic";

const BOT_REGEX =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse|headless/i;

export async function POST(req: NextRequest) {
  try {
    const ua = req.headers.get("user-agent") || "";
    if (!ua || BOT_REGEX.test(ua)) {
      return NextResponse.json({ ignored: true });
    }

    const body = await req.json().catch(() => ({}));
    const lastPath =
      typeof body.path === "string" && body.path.startsWith("/")
        ? body.path.slice(0, 120)
        : "/";

    if (lastPath.startsWith("/admin") || lastPath.startsWith("/api")) {
      return NextResponse.json({ ignored: true });
    }

    const forwarded = req.headers.get("x-forwarded-for");
    const ip =
      (forwarded ? forwarded.split(",")[0].trim() : null) ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    const salt = process.env.JWT_SECRET || "portfolio-visitor-salt";
    const visitorHash = crypto
      .createHash("sha256")
      .update(`${ip}|${ua}|${salt}`)
      .digest("hex");

    await connectToDatabase();
    const existing = await Visitor.findOne({ visitorHash }).lean();

    let city =
      req.headers.get("x-vercel-ip-city") ||
      req.headers.get("cf-ipcity") ||
      (existing as any)?.city ||
      "";
    let country =
      req.headers.get("x-vercel-ip-country") ||
      req.headers.get("cf-ipcountry") ||
      (existing as any)?.country ||
      "";

    if (city) {
      try {
        city = decodeURIComponent(city);
      } catch {
        // keep raw
      }
    }

    // Fallback geo-IP lookup only on first visit if headers aren't present
    if (!city && ip !== "127.0.0.1" && ip !== "::1") {
      try {
        const geoRes = await fetch(`http://ip-api.com/json/${ip}?fields=city,countryCode`, {
          signal: AbortSignal.timeout(1500),
        });
        if (geoRes.ok) {
          const geo = await geoRes.json();
          if (geo.city) city = geo.city;
          if (geo.countryCode) country = geo.countryCode;
        }
      } catch {
        // ignore geo lookup timeout
      }
    }

    await Visitor.findOneAndUpdate(
      { visitorHash },
      {
        $set: {
          city: city || "Local / Unknown",
          country: country || "",
          lastPath,
          lastVisitedAt: new Date(),
        },
        $inc: { visitCount: 1 },
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
