import Link from "next/link";
import Image from "next/image";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { HomePreview, type PreviewItem } from "@/app/components/site/HomePreview";
import { profile } from "@/content/site";
import {
  getFeaturedProjects,
  getLatestPosts,
  getLatestVideos,
  getRecentEvents,
  getUpcomingEvents,
} from "@/lib/content";
import { getPublishedContent, type PublishedContentItem } from "@/lib/content-store";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_URL } from "@seo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: { absolute: DEFAULT_TITLE },
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: SITE_URL },
};

function formatPublishedDate(value: string | null, fallback: string) {
  if (!value) return fallback;
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function toPreviewItems(
  items: PublishedContentItem[],
  fallbackDescription: string,
  fallbackDetail: string
): PreviewItem[] {
  return items.slice(0, 2).map((item) => ({
    title: item.title,
    description: item.excerpt || item.body || fallbackDescription,
    detail: formatPublishedDate(item.publishedAt, fallbackDetail),
  }));
}

export default async function HomePage() {
  const [dbProjects, dbVideos, dbBlogs, dbEvents] = await Promise.all([
    getPublishedContent("project"),
    getPublishedContent("video"),
    getPublishedContent("blog"),
    getPublishedContent("event"),
  ]);

  const projectPreviews: PreviewItem[] = [
    ...toPreviewItems(dbProjects, "Published project", "Project"),
    ...getFeaturedProjects().map((project) => ({
      title: project.title,
      description: project.summary,
      detail: project.technologies.slice(0, 3).join(" · "),
    })),
  ].slice(0, 2);

  const videoPreviews: PreviewItem[] =
    dbVideos.length > 0
      ? toPreviewItems(dbVideos, "Watch on YouTube", "Video")
      : getLatestVideos().map((video) => ({
          title: video.title,
          description: "Watch on YouTube",
          detail: video.publishedAt,
        }));

  const blogPreviews: PreviewItem[] =
    dbBlogs.length > 0
      ? toPreviewItems(dbBlogs, "Read article", "Article")
      : getLatestPosts().map((post) => ({
          title: post.title,
          description: post.excerpt,
          detail: post.publishedAt,
        }));

  const eventPreviews: PreviewItem[] =
    dbEvents.length > 0
      ? toPreviewItems(dbEvents, "Event highlights and photos", "Event")
      : [...getUpcomingEvents(), ...getRecentEvents()].map((event) => ({
          title: event.title ?? (event.kind === "upcoming" ? "Upcoming event" : "Past event"),
          description: event.location ?? (event.kind === "upcoming" ? "Upcoming event" : "Past event"),
          detail: event.date,
        }));

  return (
    <main className="home-shell">
      <section className="home-intro" aria-labelledby="home-title">
        <div className="intro-copy">
          <p className="eyebrow">AI Engineer · Full-Stack Developer</p>
          <h1 id="home-title">
            Hi, I&apos;m {profile.shortName}. I build and teach AI stuff.
          </h1>
          <p>{profile.introduction}</p>
          <div className="intro-links">
            <Link href="/projects" className="intro-cta-primary">
              See my work <ArrowDownRight aria-hidden="true" />
            </Link>
            <a href={profile.cvUrl} target="_blank" rel="noopener noreferrer">
              CV <ArrowUpRight aria-hidden="true" />
            </a>
            <a href={`mailto:${profile.email}`}>Contact me</a>
          </div>
        </div>
        <Image
          className="profile-photo"
          src="/pic.jpg"
          alt={`Portrait of ${profile.name}`}
          width={3292}
          height={3863}
          priority
        />
      </section>
      <div className="home-previews">
        <HomePreview
          label="Projects"
          href="/projects"
          items={projectPreviews}
          emptyMessage="Selected work will appear here."
        />
        <HomePreview
          label="Videos"
          href="/videos"
          items={videoPreviews}
          emptyMessage="New videos will be shared here soon."
        />
        <HomePreview
          label="Blog"
          href="/blog"
          items={blogPreviews}
          emptyMessage="Articles will be shared here soon."
        />
        <HomePreview
          label="Events"
          href="/events"
          items={eventPreviews}
          emptyMessage="Event details will be added soon."
        />
      </div>
    </main>
  );
}
