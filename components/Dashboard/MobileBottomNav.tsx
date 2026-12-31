'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Clapperboard, MonitorPlay, Film, Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { useUnwatchedCollectionsCount } from '../../hooks/useUnwatchedCollectionsCount';

const MobileBottomNav = () => {
  const pathname = usePathname();
  const unwatchedCollections = useUnwatchedCollectionsCount();

  const navItems = [
    { name: 'Home', icon: Home, route: '/watch' },
    { name: 'Reels', icon: Clapperboard, route: '/watch/reels' },
    { name: 'Series', icon: MonitorPlay, route: '/watch/series', countBadge: unwatchedCollections },
    { name: 'Movies', icon: Film, route: '/watch/movie' },
    { name: 'Favorite', icon: Heart, route: '/watch/favorites' },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0B0E14]/85 backdrop-blur-2xl border-t border-white/5 px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const isActive = item.route === '/watch'
            ? pathname === '/watch'
            : pathname?.startsWith(item.route);
          const Icon = item.icon;

          return (
            <Link key={item.name} href={item.route} className="relative flex flex-1 flex-col items-center gap-1 py-1">
              <div
                className={`relative flex h-10 w-14 items-center justify-center rounded-2xl transition-all duration-300 ${
                  isActive ? 'bg-[#E50914]/15 text-[#E50914]' : 'text-gray-500 active:bg-white/5'
                }`}
              >
                <Icon size={21} className={isActive ? 'fill-[#E50914]/20' : ''} />
                {!!item.countBadge && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-black text-white ring-2 ring-[#0B0E14]">
                    {item.countBadge > 9 ? '9+' : item.countBadge}
                  </span>
                )}
                {isActive && (
                  <motion.div
                    layoutId="mobileActiveTab"
                    className="absolute -top-2 h-1 w-8 rounded-full bg-[#E50914]"
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                )}
              </div>
              <span
                className={`text-[9px] font-black uppercase tracking-widest transition-colors ${
                  isActive ? 'text-[#E50914]' : 'text-gray-500'
                }`}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
