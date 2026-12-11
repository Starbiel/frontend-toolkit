import { Box, Typography } from "../components/index.js";

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Ações da página (botões) exibidas à direita do título. */
  actions?: React.ReactNode;
}

/**
 * Cabeçalho padrão de página (padrão da feature de trucks):
 * título h1 + subtítulo à esquerda, ações à direita.
 */
export default function PageHeader({
  title,
  subtitle,
  actions,
}: PageHeaderProps) {
  return (
    <Box display="flex" justify="space-between" align="center" mb={10}>
      <Box>
        <Typography variant="h1">{title}</Typography>
        {subtitle && (
          <Typography variant="body-sm" className="text-muted-foreground mt-1">
            {subtitle}
          </Typography>
        )}
      </Box>

      {actions && (
        <Box display="flex" align="center" gap={10}>
          {actions}
        </Box>
      )}
    </Box>
  );
}
