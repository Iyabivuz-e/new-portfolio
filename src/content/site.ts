export type Project = {
  slug: string;
  title: string;
  summary: string;
  technologies: string[];
  featured: boolean;
  date: string;
  repositoryUrl?: string;
  demoUrl?: string;
  isPrivateRepo?: boolean;
};

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
};

export type Video = { title: string; url: string; publishedAt: string };
export type Event = { slug: string; title: string; date: string; kind: "upcoming" | "past"; location?: string };

export const profile = {
  name: "Dieudonne Iyabivuze",
  shortName: "Dieudonne",
  role: "AI engineer and full-stack developer",
  introduction: "I build grounded AI systems and thoughtful products that turn complex work into clear, useful experiences.",
  // location: "Pisa, Italy",
  email: "iyabivuzed@gmail.com",
  cvUrl: "https://drive.google.com/file/d/1wiCLNfDe5lB7itTcIdr9PZ2xBIm2KsQu/view?usp=sharing",
  social: {
    github: "https://github.com/Iyabivuz-e",
    linkedin: "https://www.linkedin.com/in/iyabivuze/",
    youtube: "https://youtube.com/@diobehindai?si=_TdxvWzTZQw8umsj",
  },
  topSkills: ["Python", "RAG & agents", "FastAPI", "Next.js", "PostgreSQL + pgvector"],
};

export const projects: Project[] = [
  { slug: "opspilot", title: "OpsPilot", summary: "An AI internal-operations agent for e-commerce teams, combining retrieval, tool calling, approval gates, and auditability.", technologies: ["Python", "FastAPI", "LangGraph", "PostgreSQL", "pgvector", "Next.js"], featured: true, date: "2026-09", repositoryUrl: "https://github.com/Iyabivuz-e/OpsPilot" },
  { slug: "dense-vs-sparse-retrieval", title: "Dense vs. Sparse Retrieval", summary: "A retrieval research benchmark comparing sparse, dense, HNSW, and quantized approaches across BEIR datasets and 2.7M+ documents.", technologies: ["Python", "Pyserini", "Anserini", "BEIR"], featured: true, date: "2026-06", repositoryUrl: "https://github.com/Iyabivuz-e/dense-sparse-retrievals" },
  { slug: "outfitory", title: "The Outfitory", summary: "An AI-powered wardrobe and personal-stylist experience with drag-and-drop outfit creation.", technologies: ["Next.js", "Tailwind CSS", "Python", "Flask", "LangChain"], featured: false, date: "2026-01", isPrivateRepo: true },
  { slug: "italian-rap-classification", title: "Italian Rap Music Classification", summary: "An explainable machine-learning study of regional Italian rap schools using lyrics and audio features.", technologies: ["Python", "scikit-learn", "LightGBM", "SHAP"], featured: false, date: "2026-01", repositoryUrl: "https://github.com/jaanisfehling/italian-rap-songs" },
  { slug: "hate-speech-detection", title: "Hate Speech Detection", summary: "Fine-tuning BERTweet to identify hate speech and offensive language in Twitter datasets.", technologies: ["PyTorch", "Hugging Face", "Transformers", "LoRA"], featured: false, date: "2025-05", repositoryUrl: "https://github.com/Iyabivuz-e/hlt-project" },
];

// These collections remain empty until real content is supplied.
// Navigation and the future Home previews use this to hide empty categories.
export const blogPosts: BlogPost[] = [];
export const videos: Video[] = [];
export const events: Event[] = [];
