import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BlogImage } from "@/models/BlogImage";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const doc = await BlogImage.findById(context.params.id);
    if (!doc || !doc.data) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(doc.data), {
      status: 200,
      headers: {
        "Content-Type": doc.contentType || "image/png",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
}
