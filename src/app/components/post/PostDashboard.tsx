"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import type { ContentType } from "@/lib/content-store";
import type { BlogSource } from "@/lib/markdown";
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
  if (contentType.includes("application/json")) return response.json() as Promise<{ error?: string; [key: string]: unknown }>;
  return { error: "The server did not return a valid response. Restart the development server and try again." };
}

export function PostDashboard() {
  const router = useRouter();
  const [type, setType] = useState<ContentType>("video");
  const [fields, setFields] = useState<Fields>(blankFields);
  const [images, setImages] = useState<File[]>([]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [fetchingVideo, setFetchingVideo] = useState(false);
  const [blogPreviewOpen, setBlogPreviewOpen] = useState(false);

  const update = (key: keyof Fields) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setFields((current) => ({ ...current, [key]: event.target.value }));
  const selectType = (nextType: ContentType) => { setType(nextType); setFields(blankFields); setImages([]); setMessage(""); setBlogPreviewOpen(false); };

  async function fetchVideo() {
    if (!fields.externalUrl) return setMessage("Paste a YouTube link first.");
    setFetchingVideo(true);
    setMessage("");
    const response = await fetch("/api/post/youtube", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: fields.externalUrl }) });
    setFetchingVideo(false);
    const result = await readResponse(response);
    if (!response.ok) return setMessage(result.error ?? "Unable to fetch video details.");
    setFields((current) => ({ ...current, title: String(result.title ?? ""), excerpt: String(result.description ?? ""), imageUrl: String(result.thumbnailUrl ?? "") }));
    setMessage("Video details fetched. Review them, then save or publish.");
  }

  async function uploadImages() {
    if (images.length === 0) {
      if (type === "blog") return [];
      throw new Error("Upload at least one image.");
    }
    return Promise.all(images.map(async (image) => {
      const upload = new FormData();
      upload.set("image", image);
      upload.set("type", type);
      const response = await fetch("/api/post/upload", { method: "POST", body: upload });
      const result = await readResponse(response);
      if (!response.ok) throw new Error(result.error ?? "Image upload failed.");
      return result.url as string;
    }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setMessage("");
    try {
      const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
      const status = submitter?.value === "published" ? "published" : "draft";
      const imageUrls = type === "video" ? [fields.imageUrl] : await uploadImages();
      const metadata =
        type === "project"
          ? { repositoryUrl: fields.repositoryUrl, demoUrl: fields.demoUrl }
          : type === "blog"
            ? { source: fields.blogSource }
            : undefined;
      const response = await fetch("/api/post/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fields.title,
          excerpt: fields.excerpt,
          body: fields.body,
          externalUrl: type === "blog" && fields.blogSource === "internal" ? "" : fields.externalUrl,
          imageUrls,
          type,
          status,
          metadata,
        }),
      });
      const result = await readResponse(response);
      if (!response.ok) throw new Error(result.error ?? "Unable to save.");
      const createdSlug =
        result.data && typeof result.data === "object" && "slug" in result.data
          ? String((result.data as { slug?: unknown }).slug ?? "")
          : "";
      setFields(blankFields);
      setImages([]);
      form.reset();
      router.refresh();
      if (type === "blog" && status === "published" && fields.blogSource === "internal" && createdSlug) {
        setMessage(`Published successfully at /blog/${createdSlug}.`);
      } else {
        setMessage(status === "published" ? "Published successfully." : "Saved as draft.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save.");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() { await fetch("/api/post/logout", { method: "POST" }); router.refresh(); }

  return (
    <section className={type === "blog" && blogPreviewOpen ? "post-dashboard is-wide" : "post-dashboard"}>
      <div className="post-dashboard-heading">
        <div>
          <p className="page-intro">Choose one content type, save it as a draft, or publish it.</p>
        </div>
        <button className="post-signout" type="button" onClick={signOut}>Sign out</button>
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
      <form className={type === "blog" ? "post-form post-form-blog" : "post-form"} onSubmit={save}>
        <p className="post-type-description">{descriptions[type]}</p>
        {type === "blog" ? (
          <BlogComposer
            title={fields.title}
            excerpt={fields.excerpt}
            body={fields.body}
            externalUrl={fields.externalUrl}
            source={fields.blogSource}
            images={images}
            onTitleChange={(value) => setFields((current) => ({ ...current, title: value }))}
            onExcerptChange={(value) => setFields((current) => ({ ...current, excerpt: value }))}
            onBodyChange={(value) => setFields((current) => ({ ...current, body: value }))}
            onExternalUrlChange={(value) => setFields((current) => ({ ...current, externalUrl: value }))}
            onSourceChange={(value) => setFields((current) => ({ ...current, blogSource: value }))}
            onAddImages={(selected) => setImages((current) => [...current, ...selected].slice(0, 8))}
            onRemoveImage={(index) => setImages((current) => current.filter((_, imageIndex) => imageIndex !== index))}
            onPreviewToggle={setBlogPreviewOpen}
          />
        ) : (
          <>
            {type === "video" && (
              <div className="video-source">
                <label>
                  YouTube watch link
                  <input value={fields.externalUrl} onChange={update("externalUrl")} type="url" placeholder="https://www.youtube.com/watch?v=…" required />
                </label>
                <button type="button" onClick={fetchVideo} disabled={fetchingVideo}>
                  {fetchingVideo ? "Fetching…" : "Fetch video details"}
                </button>
              </div>
            )}
            <label>Title<input value={fields.title} onChange={update("title")} required minLength={2} maxLength={160} /></label>
            <label>Short description<textarea value={fields.excerpt} onChange={update("excerpt")} maxLength={500} rows={3} /></label>
            {type !== "video" && (
              <>
                {type === "project" ? (
                  <>
                    <label>Repository link (optional)<input value={fields.repositoryUrl} onChange={update("repositoryUrl")} type="url" placeholder="https://github.com/…" /></label>
                    <label>Demo link (optional)<input value={fields.demoUrl} onChange={update("demoUrl")} type="url" placeholder="https://…" /></label>
                  </>
                ) : (
                  <label>External link (optional)<input value={fields.externalUrl} onChange={update("externalUrl")} type="url" placeholder="https://…" /></label>
                )}
                <label>
                  Images <span className="field-note">(at least one, up to eight; add more in separate selections if you prefer)</span>
                  <input
                    type="file"
                    accept="image/heic,image/heif,image/jpeg,.heic,.heif,.jpg,.jpeg,.png,.webp,.gif"
                    multiple
                    onChange={(event) => {
                      const selected = Array.from(event.target.files ?? []);
                      setImages((current) => [...current, ...selected].slice(0, 8));
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
                {images.length > 0 && (
                  <div className="selected-images">
                    <p className="upload-count">{images.length} image{images.length === 1 ? "" : "s"} selected</p>
                    <ul>
                      {images.map((image, index) => (
                        <li key={`${image.name}-${index}`}>
                          {image.name} <button type="button" onClick={() => setImages((current) => current.filter((_, imageIndex) => imageIndex !== index))}>Remove</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
            {type === "video" && fields.imageUrl && <img className="video-thumbnail-preview" src={fields.imageUrl} alt="Fetched YouTube thumbnail" />}
            <label>Full details<textarea value={fields.body} onChange={update("body")} rows={8} maxLength={20_000} /></label>
          </>
        )}
        <div className="post-form-actions">
          <button name="status" value="draft" type="submit" disabled={saving}>{saving ? "Saving…" : "Save draft"}</button>
          <button name="status" value="published" type="submit" disabled={saving}>Publish</button>
        </div>
        {message && <p className="post-message" role="status">{message}</p>}
      </form>
    </section>
  );
}
