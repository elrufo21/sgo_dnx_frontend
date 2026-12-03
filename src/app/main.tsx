import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import "../shared/styles/base.css";
import "sonner/dist/styles.css";
import App from "./App.tsx";
import { Toaster } from "@/shared/ui/toast";
import { queryClient } from "../shared/queryClient";
import { AppErrorBoundary } from "./AppErrorBoundary.tsx";
import { IconButtonTooltips } from "@/components/common/IconButtonTooltips";

if (typeof document !== "undefined") {
  document.documentElement.setAttribute("translate", "no");
  document.documentElement.classList.add("notranslate");
  document.body?.classList.add("notranslate");
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AppErrorBoundary>
        <App />
        <IconButtonTooltips />
        <Toaster position="top-right" richColors />
      </AppErrorBoundary>
    </QueryClientProvider>
  </StrictMode>
);
