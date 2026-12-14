"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bold,
  Code,
  Columns2,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  PenLine,
  Quote,
  Sigma,
} from "lucide-react";
import {
  blogSourceOptions,
  estimateReadTimeMinutes,
  getBlogSourceMeta,
  renderMarkdownToHtml,
  type BlogSource,
} from "@/lib/markdown";

type BlogComposerProps = {
  title: string;
  excerpt: string;
  body: string;
  externalUrl: string;
  source: BlogSource;
  images: File[];
  existingImageUrls?: string[];
  onTitleChange: (value: string) => void;
  onExcerptChange: (value: string) => void;
  onBodyChange: (value: string) => void;
  onExternalUrlChange: (value: string) => void;
  onSourceChange: (value: BlogSource) => void;
  onAddImages: (files: File[]) => void;
  onRemoveImage: (index: number) => void;
  onRemoveExistingImage?: (index: number) => void;
  onPreviewToggle?: (isOpen: boolean) => void;
};

type MarkdownAction =
  | "h2"
  | "bold"
  | "italic"
  | "quote"
  | "code"
  | "math"
  | "ul"
  | "ol"
  | "link"
  | "image"
  | "hr";

const TOOLBAR_ITEMS: Array<{
  action: MarkdownAction;
  label: string;
  icon: typeof Bold;
}> = [
  { action: "h2", label: "Heading", icon: Heading2 },
  { action: "bold", label: "Bold", icon: Bold },
  { action: "italic", label: "Italic", icon: Italic },
  { action: "quote", label: "Quote", icon: Quote },
  { action: "code", label: "Code block", icon: Code },
  { action: "math", label: "LaTeX math block", icon: Sigma },
  { action: "ul", label: "Bullet list", icon: List },
  { action: "ol", label: "Numbered list", icon: ListOrdered },
  { action: "link", label: "Link", icon: Link2 },
  { action: "image", label: "Image URL", icon: ImagePlus },
  { action: "hr", label: "Divider", icon: Minus },
];

export function BlogComposer({
  title,
  excerpt,
  body,
  externalUrl,
  source,
  images,
  existingImageUrls = [],
  onTitleChange,
  onExcerptChange,
  onBodyChange,
  onExternalUrlChange,
  onSourceChange,
  onAddImages,
  onRemoveImage,
  onRemoveExistingImage,
  onPreviewToggle,
}: BlogComposerProps) {
  const [showPreview, setShowPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const selectedSource = getBlogSourceMeta(source);
  const isExternal = source !== "internal";
  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
  const readTime = estimateReadTimeMinutes(body);

  // Create object URLs for local image previews and clean them up safely
  const previewImageUrls = useMemo(
    () => images.map((file) => URL.createObjectURL(file)),
    [images]
  );

  useEffect(() => {
    return () => {
      previewImageUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewImageUrls]);

  const renderedHtml = useMemo(
    () => (showPreview && body.trim() ? renderMarkdownToHtml(body) : ""),
    [showPreview, body]
  );

  function setPreviewOpen(next: boolean) {
    setShowPreview(next);
    onPreviewToggle?.(next);
  }

  function applyFormat(action: MarkdownAction) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = body.slice(start, end);

    let insertion = "";
    let cursorStartOffset = 0;
    let cursorEndOffset = 0;

    switch (action) {
      case "h2": {
        const text = selected || "Section heading";
        insertion = `\n## ${text}\n`;
        cursorStartOffset = 4;
        cursorEndOffset = 4 + text.length;
        break;
      }
      case "bold": {
        const text = selected || "bold text";
        insertion = `**${text}**`;
        cursorStartOffset = 2;
        cursorEndOffset = 2 + text.length;
        break;
      }
      case "italic": {
        const text = selected || "italic text";
        insertion = `*${text}*`;
        cursorStartOffset = 1;
        cursorEndOffset = 1 + text.length;
        break;
      }
      case "quote": {
        const text = selected || "A key insight worth highlighting.";
        insertion = `\n> ${text}\n`;
        cursorStartOffset = 3;
        cursorEndOffset = 3 + text.length;
        break;
      }
      case "code": {
        const text = selected || "// code snippet";
        insertion = `\n\`\`\`\n${text}\n\`\`\`\n`;
        cursorStartOffset = 5;
        cursorEndOffset = 5 + text.length;
        break;
      }
      case "math": {
        const text = selected || "E = mc^2";
        insertion = `\n$$\n${text}\n$$\n`;
        cursorStartOffset = 4;
        cursorEndOffset = 4 + text.length;
        break;
      }
      case "ul": {
        const text = selected || "List item";
        insertion = `\n- ${text}\n`;
        cursorStartOffset = 3;
        cursorEndOffset = 3 + text.length;
        break;
      }
      case "ol": {
        const text = selected || "First step";
        insertion = `\n1. ${text}\n`;
        cursorStartOffset = 4;
        cursorEndOffset = 4 + text.length;
        break;
      }
      case "link": {
        const text = selected || "link text";
        insertion = `[${text}](https://)`;
        cursorStartOffset = text.length + 3;
        cursorEndOffset = text.length + 11;
        break;
      }
      case "image": {
        const alt = selected || "Image description";
        insertion = `\n![${alt}](https://)\n`;
        cursorStartOffset = alt.length + 5;
        cursorEndOffset = alt.length + 13;
        break;
      }
      case "hr": {
        insertion = `\n---\n`;
        cursorStartOffset = insertion.length;
        cursorEndOffset = insertion.length;
        break;
      }
    }

    const nextBody = body.slice(0, start) + insertion + body.slice(end);
    onBodyChange(nextBody);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + cursorStartOffset, start + cursorEndOffset);
    });
  }

  const todayLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("en", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date()),
    []
  );

  const normalizedExistingUrls = useMemo(
    () =>
      existingImageUrls.map((url) =>
        url.startsWith("/api/images/") && !url.includes("?") ? `${url}?v=2` : url
      ),
    [existingImageUrls]
  );

  const allPreviewUrls = useMemo(
    () => [...normalizedExistingUrls, ...previewImageUrls],
    [normalizedExistingUrls, previewImageUrls]
  );

  const coverPreview = allPreviewUrls[0] ?? null;
  const extraPreviews = allPreviewUrls.slice(1);

  return (
    <div className="blog-composer">
      <div className="blog-composer-top">
        <div className="blog-composer-meta">
          <label className="blog-source-field">
            Read more destination
            <select
              value={source}
              onChange={(event) => onSourceChange(event.target.value as BlogSource)}
            >
              {blogSourceOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {isExternal && (
            <label className="blog-url-field">
              {selectedSource.label} URL
              <input
                type="url"
                value={externalUrl}
                onChange={(event) => onExternalUrlChange(event.target.value)}
                placeholder={selectedSource.placeholder}
                required
              />
            </label>
          )}
        </div>

        <div className="blog-mode-toggle" role="tablist" aria-label="Editor view">
          <button
            type="button"
            role="tab"
            aria-selected={!showPreview}
            className={!showPreview ? "is-active" : ""}
            onClick={() => setPreviewOpen(false)}
          >
            <PenLine aria-hidden="true" /> Write
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={showPreview}
            className={showPreview ? "is-active" : ""}
            onClick={() => setPreviewOpen(true)}
          >
            <Columns2 aria-hidden="true" /> Preview
          </button>
        </div>
      </div>

      <p className="field-note blog-destination-hint">
        {isExternal
          ? `Readers clicking “${selectedSource.actionLabel}” will be redirected to ${selectedSource.label}.`
          : "Readers clicking “Read article →” will open this post on /blog/<slug>."}
      </p>

      <div className={showPreview ? "blog-split-grid is-split" : "blog-split-grid"}>
        {/* Left: Writer */}
        <div className="blog-canvas">
          <input
            className="blog-title-input"
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            placeholder="Title"
            aria-label="Article title"
            required
            minLength={2}
            maxLength={160}
          />

          <textarea
            className="blog-excerpt-input"
            value={excerpt}
            onChange={(event) => onExcerptChange(event.target.value)}
            placeholder="Short subtitle or teaser (shown on the /blog card)…"
            aria-label="Short description"
            maxLength={500}
            rows={2}
          />

          <div className="blog-cover-picker">
            <label>
              Cover / gallery images{" "}
              <span className="field-note">(optional, up to 8)</span>
              <input
                type="file"
                accept="image/heic,image/heif,image/jpeg,.heic,.heif,.jpg,.jpeg,.png,.webp,.gif"
                multiple
                onChange={(event) => {
                  const selected = Array.from(event.target.files ?? []);
                  onAddImages(selected);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            {(existingImageUrls.length > 0 || images.length > 0) && (
              <div className="selected-images">
                <p className="upload-count">
                  {existingImageUrls.length + images.length} image
                  {existingImageUrls.length + images.length === 1 ? "" : "s"} attached
                </p>
                <ul>
                  {existingImageUrls.map((url, index) => (
                    <li key={`existing-${url}-${index}`}>
                      <span>Saved image {index + 1}</span>
                      {onRemoveExistingImage && (
                        <button type="button" onClick={() => onRemoveExistingImage(index)}>
                          Remove
                        </button>
                      )}
                    </li>
                  ))}
                  {images.map((image, index) => (
                    <li key={`${image.name}-${index}`}>
                      {image.name}
                      <button type="button" onClick={() => onRemoveImage(index)}>
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="blog-editor-bar">
            <div className="blog-toolbar" role="toolbar" aria-label="Markdown formatting">
              {TOOLBAR_ITEMS.map(({ action, label, icon: Icon }) => (
                <button
                  key={action}
                  type="button"
                  className="blog-tool-button"
                  title={label}
                  aria-label={label}
                  onClick={() => applyFormat(action)}
                >
                  <Icon aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          <textarea
            ref={textareaRef}
            className="blog-body-input"
            value={body}
            onChange={(event) => onBodyChange(event.target.value)}
            placeholder={
              isExternal
                ? "Optional summary or notes (readers will be redirected to the external link)…"
                : "Tell your story… Use the toolbar above or write Markdown."
            }
            aria-label="Article body"
            rows={14}
            maxLength={20_000}
            required={!isExternal}
          />

          <div className="blog-editor-stats">
            <span>{wordCount} word{wordCount === 1 ? "" : "s"}</span>
            {readTime > 0 && <span>· ~{readTime} min read</span>}
          </div>
        </div>

        {/* Right: Live full-post preview */}
        {showPreview && (
          <aside className="blog-live-preview" aria-label="Live post preview">
            {/* <p className="blog-preview-badge">Live preview</p> */}
            <article className="article-reader blog-preview-article">
              <header className="article-header">
                <p className="project-date">
                  {todayLabel}
                  {readTime > 0 ? ` · ${readTime} min read` : ""}
                </p>
                <h1>{title.trim() || "Untitled article"}</h1>
                {excerpt.trim() && <p className="article-subtitle">{excerpt}</p>}
                {isExternal && (
                  <span className="article-external-banner">
                    {selectedSource.actionLabel} <ArrowUpRight aria-hidden="true" />
                  </span>
                )}
              </header>

              {coverPreview && (
                <figure className="article-cover">
                  <img src={coverPreview} alt={title || "Cover preview"} />
                </figure>
              )}

              {renderedHtml ? (
                <div
                  className="article-prose"
                  dangerouslySetInnerHTML={{ __html: renderedHtml }}
                />
              ) : (
                <p className="field-note">
                  Start writing on the left to see your formatted article preview here.
                </p>
              )}

              {extraPreviews.length > 0 && (
                <div className="article-gallery">
                  {extraPreviews.map((src, index) => (
                    <img
                      key={`${src}-${index}`}
                      src={src}
                      alt={`${title || "Article"} preview image ${index + 2}`}
                    />
                  ))}
                </div>
              )}
            </article>
          </aside>
        )}
      </div>
    </div>
  );
}
