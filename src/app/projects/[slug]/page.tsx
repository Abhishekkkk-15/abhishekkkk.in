import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPortfolioData } from "@/lib/portfolioService";

export const dynamic = "force-dynamic";

function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const portfolio = await getPortfolioData();
  const project = (portfolio.projects || []).find(
    (p: any) => slugify(p.name || p.title || "") === params.slug
  );
  if (!project) return { title: "Project Not Found" };
  return {
    title: project.title,
    description: project.description,
  };
}

export default async function ProjectCaseStudyPage({
  params,
}: {
  params: { slug: string };
}) {
  const portfolio = await getPortfolioData();
  const project: any = (portfolio.projects || []).find(
    (p: any) => slugify(p.name || p.title || "") === params.slug
  );

  if (!project) {
    notFound();
  }

  const title = project.name || project.title;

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
          <span>{project.status || "project"}</span>
        </div>

        <header className="mb-8">
          <h1 className="font-serif text-3xl sm:text-4xl text-[#1a1c1c] dark:text-[#f0f0f2] tracking-tight">
            {title}
          </h1>
          {project.description && (
            <p className="mt-4 text-base text-[#5e5e5e] dark:text-[#9e9ea6] leading-relaxed">
              {project.description}
            </p>
          )}
        </header>

        {project.tech && project.tech.length > 0 && (
          <div className="mb-8">
            <h2 className="font-mono text-[11px] uppercase tracking-widest text-[#5e5e5e] dark:text-[#9e9ea6] mb-3">
              stack
            </h2>
            <div className="flex flex-wrap gap-2">
              {project.tech.map((t: string, idx: number) => (
                <span
                  key={idx}
                  className="font-mono text-xs px-2.5 py-1 rounded bg-zinc-100 dark:bg-zinc-800/80 text-[#1a1c1c] dark:text-[#f0f0f2]"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-4 pt-4 border-t border-[#E5E5E5] dark:border-[#26262a] font-mono text-xs">
          {project.link && (
            <a
              href={project.link}
              target="_blank"
              rel="noreferrer"
              className="text-[#1a1c1c] dark:text-[#f0f0f2] hover:underline underline-offset-4"
            >
              live deployment ↗
            </a>
          )}
          {project.github && (
            <a
              href={project.github}
              target="_blank"
              rel="noreferrer"
              className="text-[#5e5e5e] dark:text-[#9e9ea6] hover:text-[#1a1c1c] dark:hover:text-[#f0f0f2]"
            >
              source code ↗
            </a>
          )}
        </div>
      </article>
    </main>
  );
}
