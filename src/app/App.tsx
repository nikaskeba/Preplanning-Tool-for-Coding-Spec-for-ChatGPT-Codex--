import { BrowserRouter } from "react-router-dom";
import { AccessGate } from "./components/AccessGate";
import { AppRoutes } from "./routes";

export const App = () => {
  return (
    <BrowserRouter>
      <AccessGate>
        <AppRoutes />
      </AccessGate>
    </BrowserRouter>
  );
};
