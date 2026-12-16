import { createRoot } from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AuthGate } from "./tenant/AuthGate";
import "@mantine/core/styles.css";
import "./styles/mobile.css";
import { MantineProvider } from "@mantine/core";

createRoot(document.getElementById("root")!).render(
  <MantineProvider>
    <ErrorBoundary>
      <AuthGate><App /></AuthGate>
    </ErrorBoundary>
  </MantineProvider>
);
