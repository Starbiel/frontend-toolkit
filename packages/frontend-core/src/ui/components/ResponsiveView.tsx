import type { ReactNode } from "react";

interface ResponsiveViewProps {
  tableView: ReactNode;
  cardView: ReactNode;
}

/**
 * Container component that switches between a table layout (lg+)
 * and a card layout (<lg) using CSS visibility only.
 */
export function ResponsiveView({ tableView, cardView }: ResponsiveViewProps) {
  return (
    <>
      <div className="hidden lg:block">{tableView}</div>
      <div className="block lg:hidden">{cardView}</div>
    </>
  );
}
