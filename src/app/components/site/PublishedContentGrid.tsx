"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { PublishedContentItem } from "@/lib/content-store";
import {
  getBlogSourceMeta,
  renderMarkdownToHtml,
  resolveBlogSource,
} from "@/lib/markdown";

const labelByKind = {
  posts: { badge: "Post", action: "Read more →" },
  events: { badge: "Event", action: "More details →" },
  videos: { badge: "Video", action: "Watch video →" },
} as const;

function gridVariant(count: number) {
  if (count <= 1) return "1";
  if (count === 2) return "2";
  if (count === 3) return "3";
  if (count === 4) return "4";
  if (count === 5) return "5";
  return "many";
}

function normalizeImageUrl(url: string) {
  return url.startsWith("/api/images/") && !url.includes("?") ? `${url}?v=2` : url;
}

type LightboxState = {
  title: string;
  images: string[];
  index: number;
};

function getShortTeaser(text: string, maxLength = 200) {
  const firstParagraph = text
    .replace(/\r\n/g, "\n")
    .split(/\n+/)
    .map((block) => block.trim())
    .find(
      (block) =>
        block.length > 0 &&
        !block.startsWith("```") &&
        !block.startsWith("$$") &&
        !block.startsWith("#")
    );
  const source = firstParagraph ?? text.trim();
  if (source.length <= maxLength) return source;
  const sliced = source.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trimEnd()}…`;
}

function PublishedCard({
  item,
  kind,
  badge,
  action,
  onOpenImage,
}: {
  item: PublishedContentItem;
  kind: "posts" | "events" | "videos";
  badge: string;
  action: string;
  onOpenImage: (images: string[], index: number, title: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const excerpt = item.excerpt?.trim() ?? "";
  const body = item.body?.trim() ?? "";
  const hasExtraBody = body.length > 0 && body !== excerpt;
  const isLongExcerpt = excerpt.length > 140;
  const isLongBody = !excerpt && body.length > 140;
  const canToggle = hasExtraBody || isLongExcerpt || isLongBody;

  const isPost = kind === "posts";
  const postTeaser = isPost ? (excerpt || (body ? getShortTeaser(body) : "")) : "";
  const postTeaserHtml = isPost && postTeaser ? renderMarkdownToHtml(postTeaser) : "";

  const dateLabel = item.publishedAt
    ? new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(item.publishedAt))
    : badge;

  const resolvedImages = item.imageUrls.map(normalizeImageUrl);
  const postSource = isPost ? resolveBlogSource(item.metadata, item.externalUrl) : null;
  const postSourceMeta = postSource ? getBlogSourceMeta(postSource) : null;
  const isInternalPost = isPost && postSource === "internal";
  const readTime =
    isPost && typeof item.metadata?.readTimeMinutes === "number"
      ? item.metadata.readTimeMinutes
      : null;

  return (
    <article className="published-card">
      <div className="published-card-header">
        <p className="project-date">
          {dateLabel}
          {readTime ? ` · ${readTime} min read` : ""}
        </p>
        <h2>{item.title}</h2>
      </div>

      {(isPost ? Boolean(postTeaser) : Boolean(excerpt || body)) && (
        <div className="published-card-description">
          {isPost ? (
            <div
              className="published-card-prose is-clamped"
              style={{
                width: "100%",
                minWidth: 0,
                maxWidth: "100%",
                maxHeight: "calc(1.55em * 3)",
                overflow: "hidden",
              }}
              dangerouslySetInnerHTML={{ __html: postTeaserHtml }}
            />
          ) : (
            <>
              {excerpt && (
                <p className={expanded ? "is-expanded" : "is-clamped"}>{excerpt}</p>
              )}
              {expanded && hasExtraBody && (
                <p className="published-card-body">{body}</p>
              )}
              {!excerpt && body && (
                <p className={expanded ? "is-expanded" : "is-clamped"}>{body}</p>
              )}
              {canToggle && (
                <button
                  type="button"
                  className="view-toggle-button"
                  onClick={() => setExpanded((prev) => !prev)}
                >
                  {expanded ? "View less" : "View more"}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {resolvedImages.length > 0 && (
        <div
          className="published-photo-grid"
          data-count={gridVariant(resolvedImages.length)}
        >
          {resolvedImages.map((src, index) => (
            <button
              type="button"
              className="published-photo-cell"
              key={`${src}-${index}`}
              onClick={() => onOpenImage(resolvedImages, index, item.title)}
              aria-label={`View ${item.title} photo ${index + 1} of ${resolvedImages.length}`}
            >
              <img src={src} alt={`${item.title} photo ${index + 1}`} loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      )}

      {isInternalPost ? (
        <div className="published-card-footer">
          <Link className="text-link" href={`/blog/${item.slug}`}>
            {postSourceMeta?.actionLabel ?? "Read article →"}
          </Link>
        </div>
      ) : item.externalUrl ? (
        <div className="published-card-footer">
          <a
            className="text-link"
            href={item.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {isPost && postSourceMeta ? postSourceMeta.actionLabel : action}
          </a>
        </div>
      ) : null}
    </article>
  );
}

export function PublishedContentGrid({
  items,
  kind,
}: {
  items: PublishedContentItem[];
  kind: "posts" | "events" | "videos";
}) {
  const labels = labelByKind[kind];
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightbox) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [lightbox]);

  useEffect(() => {
    if (!lightbox) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        setLightbox((prev) =>
          prev && prev.images.length > 1
            ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
            : prev
        );
      } else if (event.key === "ArrowRight") {
        setLightbox((prev) =>
          prev && prev.images.length > 1
            ? { ...prev, index: (prev.index + 1) % prev.images.length }
            : prev
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightbox]);

  const handleBackdropClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) dialog.close();
  };

  return (
    <>
      <div className="published-grid">
        {items.map((item) => (
          <PublishedCard
            key={item.id}
            item={item}
            kind={kind}
            badge={labels.badge}
            action={labels.action}
            onOpenImage={(images, index, title) =>
              setLightbox({ images, index, title })
            }
          />
        ))}
      </div>

      <dialog
        ref={dialogRef}
        className="image-lightbox"
        aria-label={lightbox ? `${lightbox.title} image viewer` : "Image viewer"}
        // @ts-expect-error closedby is a modern HTML dialog attribute not yet in React 18 types
        closedby="any"
        onClose={() => setLightbox(null)}
        onClick={handleBackdropClick}
      >
        {lightbox && (
          <div className="image-lightbox-inner">
            <div className="image-lightbox-bar">
              <p className="image-lightbox-title">
                {lightbox.title}
                {lightbox.images.length > 1 && (
                  <span>
                    {" "}
                    · {lightbox.index + 1} / {lightbox.images.length}
                  </span>
                )}
              </p>
              <button
                type="button"
                className="image-lightbox-close"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close image viewer"
              >
                <X aria-hidden="true" />
              </button>
            </div>
            <div className="image-lightbox-stage">
              {lightbox.images.length > 1 && (
                <button
                  type="button"
                  className="image-lightbox-nav is-prev"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev
                        ? {
                            ...prev,
                            index:
                              (prev.index - 1 + prev.images.length) %
                              prev.images.length,
                          }
                        : prev
                    )
                  }
                  aria-label="Previous image"
                >
                  <ChevronLeft aria-hidden="true" />
                </button>
              )}
              <img
                src={lightbox.images[lightbox.index]}
                alt={`${lightbox.title} photo ${lightbox.index + 1}`}
              />
              {lightbox.images.length > 1 && (
                <button
                  type="button"
                  className="image-lightbox-nav is-next"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: (prev.index + 1) % prev.images.length,
                          }
                        : prev
                    )
                  }
                  aria-label="Next image"
                >
                  <ChevronRight aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
