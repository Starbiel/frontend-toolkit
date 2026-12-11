import { Skeleton, Box } from "../components/index.js";

type TableSkeletonProps = {
  rows?: number;
  columns?: number;
};

const COLUMNS = [
  { headerWidth: "w-24", cellWidth: "w-28" },
  { headerWidth: "w-24", cellWidth: "w-28" },
  { headerWidth: "w-28", cellWidth: "w-32" },
  { headerWidth: "w-20", cellWidth: "w-24" },
  { headerWidth: "w-20", cellWidth: "w-24" },
  { headerWidth: "w-28", cellWidth: "w-32" },
  { headerWidth: "w-28", cellWidth: "w-32" },
  { headerWidth: "w-16", cellWidth: "w-16", type: "actions" as const },
];

export function TableSkeleton({
  rows = 10,
  columns = COLUMNS.length,
}: TableSkeletonProps) {
  const safeRows = Math.max(1, rows);
  const safeColumns = Math.max(1, columns);

  return (
    <Box className="w-full overflow-hidden rounded-lg border border-border bg-card">
      <Box className="overflow-x-auto">
        <table className="w-full border-collapse text-sm text-foreground">
          <thead className="bg-muted/30">
            <tr>
              {COLUMNS.slice(0, safeColumns).map((column, index) => (
                <th key={`table-skeleton-head-${index}`} className="px-4 py-3">
                  <Skeleton
                    variant="text"
                    className={`h-4 ${column.headerWidth}`}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: safeRows }).map((_, rowIndex) => (
              <tr
                key={`table-skeleton-row-${rowIndex}`}
                className="border-t border-border"
              >
                {COLUMNS.slice(0, safeColumns).map((column, columnIndex) => (
                  <td key={`table-skeleton-cell-${rowIndex}-${columnIndex}`}>
                    <Box className="px-4 py-3">
                      {column.type === "actions" ? (
                        <Box className="flex gap-2">
                          <Skeleton variant="circular" className="h-7 w-7" />
                          <Skeleton variant="circular" className="h-7 w-7" />
                        </Box>
                      ) : (
                        <Skeleton
                          variant="text"
                          className={`h-4 ${column.cellWidth}`}
                        />
                      )}
                    </Box>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Box>
    </Box>
  );
}
