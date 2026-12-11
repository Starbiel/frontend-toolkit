import type { LucideIcon } from "lucide-react";
import { Box, Typography } from "../components/index.js";

export function InfoRow({
  icon: Icon,
  label,
  value,
  className,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <Box
      display="flex"
      direction="column"
      gap={8}
      className={`${className ?? ""}`}
    >
      <Box className="flex items-center gap-2 text-muted-foreground">
        <Icon size={15} />
        <Typography variant="small">{label}</Typography>
      </Box>
      <Typography variant="small" className="font-medium">
        {value}
      </Typography>
    </Box>
  );
}
