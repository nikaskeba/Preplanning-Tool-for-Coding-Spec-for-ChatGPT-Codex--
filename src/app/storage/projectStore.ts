import type { Project } from "../types";

const STORAGE_KEY = "spec_builder_wizard_projects_v1";

const readAll = (): Project[] => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as Project[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeAll = (projects: Project[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
};

export const projectStore = {
  listProjects(): Project[] {
    return readAll().sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  },

  getProject(projectId: string): Project | undefined {
    return readAll().find((project) => project.projectId === projectId);
  },

  saveProject(project: Project) {
    const projects = readAll();
    const idx = projects.findIndex((item) => item.projectId === project.projectId);
    if (idx >= 0) {
      projects[idx] = project;
    } else {
      projects.push(project);
    }
    writeAll(projects);
  },

  deleteProject(projectId: string) {
    const projects = readAll().filter((project) => project.projectId !== projectId);
    writeAll(projects);
  },
};
