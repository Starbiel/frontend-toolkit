import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ToastContainer } from "react-toastify";
import { ThemeProvider, useTheme } from "../theme/ThemeProvider";

function Notifications() {
  const { theme } = useTheme();
  return <ToastContainer position="bottom-right" autoClose={3000} theme={theme} />;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000 } },
  }));

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <Notifications />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
