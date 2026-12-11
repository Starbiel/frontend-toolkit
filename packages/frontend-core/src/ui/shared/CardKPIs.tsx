import type { ComponentType, ReactNode } from "react";
import { Box, Badge, Typography, Card } from "../components/index.js";

export interface CardKPI {
  icon: ComponentType<{ size?: number; color?: string }>;
  label: string;
  value: ReactNode;
  color: string;
  sub?: ReactNode;
  trend?: { positive: boolean; value: ReactNode };
}

interface CardKPIsProps {
  kpis: CardKPI[];
}

export function CardKPIs({ kpis }: CardKPIsProps) {
  return (
    <Box
      display="grid"
      gap={16}
      style={{
        gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
        alignItems: "stretch",
      }}
    >
      {kpis.map((kpi, i) => {
        const Icon = kpi.icon;

        return (
          <Card
            key={kpi.label}
            variant="default"
            style={{
              padding: 20,
              height: "100%",
              animationDelay: `${i * 50}ms`,
              transition: "transform .2s ease, box-shadow .2s ease",
            }}
            className="hover:shadow-lg animate-[frontend-kpi-in_.3s_ease_both]"
          >
            <Box
              display="grid"
              style={{
                gridTemplateColumns: "1fr auto",
                gap: 12,
                height: "100%",
              }}
            >
              {/* Left content */}
              <Box
                display="flex"
                direction="column"
                gap={8}
                style={{
                  minWidth: 0,
                  justifyContent: "space-between",
                }}
              >
                {/* Label */}
                <Typography
                  variant="overline"
                  style={{
                    letterSpacing: 0.6,
                    opacity: 0.7,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {kpi.label}
                </Typography>

                {/* Value */}
                <Box display="flex" align="center" gap={8}>
                  <Typography
                    variant="display-md"
                    style={{
                      fontSize: 30,
                      lineHeight: 1.1,
                      fontWeight: 600,
                      fontVariantNumeric: "tabular-nums",
                      color: kpi.color,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {kpi.value}
                  </Typography>

                  {kpi.trend && (
                    <Badge
                      variant={
                        kpi.trend.positive
                          ? "success-subtle"
                          : "destructive-subtle"
                      }
                      size="sm"
                      style={{
                        fontWeight: 500,
                        height: 22,
                        flexShrink: 0,
                      }}
                    >
                      {kpi.trend.value}
                    </Badge>
                  )}
                </Box>

                {/* Subtext */}
                {kpi.sub && (
                  <Typography
                    variant="body-sm"
                    style={{
                      opacity: 0.65,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {kpi.sub}
                  </Typography>
                )}
              </Box>

              {/* Icon */}
              <Box
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: `${kpi.color}14`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon size={18} color={kpi.color} />
              </Box>
            </Box>
          </Card>
        );
      })}
    </Box>
  );
}
