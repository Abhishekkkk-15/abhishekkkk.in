import type { Metadata } from "next";
import Link from "next/link";
import { connectToDatabase } from "@/lib/mongodb";
import { NowPage } from "@/models/NowPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Now",
  description: "What I'm currently building, reading, and focused on.",
  alternates: {
    canonical: "/now",
  },
};

export default async function NowRoutePage() {
  await connectToDatabase();
  let doc: any = await NowPage.findOne().lean();
  if (!doc) {
    doc = await NowPage.create({});
  }

  return (
    <main className="min-h-screen py-12 px-6">
      <article className="max-w-[680px] mx-auto">
        <div className="flex items-center justify-between mb-10 text-xs font-mono text-[#5e5e5e] dark:text-[#9e9ea6]">
          <Link
            href="/"
            className="hover:text-[#1a1c1c] dark:hover:text-[#f0f0f2] transition-colors"
          >
            ← back
          </Link>
          <span>
            updated{" "}
            {new Date(doc.updatedAt || Date.now())
              .toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })
              .toLowerCase()}
          </span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl text-[#1a1c1c] dark:text-[#f0f0f2] tracking-tight lowercase mb-8">
          now.
        </h1>

        <div
          className="text-[15px] leading-relaxed text-[#1a1c1c] dark:text-[#f0f0f2] [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:mt-8 [&_h2]:mb-3 [&_h3]:font-serif [&_h3]:text-xl [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:my-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-4 [&_ul]:space-y-1.5 [&_a]:underline [&_a]:underline-offset-4 [&_img]:my-6 [&_img]:w-full [&_img]:rounded-md"
          dangerouslySetInnerHTML={{ __html: doc.content || "" }}
        />
      </article>
    </main>
  );
}
