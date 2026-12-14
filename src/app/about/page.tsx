import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { profile } from "@/content/site";
import { buildPageMetadata } from "@seo";

export const metadata = buildPageMetadata({
  title: "About",
  description:
    "Learn about Dieudonne Iyabivuze — AI engineer and full-stack developer studying Computer Science (AI) at the University of Pisa, specializing in RAG, AI agents, Python, FastAPI, and Next.js.",
  path: "/about",
  keywords: ["About Dieudonne Iyabivuze", "University of Pisa AI", "KIIT"],
});

export default function AboutPage() {
  return (
    <main className="page-shell">
      <p className="eyebrow">About</p>
      <h1>Building useful AI, carefully.</h1>
      <p className="page-intro">{profile.introduction}</p>
      <section className="about-grid" aria-labelledby="skills-heading">
        <div>
          <h2 id="skills-heading">Core skills</h2>
          <div className="tag-list">
            {profile.topSkills.map((skill) => (
              <span key={skill}>{skill}</span>
            ))}
          </div>
          <div className="intro-links">
            <Link href="/projects">Explore projects</Link>
            <a href={profile.cvUrl} target="_blank" rel="noopener noreferrer">
              Download CV <ArrowUpRight aria-hidden="true" />
            </a>
            <a href={`mailto:${profile.email}`}>Get in touch</a>
          </div>
        </div>
        <div>
          <h2>Background</h2>
          <p>
            Master of Computer Science in Artificial Intelligence at the University of Pisa.
            Bachelor of Computer Applications from Kalinga Institute of Industrial Technology.
          </p>
          <p>
            Focused on grounded retrieval-augmented generation (RAG), evaluation pipelines,
            tool-using AI agents, and clean full-stack web applications.
          </p>
        </div>
      </section>
    </main>
  );
}
