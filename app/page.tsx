import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import AncestorsExplorer from "@/components/AncestorsExplorer";
import MoviesShowcase from "@/components/home/MoviesShowcase";
import TrendingReels from "@/components/home/TrendingReels";
import WhySawaflix from "@/components/home/WhySawaflix";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#100d1e] text-white">
      <Navbar />
      <Hero />
      <AncestorsExplorer />
      <MoviesShowcase />
      <TrendingReels />
      <WhySawaflix />
      <Footer />
    </main>
  );
}
