import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifySessionToken, AUTH_COOKIE_NAME } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { BlogPost } from "@/models/BlogPost";

export const dynamic = "force-dynamic";

async function requireAdmin(req: NextRequest) {
  const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return false;
  try {
    await verifySessionToken(token);
    return true;
  } catch {
    return false;
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: { id: string } }
) {
  if (!(await requireAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    await connectToDatabase();

    const update: Record<string, any> = {};
    if (typeof body.title === "string") update.title = body.title.trim();
    if (typeof body.slug === "string") {
      update.slug = body.slug
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "");
    }
    if (typeof body.excerpt === "string") update.excerpt = body.excerpt;
    if (typeof body.content === "string") update.content = body.content;
    if (typeof body.coverImage === "string") update.coverImage = body.coverImage;
    if (Array.isArray(body.tags)) update.tags = body.tags;
    if (typeof body.published === "boolean") update.published = body.published;

    const post = await BlogPost.findByIdAndUpdate(
      context.params.id,
      { $set: update },
      { new: true }
    ).lean();

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    revalidatePath("/blogs");
    revalidatePath(`/blogs/${(post as any).slug}`);
    return NextResponse.json({ post });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update post" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: { id: string } }
) {
  if (!(await requireAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await connectToDatabase();
    const deleted = await BlogPost.findByIdAndDelete(context.params.id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    revalidatePath("/blogs");
    revalidatePath(`/blogs/${(deleted as any).slug}`);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete post" },
      { status: 500 }
    );
  }
}
