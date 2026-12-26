import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BlogPost } from "@/models/BlogPost";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: { slug: string } }
) {
  try {
    await connectToDatabase();
    const post = await BlogPost.findOne({
      slug: context.params.slug,
      published: true,
    }).lean();

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    return NextResponse.json({ post });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch post" },
      { status: 500 }
    );
  }
}
