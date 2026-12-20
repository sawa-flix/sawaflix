'use client';

import React, { useState } from 'react';
import { 
  Bell, 
  ArrowLeft, 
  CheckCheck, 
  ChevronRight, 
  BookOpen, 
  Video, 
  Music, 
  Film, 
  Heart, 
  MessageSquare, 
  X
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export interface NotificationItemData {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  timestamp: Date | string | number;
  thumbnail?: string;
  contentId?: string;
  category?: string;
}

interface NotificationPanelProps {
  title: string;
  subtitle?: string;
  notifications: NotificationItemData[];
  unreadCount: number;
  loading?: boolean;
  error?: string | null;
  onMarkAllRead: () => void;
  onRetry?: () => void;
  onClose: () => void;
  onItemClick: (id: string, contentId?: string) => void;
  onDismissItem?: (id: string) => void;
  isSubscribed?: boolean;
  onUnsubscribe?: () => void;
  viewAllHref?: string;
}

function formatRelativeTime(timestamp: Date | string | number): string {
  if (!timestamp) return 'Recently';
  const date = typeof timestamp === 'number' || typeof timestamp === 'string' 
    ? new Date(timestamp) 
    : timestamp;
  
  const now = new Date();
  const diffInSecs = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSecs < 60) return 'Just now';
  if (diffInSecs < 3600) return `${Math.floor(diffInSecs / 60)}m ago`;
  if (diffInSecs < 86400) return `${Math.floor(diffInSecs / 3600)}h ago`;
  if (diffInSecs < 172800) return 'Yesterday';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getTypeBadge(type: string, category?: string) {
  const t = type?.toLowerCase() || '';
  const c = category?.toLowerCase() || '';

  if (t === 'blog' || t === 'story' || c === 'blog' || c === 'story' || t.includes('blog') || t.includes('story')) {
    return {
      label: 'BLOG STORY',
      icon: BookOpen,
      bg: 'bg-white/10 text-white border border-white/20',
      dot: 'bg-white',
    };
  }
  if (t === 'music_interaction' || c === 'music' || t === 'music') {
    return {
      label: 'MUSIC',
      icon: Music,
      bg: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
      dot: 'bg-emerald-500',
    };
  }
  if (t === 'reel_interaction' || c === 'reel') {
    return {
      label: 'REEL',
      icon: Film,
      bg: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
      dot: 'bg-amber-500',
    };
  }
  if (t === 'like') {
    return {
      label: 'LIKE',
      icon: Heart,
      bg: 'bg-rose-500/15 text-rose-400 border border-rose-500/30',
      dot: 'bg-rose-500',
    };
  }
  if (t === 'comment') {
    return {
      label: 'COMMENT',
      icon: MessageSquare,
      bg: 'bg-blue-500/15 text-blue-400 border border-blue-500/30',
      dot: 'bg-blue-500',
    };
  }
  return {
    label: 'UPDATE',
    icon: Video,
    bg: 'bg-white/10 text-white border border-white/20',
    dot: 'bg-white',
  };
}

const NotificationPanel = ({
  title,
  subtitle,
  notifications,
  unreadCount,
  onMarkAllRead,
  onClose,
  onItemClick,
  onDismissItem,
  isSubscribed = true,
  onUnsubscribe,
  viewAllHref,
  loading = false,
  error = null,
  onRetry,
}: NotificationPanelProps) => {
  const [activeTab, setActiveTab] = useState<'all' | 'unread' | 'blogs'>('all');

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'unread') return !n.read;
    if (activeTab === 'blogs') {
      const t = n.type?.toLowerCase() || '';
      const c = n.category?.toLowerCase() || '';
      const titleLower = n.title?.toLowerCase() || '';
      return t === 'blog' || t === 'story' || c === 'blog' || c === 'story' || titleLower.includes('story') || titleLower.includes('post');
    }
    return true;
  });

  return (
    <div 
      className="fixed left-3 right-3 top-[68px] sm:absolute sm:left-auto sm:top-auto sm:right-0 sm:mt-3 w-auto sm:w-[420px]
                 bg-[color:var(--surface)] rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.16)]
                 border border-[color:var(--border)] overflow-hidden z-[100] animate-in fade-in zoom-in-95 duration-200 origin-top sm:origin-top-right flex flex-col"
      style={{ maxHeight: 'calc(85vh - 70px)' }}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[color:var(--border)] bg-[color:var(--surface)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button 
            onClick={onClose}
            className="sm:hidden p-1.5 hover:bg-[color:var(--surface-hover)] rounded-lg transition-colors text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] cursor-pointer"
            aria-label="Close notifications"
            type="button"
          >
            <ArrowLeft size={16} />
          </button>
          
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-[color:var(--foreground)] tracking-tight">{title}</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 bg-[#E50914] text-white rounded-full text-[10px] font-bold shadow-[0_0_8px_rgba(229,9,20,0.5)]">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              {isSubscribed ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <p className="text-[11px] text-[color:var(--muted-foreground)] font-medium">
                    {subtitle || (unreadCount > 0 ? `${unreadCount} unread updates` : 'Background alerts enabled')}
                  </p>
                </>
              ) : (
                <p className="text-[11px] text-[color:var(--muted-foreground)] font-medium">
                  {subtitle || (unreadCount > 0 ? `${unreadCount} unread updates` : 'Inbox ready')}
                </p>
              )}
            </div>
          </div>
        </div>

        {unreadCount > 0 && (
          <button 
            onClick={onMarkAllRead}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[color:var(--surface)] hover:bg-[color:var(--surface-hover)] text-[color:var(--foreground)]
                       border border-[color:var(--border)] transition-all duration-200 text-[11px] font-semibold group cursor-pointer shadow-sm active:scale-95"
            type="button"
            title="Mark all as read"
          >
            <CheckCheck size={13} className="transition-transform group-hover:scale-110" />
            <span>Mark read</span>
          </button>
        )}
      </div>

      {/* Notifications inbox: browser push subscription is optional */}
      {(
        <>
          {/* Filter Tabs */}
          <div className="px-4 py-2 bg-[color:var(--background-secondary)] border-b border-[color:var(--border)] flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border ${
                activeTab === 'all'
                  ? 'bg-[color:var(--primary-soft)] text-[color:var(--foreground)] border-[color:var(--primary)] shadow-sm'
                  : 'text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] hover:bg-[color:var(--surface-hover)] border-transparent'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setActiveTab('unread')}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border ${
                activeTab === 'unread'
                  ? 'bg-[color:var(--primary-soft)] text-[color:var(--foreground)] border-[color:var(--primary)] shadow-sm'
                  : 'text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] hover:bg-[color:var(--surface-hover)] border-transparent'
              }`}
            >
              Unread ({unreadCount})
            </button>
            <button
              onClick={() => setActiveTab('blogs')}
              className={`flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border ${
                activeTab === 'blogs'
                  ? 'bg-[color:var(--primary-soft)] text-[color:var(--foreground)] border-[color:var(--primary)] shadow-sm'
                  : 'text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] hover:bg-[color:var(--surface-hover)] border-transparent'
              }`}
            >
              <BookOpen size={11} />
              Blogs & Stories
            </button>
          </div>

          {/* Body: Notifications List with Sleek Dark Custom Scrollbar */}
          <div 
            className="overflow-y-auto overscroll-contain flex-1 py-1 divide-y divide-[color:var(--border)]
                       [scrollbar-width:thin] [scrollbar-color:var(--muted-foreground)_transparent]
                       [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent
                       [&::-webkit-scrollbar-thumb]:bg-[color:var(--border)] [&::-webkit-scrollbar-thumb]:rounded-full
                       hover:[&::-webkit-scrollbar-thumb]:bg-[color:var(--muted-foreground)]"
            style={{
              scrollbarWidth: 'thin',
              scrollbarColor: 'var(--muted-foreground) transparent',
            }}
          >
            {loading ? (
              <div className="min-h-[260px] flex-1 space-y-3 p-4" aria-label="Loading notifications">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="flex animate-pulse gap-3 rounded-xl border border-[color:var(--border)] p-3">
                    <div className="h-10 w-10 shrink-0 rounded-full bg-[color:var(--surface-hover)]" />
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-3 w-2/3 rounded bg-[color:var(--surface-hover)]" />
                      <div className="h-2.5 w-full rounded bg-[color:var(--surface-hover)]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="flex min-h-[260px] flex-1 flex-col items-center justify-center px-6 text-center">
                <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]">
                  <Bell size={22} className="text-[color:var(--muted-foreground)]" />
                </div>
                <h4 className="text-sm font-bold text-[color:var(--foreground)]">Notifications could not load</h4>
                <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-[color:var(--muted-foreground)]">{error}</p>
                {onRetry && (
                  <button type="button" onClick={onRetry} className="mt-5 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-hover)] px-3 py-2 text-xs font-bold text-[color:var(--foreground)]">Try again</button>
                )}
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="flex min-h-[260px] flex-col items-center justify-center px-6 text-center">
                <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]">
                  <Bell size={22} className="text-[color:var(--muted-foreground)]" />
                </div>
                <h4 className="text-sm font-bold text-[color:var(--foreground)]">
                  {activeTab === 'unread' ? 'No unread notifications' : activeTab === 'blogs' ? 'No story alerts yet' : 'All caught up'}
                </h4>
                <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-[color:var(--muted-foreground)]">
                  New releases and community activity will appear here.
                </p>
              </div>
            ) : (
              filteredNotifications.map((n) => {
                const badge = getTypeBadge(n.type, n.category);
                const BadgeIcon = badge.icon;
                const timeStr = formatRelativeTime(n.timestamp);

                return (
                  <div 
                    key={n.id} 
                    onClick={() => onItemClick(n.id, n.contentId)}
                    className={`relative px-4 py-3 transition-all group cursor-pointer hover:bg-[color:var(--surface-hover)] ${
                      !n.read ? 'bg-[color:var(--surface-hover)]' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      {/* Thumbnail / Icon Container */}
                      <div className="relative shrink-0 mt-0.5">
                        {n.thumbnail ? (
                          <div className="w-10 h-10 bg-[color:var(--surface)] rounded-full overflow-hidden border border-[color:var(--border)] group-hover:border-[color:var(--muted-foreground)] transition-all relative">
                            <Image src={n.thumbnail} alt="" fill className="object-cover group-hover:scale-105 transition-transform duration-300" unoptimized />
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] flex items-center justify-center group-hover:border-[color:var(--muted-foreground)] transition-all relative">
                            <BadgeIcon size={20} className="text-[color:var(--foreground)]" />
                          </div>
                        )}

                        {/* Unread indicator dot */}
                        {!n.read && (
                          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[color:var(--primary)] rounded-full border-2 border-[color:var(--surface-elevated)] shadow-sm animate-pulse" />
                        )}
                      </div>

                      {/* Content Info */}
                      <div className="flex-1 min-w-0 pr-6">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[10px] text-[color:var(--muted-foreground)] font-medium whitespace-nowrap shrink-0">
                            {timeStr}
                          </span>
                        </div>

                        <h4 className={`text-[12.5px] font-semibold leading-snug truncate transition-colors ${
                          !n.read ? 'text-[color:var(--foreground)] font-bold' : 'text-[color:var(--muted-foreground-strong)] group-hover:text-[color:var(--foreground)]'
                        }`}>
                          {n.title}
                        </h4>

                        <p className="text-[11px] text-[color:var(--muted-foreground)] line-clamp-2 leading-relaxed mt-0.5 group-hover:text-[color:var(--foreground-secondary)] transition-colors">
                          {n.message}
                        </p>
                      </div>

                      {/* Right actions: Dismiss button on hover + Arrow */}
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        {onDismissItem && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDismissItem(n.id);
                            }}
                            className="p-1.5 rounded-lg text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] hover:bg-[color:var(--surface-hover)] opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                            title="Take down notification"
                            aria-label="Take down notification"
                          >
                            <X size={14} />
                          </button>
                        )}
                        <div className="text-[color:var(--muted-foreground)] group-hover:text-[color:var(--foreground)] group-hover:translate-x-0.5 transition-all">
                          <ChevronRight size={15} />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {viewAllHref && (
            <div className="px-4 py-3 bg-[color:var(--background-secondary)] border-t border-[color:var(--border)] text-center shrink-0 flex items-center justify-between">
              <Link 
                href={viewAllHref} 
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 text-[11px] font-bold text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] transition-colors group/view py-1"
              >
                <span>View all notifications</span>
                <ChevronRight size={13} className="group-hover/view:translate-x-1 transition-transform" />
              </Link>

              {onUnsubscribe && (
                <button
                  type="button"
                  onClick={onUnsubscribe}
                  className="text-[10px] text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] transition-colors cursor-pointer"
                  title="Turn off notifications"
                >
                  Unsubscribe
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default NotificationPanel;
