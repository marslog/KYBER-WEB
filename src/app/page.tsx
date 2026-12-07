import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HeroSection from "@/components/sections/HeroSection";
import MarsloqMobileSocSection from "@/components/sections/MarsloqMobileSocSection";
import VendorPortfolioSection from "@/components/sections/VendorPortfolioSection";
import PowerfulTechSection from "@/components/sections/PowerfulTechSection";
import ProductsCategorySection from "@/components/sections/ProductsCategorySection";
import ResourcesSection from "@/components/sections/ResourcesSection";
import CTASection from "@/components/sections/CTASection";

export default function Home() {
  return (
    <main className="relative bg-[var(--bg)] min-h-screen text-[var(--text)]">
      <Navbar />
      <HeroSection />
      <MarsloqMobileSocSection />
      <VendorPortfolioSection />
      <PowerfulTechSection />
      <ProductsCategorySection />
      <ResourcesSection />
      <CTASection />
      <Footer />
    </main>
  );
}
