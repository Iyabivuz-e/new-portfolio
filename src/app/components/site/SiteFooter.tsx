import Link from "next/link";
import { profile } from "@/content/site";

const socialLinks = [
  ["GitHub", profile.social.github],
  ["LinkedIn", profile.social.linkedin],
  ["YouTube", profile.social.youtube],
  ["Email", `mailto:${profile.email}`],
] as const;

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-brand">

        <p>© {new Date().getFullYear()} {profile.name}</p>
      </div>
      <div className="footer-links">
        {socialLinks.map(([label, href]) => (
          <a
            key={label}
            href={href}
            target={label === "Email" ? undefined : "_blank"}
            rel={label === "Email" ? undefined : "noopener noreferrer"}
          >
            {label}
          </a>
        ))}
      </div>
    </footer>
  );
}
