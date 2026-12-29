'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X } from 'lucide-react';

interface CategoryFilterBarProps {
  categories: string[];
  active: string;
  onChange: (category: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
}

export default function CategoryFilterBar({ categories, active, onChange, search, onSearchChange }: CategoryFilterBarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const options = ['All', ...categories];

  return (
    <div className="sticky top-20 z-30 border-b border-white/10 bg-[#100d1e]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:px-8 lg:px-12">
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {options.map((cat) => {
            const isActive = active === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onChange(cat)}
                className={`relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold capitalize transition-colors ${
                  isActive ? 'text-black' : 'text-white/65 hover:text-white'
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

        <div className="flex shrink-0 items-center">
          <AnimatePresence initial={false}>
            {searchOpen && (
              <motion.input
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 150, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                autoFocus
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search titles..."
                className="mr-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white placeholder:text-white/40 outline-none focus:border-white/30 sm:w-[180px]"
              />
            )}
          </AnimatePresence>
          <button
            type="button"
            onClick={() => {
              if (searchOpen && search) onSearchChange('');
              setSearchOpen((s) => !s);
            }}
            aria-label={searchOpen ? 'Close search' : 'Search'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            {searchOpen ? <X size={16} /> : <Search size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
