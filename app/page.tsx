import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import HomeContent from "@/components/home/HomeContent";
import AncestorsExplorer from "@/components/AncestorsExplorer";
import WhySawaflix from "@/components/home/WhySawaflix";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#100d1e] text-white">
      <Navbar />
      <Hero />
      <HomeContent />
      <AncestorsExplorer />
      <WhySawaflix />
      <Footer />
    </main>
  );
}
