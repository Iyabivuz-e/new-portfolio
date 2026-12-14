import { profile } from "@/content/site";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://dieudonnei.vercel.app"
).replace(/\/+$/, "");

export const DEFAULT_TITLE = `${profile.name} | AI Engineer & Full-Stack Developer`;

export const DEFAULT_DESCRIPTION =
  "Dieudonne Iyabivuze is an AI engineer and full-stack developer building grounded AI systems, RAG agents, retrieval pipelines, and modern web products with Python, FastAPI, Next.js, and PostgreSQL.";

export const SITE_KEYWORDS = [
  "Dieudonne Iyabivuze",
  "Dieudonne",
  "AI Engineer",
  "Full-Stack Developer",
  "RAG Engineer",
  "AI Agents",
  "LangGraph",
  "Python",
  "FastAPI",
  "Next.js",
  "PostgreSQL",
  "pgvector",
  "Information Retrieval",
  "Machine Learning",
  "University of Pisa",
  "AI Portfolio",
];
