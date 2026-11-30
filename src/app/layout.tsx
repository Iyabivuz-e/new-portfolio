import type { Metadata } from "next";
import "./globals.css";
import { SiteFooter } from "./components/site/SiteFooter";
import { SiteHeader } from "./components/site/SiteHeader";
import { ThemeProvider } from "./contexts/ThemeContext";

export const metadata: Metadata = { metadataBase: new URL("https://dieudonnei.vercel.app"), title: { default: "Dieudonne Iyabivuze | AI Engineer", template: "%s" }, description: "Dieudonne Iyabivuze is an AI engineer and full-stack developer based in Pisa, Italy." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" suppressHydrationWarning><body><ThemeProvider><div className="site-frame"><SiteHeader />{children}<SiteFooter /></div></ThemeProvider></body></html>; }
