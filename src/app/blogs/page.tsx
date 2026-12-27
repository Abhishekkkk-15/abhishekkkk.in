import type { Metadata } from "next";
import Link from "next/link";
import { connectToDatabase } from "@/lib/mongodb";
import { BlogPost } from "@/models/BlogPost";

export const metadata: Metadata = {
  title: "Writing",
  description: "Notes, architecture, and thoughts on systems and AI.",
  alternates: {
    canonical: "/blogs",
  },
};

export const dynamic = "force-dynamic";

function getReadingTime(content: string): string {
  const text = content.replace(/<[^>]+>/g, " ").trim();
  const words = text ? text.split(/\s+/).length : 0;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

export default async function BlogsPage() {
  await connectToDatabase();
  const posts = await BlogPost.find({ published: true })
    .sort({ createdAt: -1 })
    .select("title slug excerpt content coverImage tags createdAt")
    .lean();

  return (
    <main className="min-h-screen py-12 px-6">
      <div className="max-w-[680px] mx-auto">
        <div className="flex items-center justify-between mb-10 text-xs font-mono text-[#5e5e5e] dark:text-[#9e9ea6]">
          <Link
            href="/"
            className="hover:text-[#1a1c1c] dark:hover:text-[#f0f0f2] transition-colors"
          >
            ← back
          </Link>
          <span>{posts.length} {posts.length === 1 ? "post" : "posts"}</span>
        </div>

        <header className="mb-10">
          <h1 className="font-serif text-3xl sm:text-4xl text-[#1a1c1c] dark:text-[#f0f0f2] tracking-tight lowercase">
            writing.
          </h1>
          <p className="mt-2 text-sm text-[#5e5e5e] dark:text-[#9e9ea6]">
            notes, architecture, and thoughts.
          </p>
        </header>

        {posts.length === 0 ? (
          <p className="text-sm text-[#5e5e5e] dark:text-[#9e9ea6] py-12">
            nothing published yet.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-[#E5E5E5]/70 dark:divide-[#26262a]/70">
            {posts.map((post: any) => (
              <Link
                key={post._id.toString()}
                href={`/blogs/${post.slug}`}
                className="py-6 group flex flex-col sm:flex-row gap-4 sm:items-center justify-between"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-[#5e5e5e] dark:text-[#9e9ea6] mb-1.5">
                    <span>
                      {new Date(post.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      }).toLowerCase()}
                    </span>
                    <span>·</span>
                    <span>{getReadingTime(post.content || "")}</span>
                    {post.tags?.length > 0 && (
                      <>
                        <span>·</span>
                        <span className="truncate">{post.tags.join(", ")}</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-serif text-xl text-[#1a1c1c] dark:text-[#f0f0f2] group-hover:underline underline-offset-4">
                    {post.title}
                  </h2>
                  {post.excerpt && (
                    <p className="mt-1.5 text-sm text-[#5e5e5e] dark:text-[#9e9ea6] line-clamp-2">
                      {post.excerpt}
                    </p>
                  )}
                </div>

                {post.coverImage && (
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="w-full sm:w-28 h-20 object-cover rounded-sm border border-[#E5E5E5] dark:border-[#26262a] shrink-0"
                  />
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
