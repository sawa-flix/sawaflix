'use client';

import { motion } from 'framer-motion';

interface CategoryFilterBarProps {
  categories: string[];
  active: string;
  onChange: (category: string) => void;
}

export default function CategoryFilterBar({ categories, active, onChange }: CategoryFilterBarProps) {
  const options = ['All', ...categories];

  return (
    <div className="sticky top-16 z-30 border-b border-[var(--border)] bg-[var(--background)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-3.5 sm:px-8 lg:px-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {options.map((cat) => {
          const isActive = active === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onChange(cat)}
              className={`relative shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
                isActive ? 'text-black' : 'text-[var(--foreground-secondary)] hover:text-[var(--foreground)]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="category-pill"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  className="absolute inset-0 rounded-full bg-white"
                />
              )}
              <span className="relative">{cat}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
