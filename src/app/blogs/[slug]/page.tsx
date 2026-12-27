import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connectToDatabase } from "@/lib/mongodb";
import { BlogPost } from "@/models/BlogPost";
import MarkdownContent from "@/components/MarkdownContent";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  await connectToDatabase();
  const post: any = await BlogPost.findOne({
    slug: params.slug,
    published: true,
  })
    .select("title excerpt coverImage createdAt")
    .lean();

  if (!post) {
    return { title: "Post Not Found" };
  }

  return {
    title: post.title,
    description: post.excerpt || undefined,
    alternates: {
      canonical: `/blogs/${params.slug}`,
    },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt || undefined,
      publishedTime: post.createdAt
        ? new Date(post.createdAt).toISOString()
        : undefined,
      images: post.coverImage ? [post.coverImage] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt || undefined,
      images: post.coverImage ? [post.coverImage] : undefined,
    },
  };
}

function getReadingTime(content: string): string {
  const text = content.replace(/<[^>]+>/g, " ").trim();
  const words = text ? text.split(/\s+/).length : 0;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

export default async function BlogPostPage({
  params,
}: {
  params: { slug: string };
}) {
  await connectToDatabase();
  const post: any = await BlogPost.findOne({
    slug: params.slug,
    published: true,
  }).lean();

  if (!post) {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt || undefined,
    datePublished: post.createdAt
      ? new Date(post.createdAt).toISOString()
      : undefined,
    dateModified: post.updatedAt
      ? new Date(post.updatedAt).toISOString()
      : undefined,
    image: post.coverImage
      ? `https://abhishekkkk.in${post.coverImage}`
      : undefined,
    author: {
      "@type": "Person",
      name: "Abhishek Jangid",
      url: "https://abhishekkkk.in",
    },
  };

  return (
    <main className="min-h-screen py-12 px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <article className="max-w-[680px] mx-auto">
        <div className="flex items-center justify-between mb-10 text-xs font-mono text-[#5e5e5e] dark:text-[#9e9ea6]">
          <Link
            href="/blogs"
            className="hover:text-[#1a1c1c] dark:hover:text-[#f0f0f2] transition-colors"
          >
            ← all posts
          </Link>
          <span>
            {new Date(post.createdAt)
              .toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })
              .toLowerCase()}{" "}
            · {getReadingTime(post.content || "")}
          </span>
        </div>

        <header className="mb-8">
          <h1 className="font-serif text-3xl sm:text-4xl text-[#1a1c1c] dark:text-[#f0f0f2] tracking-tight">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="mt-3 text-base text-[#5e5e5e] dark:text-[#9e9ea6] leading-relaxed">
              {post.excerpt}
            </p>
          )}
          {post.tags?.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {post.tags.map((tag: string, idx: number) => (
                <span
                  key={idx}
                  className="font-mono text-[11px] px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800/80 text-[#5e5e5e] dark:text-[#9e9ea6]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </header>

        {post.coverImage && (
          <img
            src={post.coverImage}
            alt={post.title}
            className="w-full max-h-[380px] object-cover rounded-md border border-[#E5E5E5] dark:border-[#26262a] mb-8"
          />
        )}

        {post.content?.trim().startsWith("<") ? (
          <div
            className="text-[15px] leading-relaxed text-[#1a1c1c] dark:text-[#f0f0f2] [&_h1]:font-serif [&_h1]:text-3xl [&_h1]:mt-8 [&_h1]:mb-4 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:mt-8 [&_h2]:mb-3 [&_h3]:font-serif [&_h3]:text-xl [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:my-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-4 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-4 [&_ol]:space-y-1.5 [&_blockquote]:border-l-2 [&_blockquote]:border-[#d0d0d5] [&_blockquote]:dark:border-[#26262a] [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-4 [&_blockquote]:text-[#5e5e5e] [&_blockquote]:dark:text-[#9e9ea6] [&_pre]:bg-zinc-100 [&_pre]:dark:bg-zinc-900 [&_pre]:p-4 [&_pre]:rounded-md [&_pre]:font-mono [&_pre]:text-xs [&_pre]:overflow-x-auto [&_pre]:my-5 [&_code]:bg-zinc-100 [&_code]:dark:bg-zinc-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:font-mono [&_code]:text-[0.85em] [&_a]:underline [&_a]:underline-offset-4 [&_img]:my-6 [&_img]:w-full [&_img]:rounded-md [&_img]:border [&_img]:border-[#E5E5E5] [&_img]:dark:border-[#26262a] [&_hr]:my-8 [&_hr]:border-[#E5E5E5] [&_hr]:dark:border-[#26262a]"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />
        ) : (
          <MarkdownContent content={post.content || ""} />
        )}
      </article>
    </main>
  );
}
