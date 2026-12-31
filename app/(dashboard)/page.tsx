import FeedShell from "../../components/Dashboard/FeedShell";
import WhySawaflix from "../../components/home/WhySawaflix";
import AboutSawaflix from "../../components/home/AboutSawaflix";
import Footer from "../../components/Footer";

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
    <div className="min-h-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <FeedShell />
      <WhySawaflix />
      <AboutSawaflix />
      <Footer />
    </div>
  );
}
