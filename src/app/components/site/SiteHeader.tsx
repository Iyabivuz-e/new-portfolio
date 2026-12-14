"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { profile } from "@/content/site";
import ThemeToggle from "@/app/components/ThemeToggle/ThemeToggle";

const links = [
  { href: "/projects", label: "Projects" },
  { href: "/blog", label: "Blog" },
  { href: "/videos", label: "Videos" },
  { href: "/events", label: "Events" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return <header className="site-header"><nav className="site-nav" aria-label="Primary navigation"><Link className={pathname === "/" ? "wordmark is-active" : "wordmark"} href="/" onClick={() => setOpen(false)} aria-label={`${profile.name} — Home`}><span>{profile.shortName}</span></Link><div className="nav-actions"><button className="menu-button" aria-expanded={open} aria-controls="primary-links" onClick={() => setOpen(!open)}><span className="sr-only">{open ? "Close navigation" : "Open navigation"}</span>{open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}</button><div id="primary-links" className={open ? "nav-links is-open" : "nav-links"}>{links.map((link) => <Link key={link.href} href={link.href} className={pathname === link.href ? "is-active" : ""} aria-current={pathname === link.href ? "page" : undefined} onClick={() => setOpen(false)}>{link.label}</Link>)}</div><ThemeToggle /></div></nav></header>;
}
