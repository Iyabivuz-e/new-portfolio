"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Pencil, Send, Trash2, Undo2, X } from "lucide-react";
import type { ContentType, ManagedContentItem } from "@/lib/content-store";
import {
  getBlogSourceMeta,
  resolveBlogSource,
  type BlogSource,
} from "@/lib/blog-meta";
import { BlogComposer } from "@/app/components/post/BlogComposer";

type Fields = {
  title: string;
  excerpt: string;
  body: string;
  externalUrl: string;
  repositoryUrl: string;
  demoUrl: string;
  imageUrl: string;
  blogSource: BlogSource;
};

const blankFields: Fields = {
  title: "",
  excerpt: "",
  body: "",
  externalUrl: "",
  repositoryUrl: "",
  demoUrl: "",
  imageUrl: "",
  blogSource: "internal",
};

const descriptions: Record<ContentType, string> = {
  project: "Add a project with its image, details, and demo or repository link.",
  video: "Paste a YouTube link and fetch its title, thumbnail, and generated description automatically.",
  blog: "Write a clean Medium-style article for your site or link out to Medium, LinkedIn, Substack, or another platform.",
  event: "Add event details and upload its event image.",
};

async function readResponse(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return response.json() as Promise<{
      error?: string;
      data?: unknown;
      [key: string]: unknown;
    }>;
  }
  return {
    error: "The server did not return a valid response. Restart the development server and try again.",
  };
}

function formatItemDate(value: string | null) {
  if (!value) return "No date";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function PostDashboard() {
  const router = useRouter();
  const [type, setType] = useState<ContentType>("blog");
  const [fields, setFields] = useState<Fields>(blankFields);
  const [images, setImages] = useState<File[]>([]);
  const [existingImageUrls, setExistingImageUrls] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState<string>("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [fetchingVideo, setFetchingVideo] = useState(false);
  const [blogPreviewOpen, setBlogPreviewOpen] = useState(false);

  // Saved items manager state
  const [items, setItems] = useState<ManagedContentItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [listFilter, setListFilter] = useState<"all" | "draft" | "published">("all");
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadItems = useCallback(async (targetType: ContentType) => {
    setLoadingItems(true);
    try {
      const response = await fetch(`/api/post/items?type=${targetType}`, {
        cache: "no-store",
      });
      const result = await readResponse(response);
      if (response.ok && Array.isArray(result.data)) {
        setItems(result.data as ManagedContentItem[]);
      }
    } catch {
      // Keep UI usable even if listing fails temporarily
    } finally {
      setLoadingItems(false);
    }
  }, []);

  useEffect(() => {
    loadItems(type);
  }, [type, loadItems]);

  const update =
    (key: keyof Fields) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setFields((current) => ({ ...current, [key]: event.target.value }));

  const resetComposer = () => {
    setFields(blankFields);
    setImages([]);
    setExistingImageUrls([]);
    setEditingId(null);
    setEditingLabel("");
    setConfirmDeleteId(null);
  };

  const selectType = (nextType: ContentType) => {
    setType(nextType);
    resetComposer();
    setMessage("");
    setBlogPreviewOpen(false);
  };

  function startEditing(item: ManagedContentItem) {
    setEditingId(item.id);
    setEditingLabel(item.title);
    setConfirmDeleteId(null);
    setMessage("");
    setImages([]);
    setExistingImageUrls(item.imageUrls);
    setFields({
      title: item.title,
      excerpt: item.excerpt ?? "",
      body: item.body ?? "",
      externalUrl: item.externalUrl ?? "",
      repositoryUrl:
        typeof item.metadata?.repositoryUrl === "string" ? item.metadata.repositoryUrl : "",
      demoUrl: typeof item.metadata?.demoUrl === "string" ? item.metadata.demoUrl : "",
      imageUrl: item.imageUrls[0] ?? "",
      blogSource:
        item.type === "blog"
          ? resolveBlogSource(item.metadata, item.externalUrl)
          : "internal",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleStatus(item: ManagedContentItem) {
    const nextStatus = item.status === "published" ? "draft" : "published";
    setBusyItemId(item.id);
    setMessage("");
    try {
      const response = await fetch(`/api/post/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await readResponse(response);
      if (!response.ok) throw new Error(result.error ?? "Unable to update status.");
      await loadItems(type);
      router.refresh();
      setMessage(
        nextStatus === "published"
          ? `Published “${item.title}”.`
          : `Moved “${item.title}” back to drafts.`
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to update status.");
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleDelete(item: ManagedContentItem) {
    setBusyItemId(item.id);
    setMessage("");
    try {
      const response = await fetch(`/api/post/items/${item.id}`, {
        method: "DELETE",
      });
      const result = await readResponse(response);
      if (!response.ok) throw new Error(result.error ?? "Unable to delete.");
      if (editingId === item.id) resetComposer();
      setConfirmDeleteId(null);
      await loadItems(type);
      router.refresh();
      setMessage(`Deleted “${item.title}”.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to delete.");
    } finally {
      setBusyItemId(null);
    }
  }

  async function fetchVideo() {
    if (!fields.externalUrl) return setMessage("Paste a YouTube link first.");
    setFetchingVideo(true);
    setMessage("");
    const response = await fetch("/api/post/youtube", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: fields.externalUrl }),
    });
    setFetchingVideo(false);
    const result = await readResponse(response);
    if (!response.ok) return setMessage(result.error ?? "Unable to fetch video details.");
    setFields((current) => ({
      ...current,
      title: String(result.title ?? ""),
      excerpt: String(result.description ?? ""),
      imageUrl: String(result.thumbnailUrl ?? ""),
    }));
    setMessage("Video details fetched. Review them, then save or publish.");
  }

  async function uploadNewImages() {
    if (images.length === 0) return [];
    return Promise.all(
      images.map(async (image) => {
        const upload = new FormData();
        upload.set("image", image);
        upload.set("type", type);
        const response = await fetch("/api/post/upload", { method: "POST", body: upload });
        const result = await readResponse(response);
        if (!response.ok) throw new Error(result.error ?? "Image upload failed.");
        return result.url as string;
      })
    );
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setMessage("");
    try {
      const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
      const status = submitter?.value === "published" ? "published" : "draft";

      let imageUrls: string[];
      if (type === "video") {
        imageUrls = fields.imageUrl ? [fields.imageUrl] : existingImageUrls;
      } else {
        const uploaded = await uploadNewImages();
        imageUrls = [...existingImageUrls, ...uploaded].slice(0, 8);
        if ((type === "project" || type === "event") && imageUrls.length === 0) {
          throw new Error("Upload at least one image.");
        }
      }

      const metadata =
        type === "project"
          ? { repositoryUrl: fields.repositoryUrl, demoUrl: fields.demoUrl }
          : type === "blog"
            ? { source: fields.blogSource }
            : undefined;

      const payload = {
        title: fields.title,
        excerpt: fields.excerpt,
        body: fields.body,
        externalUrl:
          type === "blog" && fields.blogSource === "internal" ? "" : fields.externalUrl,
        imageUrls,
        type,
        status,
        metadata,
      };

      const isEdit = Boolean(editingId);
      const response = await fetch(
        isEdit ? `/api/post/items/${editingId}` : "/api/post/items",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const result = await readResponse(response);
      if (!response.ok) throw new Error(result.error ?? "Unable to save.");

      const savedSlug =
        result.data && typeof result.data === "object" && "slug" in result.data
          ? String((result.data as { slug?: unknown }).slug ?? "")
          : "";

      resetComposer();
      form.reset();
      await loadItems(type);
      router.refresh();

      if (type === "blog" && status === "published" && fields.blogSource === "internal" && savedSlug) {
        setMessage(
          isEdit
            ? `Updated and published at /blog/${savedSlug}.`
            : `Published successfully at /blog/${savedSlug}.`
        );
      } else {
        setMessage(
          isEdit
            ? status === "published"
              ? "Changes published successfully."
              : "Draft updated."
            : status === "published"
              ? "Published successfully."
              : "Saved as draft."
        );
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save.");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    await fetch("/api/post/logout", { method: "POST" });
    router.refresh();
  }

  const draftCount = items.filter((item) => item.status === "draft").length;
  const publishedCount = items.filter((item) => item.status === "published").length;
  const visibleItems =
    listFilter === "all" ? items : items.filter((item) => item.status === listFilter);

  return (
    <section
      className={type === "blog" && blogPreviewOpen ? "post-dashboard is-wide" : "post-dashboard"}
    >
      <div className="post-dashboard-heading">
        <div>
          <p className="page-intro">
            Choose one content type, save it as a draft, or publish it.
          </p>
        </div>
        <button className="post-signout" type="button" onClick={signOut}>
          Sign out
        </button>
      </div>

      <div className="post-type-picker" aria-label="Content type">
        {(Object.keys(descriptions) as ContentType[]).map((item) => (
          <button
            type="button"
            key={item}
            className={type === item ? "is-selected" : ""}
            onClick={() => selectType(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <form
        className={type === "blog" ? "post-form post-form-blog" : "post-form"}
        onSubmit={save}
      >
        {editingId && (
          <div className="post-editing-banner">
            <span>
              Editing: <strong>{editingLabel}</strong>
            </span>
            <button
              type="button"
              className="post-inline-button"
              onClick={() => {
                resetComposer();
                setMessage("");
              }}
            >
              <X aria-hidden="true" /> Cancel edit
            </button>
          </div>
        )}

        <p className="post-type-description">{descriptions[type]}</p>

        {type === "blog" ? (
          <BlogComposer
            title={fields.title}
            excerpt={fields.excerpt}
            body={fields.body}
            externalUrl={fields.externalUrl}
            source={fields.blogSource}
            images={images}
            existingImageUrls={existingImageUrls}
            onTitleChange={(value) => setFields((current) => ({ ...current, title: value }))}
            onExcerptChange={(value) => setFields((current) => ({ ...current, excerpt: value }))}
            onBodyChange={(value) => setFields((current) => ({ ...current, body: value }))}
            onExternalUrlChange={(value) =>
              setFields((current) => ({ ...current, externalUrl: value }))
            }
            onSourceChange={(value) =>
              setFields((current) => ({ ...current, blogSource: value }))
            }
            onAddImages={(selected) =>
              setImages((current) =>
                [...current, ...selected].slice(0, Math.max(0, 8 - existingImageUrls.length))
              )
            }
            onRemoveImage={(index) =>
              setImages((current) => current.filter((_, imageIndex) => imageIndex !== index))
            }
            onRemoveExistingImage={(index) =>
              setExistingImageUrls((current) =>
                current.filter((_, imageIndex) => imageIndex !== index)
              )
            }
            onPreviewToggle={setBlogPreviewOpen}
          />
        ) : (
          <>
            {type === "video" && (
              <div className="video-source">
                <label>
                  YouTube watch link
                  <input
                    value={fields.externalUrl}
                    onChange={update("externalUrl")}
                    type="url"
                    placeholder="https://www.youtube.com/watch?v=…"
                    required
                  />
                </label>
                <button type="button" onClick={fetchVideo} disabled={fetchingVideo}>
                  {fetchingVideo ? "Fetching…" : "Fetch video details"}
                </button>
              </div>
            )}
            <label>
              Title
              <input
                value={fields.title}
                onChange={update("title")}
                required
                minLength={2}
                maxLength={160}
              />
            </label>
            <label>
              Short description
              <textarea
                value={fields.excerpt}
                onChange={update("excerpt")}
                maxLength={500}
                rows={3}
              />
            </label>
            {type !== "video" && (
              <>
                {type === "project" ? (
                  <>
                    <label>
                      Repository link (optional)
                      <input
                        value={fields.repositoryUrl}
                        onChange={update("repositoryUrl")}
                        type="url"
                        placeholder="https://github.com/…"
                      />
                    </label>
                    <label>
                      Demo link (optional)
                      <input
                        value={fields.demoUrl}
                        onChange={update("demoUrl")}
                        type="url"
                        placeholder="https://…"
                      />
                    </label>
                  </>
                ) : (
                  <label>
                    External link (optional)
                    <input
                      value={fields.externalUrl}
                      onChange={update("externalUrl")}
                      type="url"
                      placeholder="https://…"
                    />
                  </label>
                )}
                <label>
                  Images{" "}
                  <span className="field-note">
                    (at least one, up to eight; add more in separate selections if you prefer)
                  </span>
                  <input
                    type="file"
                    accept="image/heic,image/heif,image/jpeg,.heic,.heif,.jpg,.jpeg,.png,.webp,.gif"
                    multiple
                    onChange={(event) => {
                      const selected = Array.from(event.target.files ?? []);
                      setImages((current) =>
                        [...current, ...selected].slice(
                          0,
                          Math.max(0, 8 - existingImageUrls.length)
                        )
                      );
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
                          <button
                            type="button"
                            onClick={() =>
                              setExistingImageUrls((current) =>
                                current.filter((_, imageIndex) => imageIndex !== index)
                              )
                            }
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                      {images.map((image, index) => (
                        <li key={`${image.name}-${index}`}>
                          {image.name}{" "}
                          <button
                            type="button"
                            onClick={() =>
                              setImages((current) =>
                                current.filter((_, imageIndex) => imageIndex !== index)
                              )
                            }
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
            {type === "video" && fields.imageUrl && (
              <img
                className="video-thumbnail-preview"
                src={fields.imageUrl}
                alt="Fetched YouTube thumbnail"
              />
            )}
            <label>
              Full details
              <textarea
                value={fields.body}
                onChange={update("body")}
                rows={8}
                maxLength={20_000}
              />
            </label>
          </>
        )}

        <div className="post-form-actions">
          <button name="status" value="draft" type="submit" disabled={saving}>
            {saving ? "Saving…" : editingId ? "Save as draft" : "Save draft"}
          </button>
          <button name="status" value="published" type="submit" disabled={saving}>
            {editingId ? "Update & publish" : "Publish"}
          </button>
        </div>
        {message && (
          <p className="post-message" role="status">
            {message}
          </p>
        )}
      </form>

      {/* Drafts & Published manager */}
      <section className="post-manager" aria-labelledby="saved-items-heading">
        <div className="post-manager-header">
          <h2 id="saved-items-heading">Saved {type}s</h2>
          <div className="post-filter-tabs" role="tablist" aria-label="Filter saved items">
            <button
              type="button"
              role="tab"
              aria-selected={listFilter === "all"}
              className={listFilter === "all" ? "is-active" : ""}
              onClick={() => setListFilter("all")}
            >
              All ({items.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={listFilter === "draft"}
              className={listFilter === "draft" ? "is-active" : ""}
              onClick={() => setListFilter("draft")}
            >
              Drafts ({draftCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={listFilter === "published"}
              className={listFilter === "published" ? "is-active" : ""}
              onClick={() => setListFilter("published")}
            >
              Published ({publishedCount})
            </button>
          </div>
        </div>

        {loadingItems ? (
          <p className="field-note">Loading saved {type}s…</p>
        ) : visibleItems.length === 0 ? (
          <p className="field-note">
            No {listFilter === "all" ? `${type}s` : `${listFilter} ${type}s`} yet.
          </p>
        ) : (
          <ul className="post-item-list">
            {visibleItems.map((item) => {
              const isBusy = busyItemId === item.id;
              const isConfirmingDelete = confirmDeleteId === item.id;
              const sourceMeta =
                item.type === "blog"
                  ? getBlogSourceMeta(resolveBlogSource(item.metadata, item.externalUrl))
                  : null;
              const internalHref =
                item.type === "blog" &&
                item.status === "published" &&
                resolveBlogSource(item.metadata, item.externalUrl) === "internal"
                  ? `/blog/${item.slug}`
                  : null;

              return (
                <li
                  key={item.id}
                  className={
                    editingId === item.id ? "post-item-row is-editing" : "post-item-row"
                  }
                >
                  <div className="post-item-info">
                    <div className="post-item-badges">
                      <span
                        className={
                          item.status === "published"
                            ? "post-status-badge is-published"
                            : "post-status-badge is-draft"
                        }
                      >
                        {item.status}
                      </span>
                      {sourceMeta && (
                        <span className="post-meta-label">{sourceMeta.label}</span>
                      )}
                      <span className="post-meta-label">
                        {formatItemDate(item.publishedAt ?? item.updatedAt ?? item.createdAt)}
                      </span>
                    </div>
                    <h3>{item.title}</h3>
                  </div>

                  <div className="post-item-actions">
                    <button
                      type="button"
                      className="post-inline-button"
                      disabled={isBusy}
                      onClick={() => startEditing(item)}
                    >
                      <Pencil aria-hidden="true" /> Edit
                    </button>

                    <button
                      type="button"
                      className="post-inline-button"
                      disabled={isBusy}
                      onClick={() => toggleStatus(item)}
                    >
                      {item.status === "published" ? (
                        <>
                          <Undo2 aria-hidden="true" /> Unpublish
                        </>
                      ) : (
                        <>
                          <Send aria-hidden="true" /> Publish
                        </>
                      )}
                    </button>

                    {internalHref && (
                      <Link
                        className="post-inline-button"
                        href={internalHref}
                        target="_blank"
                      >
                        <ExternalLink aria-hidden="true" /> View
                      </Link>
                    )}

                    {isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          className="post-inline-button is-danger"
                          disabled={isBusy}
                          onClick={() => handleDelete(item)}
                        >
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          className="post-inline-button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="post-inline-button is-danger-ghost"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(item.id)}
                      >
                        <Trash2 aria-hidden="true" /> Delete
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
