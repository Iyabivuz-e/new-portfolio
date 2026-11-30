import { EmptyState } from "@/app/components/site/EmptyState";
import { PublishedContentGrid } from "@/app/components/site/PublishedContentGrid";
import { getPublishedContent } from "@/lib/content-store";

export const metadata = { title: "Videos | Dieudonne Iyabivuze" };
export const dynamic = "force-dynamic";

export default async function VideosPage() {
  const videos = await getPublishedContent("video");
  if (videos.length === 0) {
    return (
      <EmptyState
        title="Videos are coming soon."
        message="New videos will be collected here when they are ready."
      />
    );
  }
  return (
    <main className="page-shell">
      <p className="eyebrow">Talks and demos</p>
      <h1>Videos</h1>
      <p className="page-intro">Walkthroughs, demos, and recorded talks.</p>
      <PublishedContentGrid items={videos} kind="videos" />
    </main>
  );
}
