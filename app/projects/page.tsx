import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { pageMetadata, projectsGraph } from "@/lib/seo";
import type { CSSProperties } from "react";
import { ProjectCard } from "@/components/project-card";
import { getProjects, toCard } from "@/lib/projects";
import { projectsIntro as description } from "@/lib/profile";
import { Breadcrumb } from "@/components/breadcrumb";

/* For search results and link previews: the page's line above, with what each project was. */
const metaDescription =
  "Projects by Laurens Kersbergen: growth, core product and AI at Miro, KPN's growth team, Growth Tribe's first learning platform, and Hori, a side project.";

export const metadata: Metadata = pageMetadata({ title: "Projects", description: metaDescription, path: "/projects" });

/** Every project as the homepage's cards, in a grid (site.css, .project-grid): three across, two on tablets, one on phones. */
export default function ProjectsPage() {
  const projects = getProjects().map(toCard);

  return (
    <div className="page-top shell">
      <JsonLd data={projectsGraph(projects, metaDescription)} />
      <Breadcrumb trail={[{ label: "Projects" }]} />
      <div className="project-header" data-reveal>
        <h1 className="display-xl">Projects</h1>
        <p className="intro-text">{description}</p>
      </div>
      <ul className="project-grid">
        {projects.map((project, i) => (
          <li key={project.slug} data-reveal style={{ "--reveal-delay": `${(i % 3) * 90}ms` } as CSSProperties}>
            <ProjectCard project={project} heading="h2" />
          </li>
        ))}
      </ul>
    </div>
  );
}
