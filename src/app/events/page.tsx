import { EmptyState } from "@/app/components/site/EmptyState";
import { PublishedContentGrid } from "@/app/components/site/PublishedContentGrid";
import { getPublishedContent } from "@/lib/content-store";
import { buildPageMetadata } from "@seo";

export const metadata = buildPageMetadata({
  title: "Events",
  description:
    "Hackathons, competitions, and community events featuring Dieudonne Iyabivuze.",
  path: "/events",
  keywords: ["Hackathons", "AI Events", "Competitions"],
});
export const dynamic = "force-dynamic";
export default async function EventsPage() { const events = await getPublishedContent("event"); if (events.length === 0) return <EmptyState title="Events are being prepared." message="The KVA hackathon and L’Oréal Brandstorm details will appear here once supplied." />; return <main className="page-shell"><p className="eyebrow">In person and online</p><h1>Events</h1><p className="page-intro">Hackathons, competitions, and events I have taken part in.</p><PublishedContentGrid items={events} kind="events" /></main>; }
