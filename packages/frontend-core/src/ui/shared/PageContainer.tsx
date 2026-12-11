import { cn } from "../internal/cn.js";
import { Box } from "../components/index.js";

export interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Contêiner padrão de página: largura máxima e espaçamento uniformes
 * em toda a aplicação (padrão da feature de trucks).
 */
export default function PageContainer({
  children,
  className,
}: PageContainerProps) {
  return (
    <Box p={24} className={cn("mx-auto w-full max-w-7xl space-y-5", className)}>
      {children}
    </Box>
  );
}
