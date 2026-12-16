import { useRef, useState } from "react";
import { Paper, SimpleGrid, ScrollArea } from "@mantine/core";
import { downloadPosterPng, sharePosterPng } from "../../utils/downloadPoster";
import { PosterActions } from "../../components/PosterActions";
import Layout from "../../components/Layout";
import { useNavigation } from "../../NavigationContext";
import { AutoFitPosterPreview } from "../../components/AutoFitPosterPreview";
import { VisaPriceBadge, type VisaPriceItem } from "../../components/VisaPriceBadge";
import { VisaEditorForm } from "../../components/VisaEditorForm";
import { VisaPosterFooter } from "../../components/PosterFooter";
import { usePosterContact } from "../../components/usePosterContact";

const SaudiVisaPoster = () => {
  const posterRef = useRef<HTMLDivElement>(null);
  const [contact, setContact] = usePosterContact();

  const [prices, setPrices] = useState<VisaPriceItem[]>([
    { id: "1", price: 9999, label: "Label Here" },
    { id: "2", price: 9999, label: "Label Here" },
    { id: "3", price: 9999, label: "Label Here" },
  ]);
  const [showB2B, setShowB2B] = useState<boolean>(false);

  const handleDownload = async () => {
    if (!posterRef.current) return;
    try {
      await downloadPosterPng(posterRef.current, "saudi-visa-poster.png", 2);
    } catch (err) {
      console.error("Failed to generate image:", err);
    }
  };

  const handleShare = async () => {
    if (!posterRef.current) return null;
    try {
      return await sharePosterPng(posterRef.current, "saudi-visa-poster.png", "Saudi Visa Poster", 2);
    } catch (err) {
      console.error("Failed to share image:", err);
      return null;
    }
  };

  const renderPosterPreview = () => (
    <div
      ref={posterRef}
      style={{
        width: 1080,
        height: 1350,
        position: "relative",
        overflow: "hidden",
        backgroundColor: "#ffffff",
      }}
    >
      {/* Background Template Image */}
      <img
        src="/saudivisa.png"
        alt="Saudi Visa"
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
        }}
      />

      {/* Horizontal Row of Price Badges */}
      <div
        style={{
          position: "absolute",
          top: 1030,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "flex-start",
          gap: 24,
          zIndex: 5,
        }}
      >
        {prices.map((item) => (
          <VisaPriceBadge
            key={item.id}
            price={item.price}
            label={item.label}
          />
        ))}
      </div>

      {/* Optional B2B Sticker */}
      {showB2B && (
        <img
          src="/b2b.png"
          alt="B2B Rate Available"
          style={{
            position: "absolute",
            top: 45,
            right: 45,
            width: 220,
            zIndex: 6,
            pointerEvents: "none",
          }}
        />
      )}
      <VisaPosterFooter contact={contact} />
    </div>
  );

  const { navigateHome } = useNavigation();

  return (
    <Layout
      title="Saudi Visa Poster"
      onNavigateHome={navigateHome}
      actions={<PosterActions onDownload={handleDownload} onShare={handleShare} />}
    >
      <SimpleGrid
        cols={{ base: 1, sm: 1, lg: 2 }}
        spacing={{ base: 0, sm: 0 }}
        verticalSpacing={{ base: 0, sm: 0 }}
        style={{ flex: 1, minHeight: 0, height: "100%" }}
      >
        {/* Editor Form */}
        <Paper
          withBorder
          radius={0}
          style={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0 }}
        >
          <ScrollArea style={{ flex: 1, height: "100%" }}>
            <VisaEditorForm
              title="Saudi Visa Rates"
              prices={prices}
              onPricesChange={setPrices}
              showB2B={showB2B}
              onShowB2BChange={setShowB2B}
              contact={contact}
              onContactChange={setContact}
            />
          </ScrollArea>
        </Paper>

        {/* Poster Preview */}
        <Paper
          withBorder
          radius={0}
          style={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}
        >
          <AutoFitPosterPreview posterWidth={1080} posterHeight={1350}>
            {renderPosterPreview()}
          </AutoFitPosterPreview>
        </Paper>
      </SimpleGrid>
    </Layout>
  );
};

export default SaudiVisaPoster;
