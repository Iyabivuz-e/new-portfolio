import { EmptyState } from "@/app/components/site/EmptyState";
import { PublishedContentGrid } from "@/app/components/site/PublishedContentGrid";
import { getPublishedContent } from "@/lib/content-store";
export const metadata = { title: "Blog | Dieudonne Iyabivuze" };
export const dynamic = "force-dynamic";
export default async function BlogPage() { const posts = await getPublishedContent("blog"); if (posts.length === 0) return <EmptyState title="Writing is on its way." message="Articles will appear here once they are ready to share." />; return <main className="page-shell"><p className="eyebrow">Writing</p><h1>Blog</h1><p className="page-intro">Notes on AI, engineering, and building useful things.</p><PublishedContentGrid items={posts} kind="posts" /></main>; }
