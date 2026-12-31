"use client";

import Link from "next/link";
import { Facebook, Twitter, Instagram, Youtube, Mail } from "lucide-react";
import { useLocale } from "next-intl";
import SawaflixLogo from "./SawaflixLogo";
import { useLocaleSwitcher } from "@/hooks/useLocaleSwitcher";

export default function Footer() {
    const locale = useLocale();
    const { setLocale } = useLocaleSwitcher();

    return (
        <footer className="bg-[color:var(--background)] border-t border-[color:var(--border)] text-[color:var(--muted-foreground)] py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">

                    {/* Brand Column */}
                    <div className="col-span-1 md:col-span-1">
                        <SawaflixLogo className="mb-4" />
                        <p className="text-sm leading-relaxed mb-4">
                            Your premium destination for Sawa cultural heritage. preserving our stories for future generations.
                        </p>
                        <div className="flex gap-4">
                            <a href="#" className="hover:text-[color:var(--primary)] transition-colors"><Facebook size={20} /></a>
                            <a href="#" className="hover:text-[color:var(--primary)] transition-colors"><Twitter size={20} /></a>
                            <a href="#" className="hover:text-[color:var(--primary)] transition-colors"><Instagram size={20} /></a>
                            <a href="#" className="hover:text-[color:var(--primary)] transition-colors"><Youtube size={20} /></a>
                        </div>
                    </div>

                    {/* Links Column 1 */}
                    <div>
                        <h3 className="text-[color:var(--foreground)] font-semibold mb-4">Platform</h3>
                        <ul className="space-y-2 text-sm">
                            <li><Link href="/watch/movie" className="hover:text-[color:var(--foreground)] transition-colors">Movies</Link></li>
                            <li><Link href="/watch/music" className="hover:text-[color:var(--foreground)] transition-colors">Music</Link></li>
                            <li><Link href="/watch" className="hover:text-[color:var(--foreground)] transition-colors">Traditions</Link></li>
                            <li><Link href="/watch/youtubevids" className="hover:text-[color:var(--foreground)] transition-colors">Events</Link></li>
                            <li><Link href="/watch/sawasmart" className="hover:text-[color:var(--foreground)] transition-colors">SawaSmart AI</Link></li>
                        </ul>
                    </div>

                    {/* Links Column 2 */}
                    <div>
                        <h3 className="text-[color:var(--foreground)] font-semibold mb-4">Company</h3>
                        <ul className="space-y-2 text-sm">
                            <li><Link href="#" className="hover:text-[color:var(--foreground)] transition-colors">About Us</Link></li>
                            <li><Link href="#" className="hover:text-[color:var(--foreground)] transition-colors">Careers</Link></li>
                            <li><Link href="#" className="hover:text-[color:var(--foreground)] transition-colors">Press</Link></li>
                            <li><Link href="#" className="hover:text-[color:var(--foreground)] transition-colors">Contact</Link></li>
                        </ul>
                    </div>

                    {/* Newsletter Column */}
                    <div>
                        <h3 className="text-[color:var(--foreground)] font-semibold mb-4">Support</h3>
                        <ul className="space-y-2 text-sm">
                            <li><Link href="#" className="hover:text-[color:var(--foreground)] transition-colors">Help Center</Link></li>
                            <li><Link href="#" className="hover:text-[color:var(--foreground)] transition-colors">Terms of Service</Link></li>
                            <li><Link href="#" className="hover:text-[color:var(--foreground)] transition-colors">Privacy Policy</Link></li>
                            <li><Link href="#" className="hover:text-[color:var(--foreground)] transition-colors">Cookie Preferences</Link></li>
                        </ul>
                        <div className="mt-4 flex items-center gap-2 p-2 bg-[color:var(--surface)] rounded-lg border border-[color:var(--border)]">
                            <Mail size={16} />
                            <span className="text-xs">contact@sawaflix.com</span>
                        </div>
                    </div>

                </div>

                <div className="border-t border-[color:var(--border)] pt-8 flex flex-col md:flex-row justify-between items-center text-xs">
                    <p>&copy; {new Date().getFullYear()} SawaFlix. All rights reserved.</p>
                    <div className="flex gap-4 mt-4 md:mt-0">
                        <button
                            type="button"
                            onClick={() => setLocale('en')}
                            className={locale === 'en' ? 'text-[color:var(--foreground)] font-semibold' : 'hover:text-[color:var(--foreground)] transition-colors'}
                        >
                            English
                        </button>
                        <button
                            type="button"
                            onClick={() => setLocale('fr')}
                            className={locale === 'fr' ? 'text-[color:var(--foreground)] font-semibold' : 'hover:text-[color:var(--foreground)] transition-colors'}
                        >
                            Français
                        </button>
                    </div>
                </div>
            </div>
        </footer>
    );
}
