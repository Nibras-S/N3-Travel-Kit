import { useState } from "react";
import { ActionIcon, Box, Button, Group } from "@mantine/core";
import { Download, Share2 } from "lucide-react";
import { canSharePosterFiles, shareReadyFile } from "../utils/downloadPoster";

interface PosterActionsProps {
  onDownload: () => Promise<void>;
  onShare: () => Promise<File | null | void>;
  shareTitle?: string;
}

export function PosterActions({ onDownload, onShare, shareTitle = "N3 TravelKit Poster" }: PosterActionsProps) {
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [readyFile, setReadyFile] = useState<File | null>(null);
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
    if (readyFile) {
      const file = readyFile;
      setReadyFile(null);
      await shareReadyFile(file, shareTitle).catch((err) => {
        console.error("Failed to share ready file:", err);
      });
      return;
    }

    setSharing(true);
    try {
      const pending = await onShare();
      if (pending) {
        setReadyFile(pending);
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <Group gap="xs" wrap="nowrap">
      {showShare && (
        readyFile ? (
          <Button
            variant="light"
            color="green"
            size="xs"
            radius="md"
            leftSection={<Share2 size={14} />}
            onClick={() => void handleShare()}
          >
            Tap to Share
          </Button>
        ) : (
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
        )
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
