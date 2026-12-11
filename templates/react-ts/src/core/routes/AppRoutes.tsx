import { Route, Routes } from "react-router-dom";
import { RootLayout } from "../layouts/RootLayout";
import { ExemploPage } from "../../features/exemplo/pages/ExemploPage";
import { NotFoundPage } from "./NotFoundPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<RootLayout />}>
        <Route index element={<ExemploPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
