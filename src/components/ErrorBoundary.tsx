import { Component, type ErrorInfo, type ReactNode } from "react";
import { Alert, Button, Center, Group, Stack, Title } from "@mantine/core";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

function isChunkLoadError(error: Error): boolean {
  const msg = error.message || "";
  return (
    error.name === "ChunkLoadError" ||
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("Loading chunk")
  );
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("App error boundary caught:", error, info);
    if (isChunkLoadError(error)) {
      const key = "n3_chunk_reload";
      if (!window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, "1");
        window.location.reload();
      }
    }
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <Center mih="100vh" p="xl">
        <Stack maw={460} align="center" gap="md">
          <Title order={3}>Something went wrong</Title>
          <Alert color="red" w="100%">
            {isChunkLoadError(this.state.error)
              ? "A new version of N3 TravelKit is available. Please reload the page."
              : this.state.error.message || "An unexpected error occurred."}
          </Alert>
          <Group>
            <Button onClick={() => window.location.reload()}>Reload page</Button>
            <Button
              variant="light"
              onClick={() => {
                window.location.hash = "#/";
                this.setState({ error: null });
              }}
            >
              Back to home
            </Button>
          </Group>
        </Stack>
      </Center>
    );
  }
}
