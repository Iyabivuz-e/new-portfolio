import Link from "next/link";
import { ExternalLink, Github } from "lucide-react";
import { projects } from "@/content/site";
import { getPublishedContent } from "@/lib/content-store";
import { buildPageMetadata, buildProjectsItemListJsonLd } from "@seo";

export const metadata = buildPageMetadata({
  title: "Projects",
  description:
    "Explore AI engineering and full-stack projects by Dieudonne Iyabivuze, including OpsPilot, Dense vs. Sparse Retrieval benchmarks, The Outfitory, Italian Rap Classification, and Hate Speech Detection.",
  path: "/projects",
  keywords: ["OpsPilot", "Dense vs Sparse Retrieval", "BEIR", "AI Projects", "GitHub Portfolio"],
});
export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const publishedProjects = await getPublishedContent("project");
  const projectsJsonLd = buildProjectsItemListJsonLd(projects);

  return (
    <main className="page-shell">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectsJsonLd) }}
      />
      <p className="eyebrow">Selected work</p>
      <h1>Projects</h1>
      <p className="page-intro">AI systems, retrieval research, and product-focused engineering.</p>
      <div className="project-grid">
        {publishedProjects.map((project) => {
          const demoUrl = typeof project.metadata?.demoUrl === "string" && project.metadata.demoUrl ? project.metadata.demoUrl : undefined;
          const repositoryUrl = typeof project.metadata?.repositoryUrl === "string" && project.metadata.repositoryUrl ? project.metadata.repositoryUrl : undefined;
          return (
          <article className="project-card" key={project.id}>
            <div>
              {project.imageUrls[0] && (
                <div className="published-image-wrap">
                  <img
                    src={project.imageUrls[0].startsWith("/api/images/") ? `${project.imageUrls[0]}?v=2` : project.imageUrls[0]}
                    alt={`${project.title} preview`}
                    className="published-image"
                    loading="lazy"
                  />
                  {project.imageUrls.length > 1 && (
                    <span className="image-count">+{project.imageUrls.length - 1} images</span>
                  )}
                </div>
              )}
              <p className="project-date">
                {project.publishedAt
                  ? new Intl.DateTimeFormat("en", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    }).format(new Date(project.publishedAt))
                  : "Project"}
              </p>
              <h2>{project.title}</h2>
              {project.excerpt && <p>{project.excerpt}</p>}
            </div>
            <div className="project-actions">
              {demoUrl && (
                <a href={demoUrl} target="_blank" rel="noreferrer">
                  Live demo <ExternalLink aria-hidden="true" />
                </a>
              )}
              {repositoryUrl && (
                <a href={repositoryUrl} target="_blank" rel="noreferrer">
                  Source <Github aria-hidden="true" />
                </a>
              )}
              {!demoUrl && !repositoryUrl && project.externalUrl && (
                <a href={project.externalUrl} target="_blank" rel="noreferrer">
                  View project <ExternalLink aria-hidden="true" />
                </a>
              )}
              {!demoUrl && !repositoryUrl && !project.externalUrl && (
                <span>Project link to be added</span>
              )}
            </div>
          </article>
          );
        })}
        {projects.map((project) => (
          <article className="project-card" key={project.slug}>
            <div>
              <p className="project-date">{project.date}</p>
              <h2>{project.title}</h2>
              <p>{project.summary}</p>
            </div>
            <div className="tag-list">
              {project.technologies.map((tech) => (
                <span key={tech}>{tech}</span>
              ))}
            </div>
            <div className="project-actions">
              {project.demoUrl && (
                <a href={project.demoUrl} target="_blank" rel="noreferrer">
                  Live demo <ExternalLink aria-hidden="true" />
                </a>
              )}
              {project.repositoryUrl && (
                <a href={project.repositoryUrl} target="_blank" rel="noreferrer">
                  Source <Github aria-hidden="true" />
                </a>
              )}
              {!project.demoUrl && !project.repositoryUrl && (
                <span>{project.isPrivateRepo ? "Private repository" : "Project link to be added"}</span>
              )}
            </div>
          </article>
        ))}
      </div>
      <Link className="text-link" href="/">
        ← Back home
      </Link>
    </main>
  );
}
