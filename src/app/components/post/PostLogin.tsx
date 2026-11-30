"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function PostLogin() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const password = new FormData(event.currentTarget).get("password");
    const response = await fetch("/api/post/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
    setLoading(false);
    if (!response.ok) return setError((await response.json()).error ?? "Unable to sign in.");
    router.refresh();
  }

  return <form className="post-login" onSubmit={submit}><label htmlFor="post-password">Password</label><input id="post-password" name="password" type="password" autoComplete="current-password" required /><button type="submit" disabled={loading}>{loading ? "Signing in…" : "Enter dashboard"}</button>{error && <p role="alert">{error}</p>}</form>;
}
