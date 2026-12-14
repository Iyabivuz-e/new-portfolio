import katex from "katex";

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

function renderKatex(expression: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expression.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return `<code>${escapeHtml(expression)}</code>`;
  }
}

function formatInlineMarkdown(line: string): string {
  const placeholders: string[] = [];
  const stash = (html: string) => {
    const token = `\u0000PH${placeholders.length}\u0000`;
    placeholders.push(html);
    return token;
  };

  // Preserve inline code spans before escaping or parsing math
  let working = line.replace(/`([^`]+)`/g, (_, code: string) =>
    stash(`<code>${escapeHtml(code)}</code>`)
  );

  // Render inline LaTeX math: $expr$ (no leading/trailing whitespace)
  working = working.replace(
    /(?<!\\)\$(?!\s)((?:\\\$|[^$\n])+?)(?<!\s)\$/g,
    (_, expr: string) => stash(renderKatex(expr.replace(/\\\$/g, "$"), false))
  );

  let out = escapeHtml(working);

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

  // Restore inline code and KaTeX HTML placeholders
  return out.replace(/\u0000PH(\d+)\u0000/g, (_, index: string) => placeholders[Number(index)] ?? "");
}

/**
 * XSS-safe Markdown-to-HTML renderer with KaTeX display ($$...$$) and inline ($...$)
 * LaTeX math support, tailored for clean editorial articles.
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

    // Fenced code block (also supports ```latex / ```math as display math blocks)
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim().replace(/[^a-zA-Z0-9_-]/g, "");
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing fence
      if (lang === "math" || lang === "latex") {
        blocks.push(`<div class="math-block">${renderKatex(codeLines.join("\n"), true)}</div>`);
      } else {
        const classAttr = lang ? ` class="language-${lang}"` : "";
        blocks.push(`<pre><code${classAttr}>${codeLines.map(escapeHtml).join("\n")}</code></pre>`);
      }
      continue;
    }

    // Display LaTeX math block ($$ ... $$ single-line or multi-line)
    if (trimmed.startsWith("$$")) {
      const afterOpen = trimmed.slice(2);
      if (afterOpen.trim().endsWith("$$") && afterOpen.trim().length > 2) {
        const expr = afterOpen.trim().slice(0, -2);
        blocks.push(`<div class="math-block">${renderKatex(expr, true)}</div>`);
        i += 1;
        continue;
      }
      const mathLines: string[] = [];
      if (afterOpen.trim()) mathLines.push(afterOpen);
      i += 1;
      while (i < lines.length) {
        const current = lines[i];
        const currentTrim = current.trim();
        if (currentTrim === "$$") {
          i += 1;
          break;
        }
        if (currentTrim.endsWith("$$")) {
          const beforeClose = currentTrim.slice(0, -2);
          if (beforeClose.trim()) mathLines.push(beforeClose);
          i += 1;
          break;
        }
        mathLines.push(current);
        i += 1;
      }
      blocks.push(`<div class="math-block">${renderKatex(mathLines.join("\n"), true)}</div>`);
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
      !lines[i].trim().startsWith("$$") &&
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
