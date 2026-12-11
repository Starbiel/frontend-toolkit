import { Box, Card, CardContent, Typography } from "../components/index.js";

export interface KpiCardProps {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
}

export default function KpiCard({ icon, label, value, sub }: KpiCardProps) {
  return (
    <Card variant="elevated" className="flex-1 w-full h-full">
      <CardContent className="p-4">
        <Box display="flex" align="flex-start" gap={12}>
          {icon && (
            <Box className="p-2 rounded-lg bg-muted text-muted-foreground shrink-0">
              {icon}
            </Box>
          )}
          <Box className="min-w-0">
            <Typography
              variant="caption"
              className="text-muted-foreground uppercase tracking-wide"
            >
              {label}
            </Typography>
            <Typography variant="h6" className="font-semibold truncate">
              {value}
            </Typography>
            {sub && (
              <Typography variant="body-sm" className="text-muted-foreground">
                {sub}
              </Typography>
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
