'use client';

import { Landmark, Smartphone, Film } from 'lucide-react';
import { useTranslations } from 'next-intl';

const POINT_ICONS = [Landmark, Smartphone, Film] as const;

export default function WhySawaflix() {
  const t = useTranslations('home');
  const points = [1, 2, 3].map((n) => ({
    icon: POINT_ICONS[n - 1],
    title: t(`whyTitle${n}`),
    text: t(`whyText${n}`),
  }));

  return (
    <section className="bg-[color:var(--background)] border-t border-[color:var(--border)] px-5 py-14 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 sm:grid-cols-3">
        {points.map((p) => (
          <div
            key={p.title}
            className="flex flex-col items-start gap-3 rounded-2xl border border-[color:var(--border)] bg-[color:var(--card-bg)] p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-[color:var(--border-subtle)]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[color:var(--surface-hover)] text-[color:var(--foreground)]">
              <p.icon size={20} />
            </div>
            <h3 className="text-base font-bold text-[color:var(--foreground)]">{p.title}</h3>
            <p className="text-sm leading-relaxed text-[color:var(--muted-foreground)]">{p.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
