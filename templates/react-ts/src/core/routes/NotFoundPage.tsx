import { Link } from "react-router-dom";
import { PageHeader } from "@starbiel/frontend-core/ui";

export function NotFoundPage() {
  return (
    <section>
      <PageHeader title="Página não encontrada" />
      <Link className="text-primary underline underline-offset-4" to="/">Voltar ao início</Link>
    </section>
  );
}
