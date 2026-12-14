import { Analytics } from "@vercel/analytics/react";
import "katex/dist/katex.min.css";
import "./globals.css";
import { SiteFooter } from "./components/site/SiteFooter";
import { SiteHeader } from "./components/site/SiteHeader";
import { ThemeProvider } from "./contexts/ThemeContext";
import {
  buildPersonAndWebsiteJsonLd,
  rootMetadata,
  rootViewport,
} from "@seo";

export const viewport = rootViewport;
export const metadata = rootMetadata;

const jsonLd = buildPersonAndWebsiteJsonLd();

const themeInitScript = `(function(){try{var s=localStorage.getItem('theme-preference');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var t=s==='light'||s==='dark'?s:(d?'dark':'light');document.documentElement.classList.remove('light','dark');document.documentElement.classList.add(t);}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>
        <ThemeProvider>
          <div className="site-frame">
            <SiteHeader />
            {children}
            <SiteFooter />
          </div>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
