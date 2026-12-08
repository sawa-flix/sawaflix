import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import AncestorsExplorer from "@/components/AncestorsExplorer";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#100d1e] text-white">
      <Navbar />
      <Hero />
      <AncestorsExplorer />
    </main>
  );
}
