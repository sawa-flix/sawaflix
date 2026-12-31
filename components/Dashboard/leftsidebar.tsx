'use client';
import React, { useState, useEffect } from 'react';
import { BACKEND_URL } from '../../lib/apiConfig';
import Link from 'next/link';
import {
  Home,
  ChevronRight,
  LayoutGrid,
  Upload,
  BarChart2,
  MessageSquare,
  Film,
  Music,
  User,
  FileText,
  Wallet,
  Heart,
  Tv,
  MonitorPlay,
  BookOpen,
  Download,
  Clapperboard
} from 'lucide-react';
import Image from 'next/image';
import { createClient } from '../../utils/supabase/client';
import { usePathname } from 'next/navigation';
import { useAuthSession } from '../../hooks/useAuthSession';
import { useAuthModal } from '../../contexts/AuthModalContext';
import { useTranslations } from 'next-intl';
import { useUnwatchedCollectionsCount } from '../../hooks/useUnwatchedCollectionsCount';

// Define a type for the user profile data from your 'users' table
type UserProfileData = {
  username: string | null;
  email: string | null;
  profile_image_url: string | null;
};

export default function LeftSidebar({ 
  onNavigate, 
  verificationStatus: propStatus,
  userRole: propUserRole,
  userProfile: propProfile
}: { 
  onNavigate?: () => void;
  verificationStatus?: string;
  userRole?: string;
  userProfile?: any;
}) {
  const pathname = usePathname();
  const { isAuthenticated } = useAuthSession();
  const { openAuthModal } = useAuthModal();
  const t = useTranslations();
  const unwatchedCollections = useUnwatchedCollectionsCount();
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(propProfile || null);
  const [verificationStatus, setVerificationStatus] = useState<string>(propStatus || 'none');
  const [userRole, setUserRole] = useState<string | null>(propUserRole || null);
  const [loading, setLoading] = useState(!propProfile);

  // Update local state if props change
  useEffect(() => {
    if (propStatus) setVerificationStatus(propStatus);
  }, [propStatus]);

  useEffect(() => {
    if (propUserRole) setUserRole(propUserRole);
  }, [propUserRole]);

  useEffect(() => {
    if (propProfile) {
      setUserProfile(propProfile);
      setLoading(false);
    }
  }, [propProfile]);

  // Fallback fetching if props are missing (e.g. standalone usage)
  useEffect(() => {
    if (propStatus && propProfile) return; // Skip if we have props

    const fetchUserData = async () => {
      setLoading(true);
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;

      if (user && session) {
        if (!propProfile) {
            const { data: profileData } = await supabase
              .from('users')
              .select('username, email, profile_image_url')
              .eq('id', user.id)
              .single<UserProfileData>();

            if (profileData) {
              setUserProfile(profileData);
            }
        }

        if (!propStatus) {
            try {
              const res = await fetch(`${BACKEND_URL}/api/creator/profile`, {
                headers: {
                  'Authorization': `Bearer ${session.access_token}`
                }
              });
              if (res.ok) {
                const data = await res.json();
                setVerificationStatus(data.verificationStatus);
              }
            } catch (err) {
              console.error('Error fetching verification status:', err);
            }
        }
      }
      setLoading(false);
    };

    fetchUserData();
  }, [propStatus, propProfile]);

  const topItems = [
    { name: t('nav.home'), icon: Home, id: 'feed', route: '/watch', badge: null },
    { name: t('nav.reels'), icon: Clapperboard, imageUrl: '/logos_and_pwas/loaderLogo.png', id: 'reels', route: '/watch/reels', badge: null },
  ];

  const exploreItems = [
    { name: t('nav.movies'), icon: Film, id: 'movies', route: '/watch/movie', badge: null, requiresAuth: true },
    { name: t('nav.music'), icon: Music, id: 'music', route: '/watch/musicpage', badge: 'New', requiresAuth: true },
    { name: t('nav.livetv'), icon: Tv, id: 'livetv', route: '/watch/livetv', badge: 'Live', requiresAuth: true },
    { name: t('nav.series'), icon: MonitorPlay, id: 'series', route: '/watch/series', badge: null, countBadge: unwatchedCollections, requiresAuth: true },
    { name: t('nav.education'), icon: BookOpen, id: 'education', route: '/watch/education', badge: null, requiresAuth: true },
    { name: t('nav.artists'), icon: User, id: 'artists', route: '/watch/artists', badge: null, requiresAuth: true },
    { name: t('nav.blogs'), icon: FileText, id: 'blogs', route: '/watch/blogs', badge: null, requiresAuth: true },
  ];

  const youItems: any[] = [
    {
      name: t('nav.profile'),
      icon: userProfile?.profile_image_url ? null : User,
      imageUrl: userProfile?.profile_image_url,
      id: 'profile',
      route: '/watch/profile',
      badge: null,
      requiresAuth: true,
    },
    { name: t('nav.favorites'), icon: Heart, id: 'favorites', route: '/watch/favorites', badge: null, requiresAuth: true },
    { name: t('nav.downloads'), icon: Download, id: 'downloads', route: '/watch/downloads', badge: null, requiresAuth: true },
    { name: 'Wallet', icon: Wallet, id: 'wallet', route: '/watch/wallet', badge: null, requiresAuth: true },
    { name: 'Sawai', icon: null, imageUrl: '/logos_and_pwas/loaderLogo.png', id: 'sawai', route: '/watch/sawai', badge: null, requiresAuth: true },
  ];

  const creatorItems = [
    { name: 'Post', icon: LayoutGrid, id: 'post', route: '/creator-dashboard', badge: null, requiresAuth: true },
    { name: 'My Content', icon: Film, id: 'my-content', route: '/creator-dashboard/content', badge: null, requiresAuth: true },
    { name: 'Analytics', icon: BarChart2, id: 'analytics', route: '/creator-dashboard/analytics', badge: null, requiresAuth: true },
    { name: 'Comments', icon: MessageSquare, id: 'comments', route: '/creator-dashboard/comments', badge: null, requiresAuth: true },
  ];

  const handleItemClick = () => {
    // Close sidebar on mobile when navigating
    onNavigate?.();
  };

  const renderItem = (item: any) => {
    const Icon = item.icon;
    let isActive = false;
    
    if (item.route === '/watch') {
      isActive = pathname === '/watch';
    } else if (item.name === 'Music') {
      isActive = pathname?.toLowerCase().includes('/watch/music') || pathname?.toLowerCase().includes('/watch/artist');
    } else {
      isActive = pathname?.toLowerCase().startsWith(item.route.toLowerCase());
    }

    const needsAuth = item.requiresAuth && !isAuthenticated;

    return (
      <Link
        key={item.id}
        href={item.route}
        onClick={(e) => {
          if (needsAuth) {
            e.preventDefault();
            openAuthModal(`to access ${item.name}`);
            return;
          }
          handleItemClick();
        }}
        className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg transition-all duration-200 group cursor-pointer ${isActive
            ? 'bg-[color:var(--surface)]/60 text-[color:var(--foreground)] font-medium'
            : 'text-[color:var(--muted-foreground)] hover:bg-[color:var(--surface)]/10 hover:text-[color:var(--foreground)]'
          }`}
      >
        <div className="flex items-center space-x-4">
          {item.imageUrl ? (
            <div className={`relative shrink-0 ${item.id === 'reels' ? 'h-6 w-6' : item.id === 'sawai' ? 'h-5 w-5 rounded-full bg-white p-0.5 overflow-hidden' : 'h-5 w-5 rounded-full overflow-hidden'}`}>
              <Image src={item.imageUrl} alt={item.id === 'reels' ? '' : item.id === 'sawai' ? 'SawaFlix logo' : 'Profile'} fill className={item.id === 'reels' || item.id === 'sawai' ? 'object-contain' : 'object-cover'} unoptimized />
            </div>
          ) : (
            <span className="relative shrink-0">
              {Icon && <Icon
                size={20}
                className={`transition-colors shrink-0 ${isActive ? 'text-[color:var(--foreground)]' : 'text-[color:var(--muted-foreground)] group-hover:text-[color:var(--foreground)]'}`}
              />}
              {!!item.countBadge && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-black text-white ring-2 ring-[color:var(--surface)]">
                  {item.countBadge > 9 ? '9+' : item.countBadge}
                </span>
              )}
            </span>
          )}
          <span className={`text-sm tracking-tight ${isActive ? 'font-semibold' : ''}`}>
            {item.name}
          </span>
        </div>

        {item.badge && (
          <span className={`px-2 py-0.5 text-[9px] rounded-md font-black uppercase tracking-widest bg-white text-black`}>
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="h-full flex flex-col bg-[color:var(--surface)] border-r border-[color:var(--border)]">
      <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto scrollbar-none">
        {/* Top Section */}
        <div className="space-y-1 mb-6">
          {topItems.map(renderItem)}
        </div>

        {/* Explore Section */}
        <div className="space-y-1 mb-6">
          <h3 className="px-3 py-2 text-[13px] font-black uppercase tracking-[0.1em] text-zinc-500 mb-2">
            Explore
          </h3>
          {exploreItems.map(renderItem)}
        </div>

        {/* You Section */}
        <div className="space-y-1 mb-6">
          <Link href="/watch/profile" onClick={() => onNavigate?.()} className="group flex items-center px-3 py-2 hover:bg-[color:var(--surface)]/10 rounded-lg cursor-pointer w-fit mb-2">
            <span className="text-[13px] font-black uppercase tracking-[0.1em] text-[color:var(--muted-foreground)] group-hover:text-[color:var(--foreground)] transition-colors">You</span>
            <ChevronRight size={14} className="ml-1 text-[color:var(--muted-foreground)] group-hover:text-[color:var(--foreground)] group-hover:translate-x-0.5 transition-all" />
          </Link>
          {loading ? (
            <div className="space-y-2 px-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-4 py-2 animate-pulse">
                  <div className="w-5 h-5 bg-[color:var(--surface)]/10 rounded-full" />
                  <div className="w-24 h-3 bg-[color:var(--surface)]/10 rounded" />
                </div>
              ))}
            </div>
          ) : (
            youItems.map(renderItem)
          )}
        </div>

        {loading ? (
          <div className="space-y-1 mb-6">
            <div className="px-3 py-2 w-24 h-3 bg-white/5 rounded mb-4 animate-pulse ml-3" />
            <div className="space-y-2 px-3">
              {[1, 2].map(i => (
                <div key={i} className="flex items-center gap-4 py-2 animate-pulse">
                  <div className="w-5 h-5 bg-white/5 rounded" />
                  <div className="w-28 h-3 bg-white/5 rounded" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          userRole?.toLowerCase() === 'creator' && (
            <div className="space-y-1 mb-6">
              <h3 className="px-3 py-2 text-[13px] font-black uppercase tracking-[0.1em] text-zinc-500 mb-2">
                Creator Hub
              </h3>
              {creatorItems.map(renderItem)}
            </div>
          )
        )}


      </nav>
    </div>
  );
}
