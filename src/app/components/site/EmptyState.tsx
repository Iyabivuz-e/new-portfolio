import Link from "next/link";
export function EmptyState({ title, message }: { title: string; message: string }) { return <main className="page-shell empty-state"><p className="eyebrow">Coming later</p><h1>{title}</h1><p>{message}</p><Link className="text-link" href="/">← Back home</Link></main>; }
