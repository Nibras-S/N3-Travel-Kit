import { useState } from "react";
import { ActionIcon, Box, Button, Group } from "@mantine/core";
import { Download, Share2 } from "lucide-react";
import { canSharePosterFiles } from "../utils/downloadPoster";

interface PosterActionsProps {
  onDownload: () => Promise<void>;
  onShare: () => Promise<void>;
}

export function PosterActions({ onDownload, onShare }: PosterActionsProps) {
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const showShare = canSharePosterFiles();

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await onDownload();
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    setSharing(true);
    try {
      await onShare();
    } finally {
      setSharing(false);
    }
  };

  return (
    <Group gap="xs" wrap="nowrap">
      {showShare && (
        <ActionIcon
          variant="light"
          color="green"
          size="lg"
          radius="md"
          onClick={() => void handleShare()}
          loading={sharing}
          aria-label="Share poster"
          title="Share to WhatsApp or other apps"
        >
          <Share2 size={16} />
        </ActionIcon>
      )}
      <Button
        radius="md"
        leftSection={<Download size={16} />}
        onClick={() => void handleDownload()}
        loading={downloading}
        color="green"
        size="sm"
      >
        Download<Box component="span" visibleFrom="sm">&nbsp;Image</Box>
      </Button>
    </Group>
  );
}
