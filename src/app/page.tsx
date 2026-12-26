import { getPortfolioData, ensureInitialAdminUser } from "../lib/portfolioService";
import { getGitHubActivity } from "../lib/github";
import MinimalTheme from "../components/MinimalTheme";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureInitialAdminUser();
  const portfolio = await getPortfolioData();
  const githubData = await getGitHubActivity(
    portfolio.profile?.socials?.github,
    portfolio.githubActivity
  );

  const socials = portfolio.profile?.socials;
  const sameAs = [socials?.github, socials?.linkedin, socials?.twitter].filter(
    Boolean
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: portfolio.profile?.name || "Abhishek Jangid",
    url: "https://abhishekkkk.in",
    jobTitle: portfolio.profile?.role || "Applied AI & Systems Engineer",
    description: portfolio.profile?.headline || undefined,
    image: portfolio.profile?.avatar || undefined,
    sameAs,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <MinimalTheme portfolio={portfolio} githubData={githubData} />
    </>
  );
}
