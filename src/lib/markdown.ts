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

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeHref(url: string): string {
  const trimmed = url.trim();
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("#")
  ) {
    return escapeHtml(trimmed);
  }
  return "#";
}

function formatInlineMarkdown(line: string): string {
  let out = escapeHtml(line);
  // Inline code first so markers inside backticks aren't transformed
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  // Images ![alt](url)
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt: string, src: string) => {
    const safeSrc = sanitizeHref(src);
    if (safeSrc === "#") return "";
    return `<img src="${safeSrc}" alt="${alt}" loading="lazy" />`;
  });
  // Links [text](url)
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, href: string) => {
    const safeHref = sanitizeHref(href);
    const isExternal = safeHref.startsWith("http://") || safeHref.startsWith("https://");
    const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a href="${safeHref}"${attrs}>${label}</a>`;
  });
  // Bold + italic
  out = out.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  return out;
}

/**
 * Dependency-free, XSS-safe Markdown-to-HTML renderer tailored for
 * clean Medium-style editorial articles (headings, paragraphs, quotes,
 * code blocks, lists, dividers, links, and inline images).
 */
export function renderMarkdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim().replace(/[^a-zA-Z0-9_-]/g, "");
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(escapeHtml(lines[i]));
        i += 1;
      }
      i += 1; // skip closing fence
      const classAttr = lang ? ` class="language-${lang}"` : "";
      blocks.push(`<pre><code${classAttr}>${codeLines.join("\n")}</code></pre>`);
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push("<hr />");
      i += 1;
      continue;
    }

    // Headings (# .. ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = Math.min(4, Math.max(2, headingMatch[1].length));
      blocks.push(`<h${level}>${formatInlineMarkdown(headingMatch[2])}</h${level}>`);
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(`<blockquote><p>${formatInlineMarkdown(quoteLines.join(" "))}</p></blockquote>`);
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(`<li>${formatInlineMarkdown(lines[i].trim().replace(/^[-*]\s+/, ""))}</li>`);
        i += 1;
      }
      blocks.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${formatInlineMarkdown(lines[i].trim().replace(/^\d+\.\s+/, ""))}</li>`);
        i += 1;
      }
      blocks.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Paragraph (collect consecutive non-special lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith(">") &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(`<p>${formatInlineMarkdown(paraLines.join(" "))}</p>`);
  }

  return blocks.join("\n");
}
