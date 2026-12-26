import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifySessionToken, AUTH_COOKIE_NAME } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { NowPage } from "@/models/NowPage";

export const dynamic = "force-dynamic";

export async function GET() {
  await connectToDatabase();
  let doc = await NowPage.findOne().lean();
  if (!doc) {
    doc = await NowPage.create({});
  }
  return NextResponse.json({ now: doc });
}

export async function PUT(req: NextRequest) {
  const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await verifySessionToken(token);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  await connectToDatabase();
  const doc = await NowPage.findOneAndUpdate(
    {},
    { $set: { content: body.content || "" } },
    { upsert: true, new: true }
  ).lean();

  revalidatePath("/now");
  return NextResponse.json({ now: doc });
}
