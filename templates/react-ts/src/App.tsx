import { BrowserRouter } from "react-router-dom";
import { AppProviders } from "./core/providers/AppProviders";
import { AppRoutes } from "./core/routes/AppRoutes";

export default function App() {
  return (
    <BrowserRouter>
      <AppProviders><AppRoutes /></AppProviders>
    </BrowserRouter>
  );
}
