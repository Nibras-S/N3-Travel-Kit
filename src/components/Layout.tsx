import {
  Paper,
  Title,
  Group,
  ActionIcon,
  Image,
  Box,
} from "@mantine/core";
import {  ChevronLeft } from "lucide-react";
import { useNavigation } from "../NavigationContext";

interface LayoutProps {
  title: string;
  onNavigateHome?: () => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
  withBottomBorder?: boolean;
}

const Layout = ({
  title,
  onNavigateHome: propOnNavigateHome,
  actions,
  children,
  withBottomBorder,
}: LayoutProps) => {
  const { navigateHome: ctxNavigateHome } = useNavigation();
  const handleHome = propOnNavigateHome || ctxNavigateHome;

  return (
    <Box style={{ display: "flex", flexDirection: "column", height: "100dvh", overflow: "hidden" }}>
      {/* Top Navigation Bar */}
      <Paper
        style={{
          flexShrink: 0,
          zIndex: 9000,
          borderBottom: withBottomBorder ? "1px solid #dee2e6" : undefined,
        }}
        py={{ base: "xs", sm: "sm" }}
        px={{ base: "sm", sm: "lg" }}
        radius={0}
      >
        <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
          <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
            <ActionIcon
              variant="subtle"
              color="gray"
              size="lg"
              onClick={handleHome}
              title="Back to Dashboard"
              style={{ flexShrink: 0 }}
            >
              <ChevronLeft size={18} />
            </ActionIcon>
            <Box
              visibleFrom="sm"
              style={{
                width: 1,
                height: 24,
                background: "#dee2e6",
              }}
            />
            <Image
              visibleFrom="sm"
              src="/N3TravelKit.png"
              alt="N3 TravelKit Logo"
              w={95}
              style={{ cursor: "pointer" }}
              onClick={handleHome}
            />
            <Title
              order={5}
              hiddenFrom="sm"
              c="gray.8"
              fz="sm"
              style={{
                letterSpacing: -0.2,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {title}
            </Title>
          </Group>

          <Title order={5} visibleFrom="sm" c="gray.8" style={{ letterSpacing: -0.2 }}>
            {title}
          </Title>

          <Group gap="sm" wrap="nowrap" style={{ flexShrink: 0 }}>
            {actions}
          </Group>
        </Group>
      </Paper>

      {/* Page Content */}
      <Box style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        {children}
      </Box>
    </Box>
  );
};

export default Layout;
