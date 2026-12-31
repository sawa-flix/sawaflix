'use client';

import { useEffect, useRef, useState } from 'react';
import { Heart, MessageCircle, Bookmark } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

const NAMES = [
  'Amara', 'Samuel', 'Grace', 'Ngozi', 'Jean', 'Marie', 'Takang', 'Divine',
  'Bih', 'Ayuk', 'Clarisse', 'Francis', 'Kenza', 'Linda', 'Patrick',
];

const ACTIONS = [
  { icon: Heart, verb: 'liked this', color: 'text-[#E50914]' },
  { icon: MessageCircle, verb: 'commented', color: 'text-blue-400' },
  { icon: Bookmark, verb: 'favorited this', color: 'text-amber-400' },
] as const;

interface Toast {
  id: number;
  name: string;
  action: (typeof ACTIONS)[number];
}

/** Simulated "other people are watching too" social proof — fake names and
 * actions on a timer, no backend involved. Purely a visual cue; not gated
 * behind auth since it's not a real interaction, just ambient activity. */
export function LiveInteractionToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    const spawn = () => {
      const id = nextId.current++;
      const name = NAMES[Math.floor(Math.random() * NAMES.length)];
      const action = ACTIONS[Math.floor(Math.random() * ACTIONS.length)];
      setToasts((prev) => [...prev.slice(-2), { id, name, action }]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
      }, 3800);

      timeout = setTimeout(spawn, 4000 + Math.random() * 5000);
    };

    timeout = setTimeout(spawn, 3000 + Math.random() * 3000);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <div className="pointer-events-none absolute left-3 bottom-16 z-20 flex flex-col gap-1.5 sm:left-5 sm:bottom-20">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.25 }}
            className="flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 backdrop-blur-md"
          >
            <toast.action.icon size={13} className={toast.action.color} fill="currentColor" />
            <span className="text-[11px] font-medium text-white/90">
              <span className="font-bold">{toast.name}</span> {toast.action.verb}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
