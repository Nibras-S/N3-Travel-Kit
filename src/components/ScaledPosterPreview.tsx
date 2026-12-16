import { useState, useEffect, useRef } from "react";
import { Box } from "@mantine/core";

interface ScaledPosterPreviewProps {
  children: React.ReactNode;
  width?: number;
  scale?: number;
}

export const ScaledPosterPreview = ({
  children,
  width = 800,
  scale = 0.72,
}: ScaledPosterPreviewProps) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState<number>(0);
  const [availableWidth, setAvailableWidth] = useState<number>(0);

  useEffect(() => {
    const inner = innerRef.current;
    const wrapper = wrapperRef.current;
    if (!inner && !wrapper) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === inner && entry.contentRect.height > 0) {
          setContentHeight(entry.contentRect.height);
        }
        if (entry.target === wrapper && entry.contentRect.width > 0) {
          setAvailableWidth(entry.contentRect.width);
        }
      }
    });

    if (inner) observer.observe(inner);
    if (wrapper) observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  const effectiveScale =
    availableWidth > 0 ? Math.min(scale, availableWidth / width) : scale;

  return (
    <Box
      ref={wrapperRef}
      style={{
        width: "100%",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <Box
        style={{
          width: width * effectiveScale,
          height: contentHeight > 0 ? contentHeight * effectiveScale : "auto",
          overflow: "hidden",
          position: "relative",
          flexShrink: 0,
        }}
      >
        <Box
          ref={innerRef}
          style={{
            width,
            transform: `scale(${effectiveScale})`,
            transformOrigin: "top left",
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
};
