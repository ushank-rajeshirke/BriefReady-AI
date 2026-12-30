import { HeroSection } from "@/components/landing/HeroSection";
import { CaseFilesCarousel } from "@/components/landing/CaseFilesCarousel";
import { ClarityStation } from "@/components/landing/ClarityStation";
import { TraceabilityLoom } from "@/components/TraceabilityLoom";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <CaseFilesCarousel />
      <ClarityStation />
      <TraceabilityLoom />
      <Footer showClosingBand />
    </>
  );
}
