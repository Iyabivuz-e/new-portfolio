"use client";

import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

export type PreviewItem = {
  title: string;
  description: string;
  detail?: string;
};

type HomePreviewProps = {
  label: string;
  href: string;
  items: PreviewItem[];
  emptyMessage: string;
};

export function HomePreview({ label, href, items, emptyMessage }: HomePreviewProps) {
  const [active, setActive] = useState(0);
  const hasPair = items.length > 1;
  const item = items[active] ?? { title: "Coming soon", description: emptyMessage };

  const show = (index: number) => setActive(Math.max(0, Math.min(index, items.length - 1)));

  return <section className="home-preview" aria-labelledby={`${label.toLowerCase()}-preview`} onMouseEnter={() => hasPair && show(1)} onMouseLeave={() => hasPair && show(0)}>
    <div className="preview-heading"><p id={`${label.toLowerCase()}-preview`}>{label}</p><Link href={href} aria-label={`View all ${label.toLowerCase()}`}>View all <ArrowUpRight aria-hidden="true" /></Link></div>
    <div className={hasPair ? "preview-stage has-pair" : "preview-stage"}>
      <article className="preview-card" key={active} aria-live="polite">
        <p className="preview-number">
          {items.length > 1
            ? `0${active + 1} / 0${items.length}`
            : items.length === 1
              ? "01 / 01"
              : "Soon"}
        </p>
        <h2>{item.title}</h2>
        <p>{item.description}</p>
        {item.detail && <span>{item.detail}</span>}
      </article>
      {hasPair && <div className="preview-controls"><button type="button" onClick={() => show(active - 1)} disabled={active === 0} aria-label={`Show previous ${label.toLowerCase()}`}><ChevronLeft aria-hidden="true" /></button><button type="button" onClick={() => show(active + 1)} disabled={active === items.length - 1} aria-label={`Show next ${label.toLowerCase()}`}><ChevronRight aria-hidden="true" /></button></div>}
    </div>
  </section>;
}
