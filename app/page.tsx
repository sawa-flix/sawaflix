import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import HomeContent from "@/components/home/HomeContent";
import AncestorsExplorer from "@/components/AncestorsExplorer";
import WhySawaflix from "@/components/home/WhySawaflix";
import AboutSawaflix from "@/components/home/AboutSawaflix";
import Footer from "@/components/Footer";

// Organization + WebSite structured data — helps search engines understand
// SawaFlix as a real streaming brand rather than just an unlabelled page.
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "SawaFlix",
      url: "https://sawaflix.com",
      logo: "https://sawaflix.com/logos_and_pwas/android-chrome-512x512.png",
      description: "SawaFlix is Cameroon's streaming platform for local movies, music, reels, and culture.",
    },
    {
      "@type": "WebSite",
      name: "SawaFlix",
      url: "https://sawaflix.com",
    },
  ],
};

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#100d1e] text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Navbar />
      <Hero />
      <HomeContent />
      <AncestorsExplorer />
      <WhySawaflix />
      <AboutSawaflix />
      <Footer />
    </main>
  );
}
