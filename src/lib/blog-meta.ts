export const blogSources = [
  "internal",
  "medium",
  "linkedin",
  "substack",
  "other",
] as const;

export type BlogSource = (typeof blogSources)[number];

export const blogSourceOptions: Array<{
  value: BlogSource;
  label: string;
  actionLabel: string;
  placeholder?: string;
}> = [
  {
    value: "internal",
    label: "Internal (This website)",
    actionLabel: "Read article →",
  },
  {
    value: "medium",
    label: "Medium",
    actionLabel: "Read on Medium →",
    placeholder: "https://medium.com/@you/…",
  },
  {
    value: "linkedin",
    label: "LinkedIn",
    actionLabel: "Read on LinkedIn →",
    placeholder: "https://www.linkedin.com/pulse/…",
  },
  {
    value: "substack",
    label: "Substack",
    actionLabel: "Read on Substack →",
    placeholder: "https://yourname.substack.com/p/…",
  },
  {
    value: "other",
    label: "Other external link",
    actionLabel: "Read external article →",
    placeholder: "https://…",
  },
];

export function resolveBlogSource(
  metadata: Record<string, unknown> | undefined,
  externalUrl: string | null | undefined
): BlogSource {
  const raw = metadata?.source;
  if (typeof raw === "string" && (blogSources as readonly string[]).includes(raw)) {
    return raw as BlogSource;
  }
  return externalUrl ? "other" : "internal";
}

export function getBlogSourceMeta(source: BlogSource) {
  return (
    blogSourceOptions.find((option) => option.value === source) ??
    blogSourceOptions[0]
  );
}

export function estimateReadTimeMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  return Math.max(1, Math.round(words / 220));
}
