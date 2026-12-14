import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { buildPageMetadata } from "@seo";
import { getPublishedContentBySlug } from "@/lib/content-store";
import {
  estimateReadTimeMinutes,
  getBlogSourceMeta,
  renderMarkdownToHtml,
  resolveBlogSource,
} from "@/lib/markdown";

export const dynamic = "force-dynamic";

type BlogPostPageProps = {
  params: { slug: string };
};

function normalizeImageUrl(url: string) {
  return url.startsWith("/api/images/") && !url.includes("?") ? `${url}?v=2` : url;
}

export async function generateMetadata({ params }: BlogPostPageProps) {
  const post = await getPublishedContentBySlug("blog", params.slug);
  if (!post) {
    return buildPageMetadata({
      title: "Article not found",
      description: "The requested blog article could not be found.",
      path: `/blog/${params.slug}`,
      noIndex: true,
    });
  }

  return buildPageMetadata({
    title: post.title,
    description:
      post.excerpt ||
      post.body?.slice(0, 155).replace(/\s+/g, " ").trim() ||
      `Read ${post.title} by Dieudonne Iyabivuze.`,
    path: `/blog/${post.slug}`,
  });
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const post = await getPublishedContentBySlug("blog", params.slug);
  if (!post) notFound();

  const source = resolveBlogSource(post.metadata, post.externalUrl);
  const sourceMeta = getBlogSourceMeta(source);
  const isExternal = source !== "internal" && Boolean(post.externalUrl);

  const publishedDate = post.publishedAt
    ? new Intl.DateTimeFormat("en", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date(post.publishedAt))
    : null;

  const readTime =
    typeof post.metadata?.readTimeMinutes === "number"
      ? post.metadata.readTimeMinutes
      : estimateReadTimeMinutes(post.body ?? "");

  const coverImage = post.imageUrls[0] ? normalizeImageUrl(post.imageUrls[0]) : null;
  const extraImages = post.imageUrls.slice(1).map(normalizeImageUrl);
  const articleHtml = post.body ? renderMarkdownToHtml(post.body) : "";

  return (
    <main className="page-shell article-shell">
      <Link className="article-back-link" href="/blog">
        <ArrowLeft aria-hidden="true" /> Back to blog
      </Link>

      <article className="article-reader">
        <header className="article-header">
          <p className="project-date">
            {publishedDate ?? "Article"}
            {readTime > 0 ? ` · ${readTime} min read` : ""}
          </p>
          <h1>{post.title}</h1>
          {post.excerpt && <p className="article-subtitle">{post.excerpt}</p>}
          {isExternal && post.externalUrl && (
            <a
              className="article-external-banner"
              href={post.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {sourceMeta.actionLabel} <ArrowUpRight aria-hidden="true" />
            </a>
          )}
        </header>

        {coverImage && (
          <figure className="article-cover">
            <img src={coverImage} alt={post.title} />
          </figure>
        )}

        {articleHtml && (
          <div
            className="article-prose"
            dangerouslySetInnerHTML={{ __html: articleHtml }}
          />
        )}

        {extraImages.length > 0 && (
          <div className="article-gallery">
            {extraImages.map((src, index) => (
              <img
                key={`${src}-${index}`}
                src={src}
                alt={`${post.title} illustration ${index + 2}`}
                loading="lazy"
                decoding="async"
              />
            ))}
          </div>
        )}
      </article>
    </main>
  );
}
