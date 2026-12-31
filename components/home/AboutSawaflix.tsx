import { useTranslations } from 'next-intl';

export default function AboutSawaflix() {
  const t = useTranslations('home');

  return (
    <section className="bg-[color:var(--background-secondary)] border-t border-[color:var(--border)] px-5 py-14 sm:px-8 lg:px-12" aria-labelledby="about-sawaflix-heading">
      <div className="mx-auto max-w-4xl text-center">
        <h2 id="about-sawaflix-heading" className="text-xl font-extrabold tracking-tight text-[color:var(--foreground)] sm:text-2xl">
          {t('aboutTitle')}
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-[color:var(--muted-foreground)] sm:text-base">
          {t('aboutBody')}
        </p>
      </div>
    </section>
  );
}
