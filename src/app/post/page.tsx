import type { Metadata } from "next";
import { PostDashboard } from "@/app/components/post/PostDashboard";
import { PostLogin } from "@/app/components/post/PostLogin";
import { hasPostSession } from "@/lib/post-auth";

export const metadata: Metadata = { title: "Private posting", robots: { index: false, follow: false } };

export default async function PostPage() {
  const authenticated = await hasPostSession().catch(() => false);
  return <main className="page-shell post-shell">{authenticated ? <PostDashboard /> : <section className="post-gate"><p className="eyebrow">Private area</p><h1>Publishing dashboard</h1><p className="page-intro">This area is only for managing portfolio content.</p><PostLogin /></section>}</main>;
}
