import { profile, type Project } from "@/content/site";
import { DEFAULT_DESCRIPTION, SITE_URL } from "./config";

export function buildPersonAndWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: profile.name,
        alternateName: profile.shortName,
        url: SITE_URL,
        image: `${SITE_URL}/pic.jpg`,
        email: `mailto:${profile.email}`,
        jobTitle: "AI Engineer & Full-Stack Developer",
        description: DEFAULT_DESCRIPTION,
        knowsAbout: profile.topSkills,
        alumniOf: [
          {
            "@type": "CollegeOrUniversity",
            name: "University of Pisa",
          },
          {
            "@type": "CollegeOrUniversity",
            name: "Kalinga Institute of Industrial Technology",
          },
        ],
        sameAs: [profile.social.github, profile.social.linkedin, profile.social.youtube],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: profile.name,
        description: DEFAULT_DESCRIPTION,
        publisher: {
          "@id": `${SITE_URL}/#person`,
        },
        inLanguage: "en-US",
      },
    ],
  };
}

export function buildProjectsItemListJsonLd(projects: Project[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${profile.name} — Projects`,
    url: `${SITE_URL}/projects`,
    itemListElement: projects.map((project, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: project.title,
      description: project.summary,
      url: project.demoUrl || project.repositoryUrl || `${SITE_URL}/projects`,
    })),
  };
}
