import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { ExportPage } from "./components/ExportPage";
import { ProjectHomePage } from "./components/ProjectHomePage";
import { StepPage } from "./components/StepPage";

export const AppRoutes = () => {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<ProjectHomePage />} />
        <Route path="/project/:projectId/step/:stepKey" element={<StepPage />} />
        <Route path="/project/:projectId/export" element={<ExportPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
