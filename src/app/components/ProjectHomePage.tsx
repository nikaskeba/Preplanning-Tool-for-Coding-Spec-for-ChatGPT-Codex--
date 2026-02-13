import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { projectStore } from "../storage/projectStore";
import { createProject } from "../steps/stepUtils";
import { stepOrder } from "../steps/stepsConfig";

export const ProjectHomePage = () => {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");

  const create = () => {
    if (!title.trim()) {
      return;
    }
    const project = createProject(title.trim());
    projectStore.saveProject(project);
    navigate(`/project/${project.projectId}/step/${stepOrder[0]}`);
  };

  return (
    <section className="grid-single">
      <article className="panel">
        <h2>Create Project</h2>
        <label>
          <span>Project Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="My Product Spec" />
        </label>
        <button type="button" onClick={create}>
          Create and Start
        </button>
      </article>
    </section>
  );
};
