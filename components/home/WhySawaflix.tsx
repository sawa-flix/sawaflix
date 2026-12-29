'use client';

import { Landmark, Smartphone, Sparkles } from 'lucide-react';

const POINTS = [
  {
    icon: Landmark,
    title: 'Culture, preserved',
    text: 'Stories, kingdoms and traditions from every region of Cameroon, told by the people who live them.',
  },
  {
    icon: Smartphone,
    title: 'Built for here',
    text: 'Light, fast, and friendly on everyday data plans — no need for premium bandwidth to enjoy SawaFlix.',
  },
  {
    icon: Sparkles,
    title: 'Always something new',
    text: 'Fresh movies, music and reels from local creators, added regularly — there is always more to discover.',
  },
];

export default function WhySawaflix() {
  return (
    <section className="bg-[var(--background)] px-5 py-14 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 sm:grid-cols-3">
        {POINTS.map((p) => (
          <div key={p.title} className="flex flex-col items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <p.icon size={20} />
            </div>
            <h3 className="text-base font-bold text-[var(--foreground)]">{p.title}</h3>
            <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">{p.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
