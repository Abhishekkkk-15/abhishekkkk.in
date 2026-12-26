import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BlogPost } from "@/models/BlogPost";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectToDatabase();
    const posts = await BlogPost.find({ published: true })
      .sort({ createdAt: -1 })
      .select("-content")
      .lean();
    return NextResponse.json({ posts });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch blogs" },
      { status: 500 }
    );
  }
}
