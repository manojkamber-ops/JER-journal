import { JournalLayout } from "@/components/journal/journal-layout";
import { fetchSanityPapers } from "@/lib/sanity-papers";
import { fetchPortalPapers } from "@/lib/portal-papers";
import { RESEARCH_PAPERS } from "@/data/journal";
import type { PaperSpec } from "@/data/paper-spec";

// Re-read Sanity and the admin portal's papers at most once a minute (the portal also refreshes the page on save),
// so new papers appear without a redeploy
export const revalidate = 60;

export default async function Home() {
  const [sanity, portal] = await Promise.all([fetchSanityPapers(), fetchPortalPapers()]);
  // Every issue in the live list is shown only from the list, so when Sanity can't be reached the repository copies of
  // the issues that have portal papers are added; portal papers never replace a paper with the same id
  const base: PaperSpec[] = sanity ?? (portal.length ? RESEARCH_PAPERS.filter((p) => portal.some((q) => q.volume === p.volume && q.issue === p.issue)) : []);
  const taken = new Set(base.map((p) => p.id));
  const livePapers = [...base, ...portal.filter((p) => !taken.has(p.id))];
  return <JournalLayout livePapers={sanity || portal.length ? livePapers : null} />;
}
